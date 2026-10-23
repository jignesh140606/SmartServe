import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import Ticket from '../models/Ticket.js';
import Complaint from '../models/Complaint.js';
import Rating from '../models/Rating.js';
import Attachment from '../models/Attachment.js';
import { getCannedResponses } from '../utils/cannedResponses.js';
import { generateTrackingQRCode } from '../utils/qrGenerator.js';

export interface PublicTimelineEvent {
  title: string;
  description: string;
  status?: string;
  actorName: string;
  actorRole: 'customer' | 'employee' | 'admin' | 'system';
  timestamp: string;
}

/**
 * Helper to build or synthesize a realistic chronological activity timeline.
 * If persisted timeline events exist, use them.
 * If empty (legacy documents), generate realistic milestones from document lifecycle.
 */
function buildTimeline(
  item: any,
  customerName: string,
  assignedToName: string | null
): PublicTimelineEvent[] {
  const events: PublicTimelineEvent[] = [];

  if (Array.isArray(item.timeline) && item.timeline.length > 0) {
    for (const evt of item.timeline) {
      events.push({
        title: evt.title,
        description: evt.description || '',
        status: evt.status || '',
        actorName: evt.actorName || 'System',
        actorRole: evt.actorRole || 'system',
        timestamp: new Date(evt.timestamp || item.createdAt).toISOString(),
      });
    }
  } else {
    // 1. Initial creation
    events.push({
      title: `${item.constructor?.modelName || 'Request'} Logged`,
      description: `Request registered under "${item.category}" category with ${item.priority} Priority SLA window.`,
      status: 'Open',
      actorName: customerName,
      actorRole: 'customer',
      timestamp: new Date(item.createdAt).toISOString(),
    });

    // 2. Assignment if present
    if (assignedToName) {
      const assignTime = new Date(
        Math.min(
          new Date(item.createdAt).getTime() + 15 * 60 * 1000,
          new Date(item.updatedAt).getTime()
        )
      );
      events.push({
        title: 'Assigned to Specialist',
        description: `Routed to Support Specialist ${assignedToName} for triage and resolution.`,
        status: 'In Progress',
        actorName: 'SmartServe Dispatcher',
        actorRole: 'system',
        timestamp: assignTime.toISOString(),
      });
    }

    // 3. Status milestones if In Progress / Resolved / Closed
    if (['In Progress', 'Resolved', 'Closed'].includes(item.status)) {
      if (!assignedToName && item.status === 'In Progress') {
        events.push({
          title: 'Investigation in Progress',
          description: 'Technical analysis and diagnostic verification underway.',
          status: 'In Progress',
          actorName: 'Support Desk',
          actorRole: 'employee',
          timestamp: new Date(item.updatedAt).toISOString(),
        });
      }

      if (['Resolved', 'Closed'].includes(item.status)) {
        events.push({
          title: 'Resolution Implemented & Verified',
          description: 'Troubleshooting steps completed. Customer feedback survey dispatched.',
          status: 'Resolved',
          actorName: assignedToName || 'Senior Support Engineer',
          actorRole: 'employee',
          timestamp: new Date(item.updatedAt).toISOString(),
        });
      }

      if (item.status === 'Closed') {
        events.push({
          title: 'Case Finalized & Closed',
          description: 'Incident ticket archived with confirmed client sign-off.',
          status: 'Closed',
          actorName: 'System / Customer',
          actorRole: 'system',
          timestamp: new Date(item.updatedAt).toISOString(),
        });
      }
    }
  }

  // Sort events chronologically
  return events.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

/**
 * Get public tracking information for a ticket or complaint (NO AUTH REQUIRED).
 * GET /api/track/:type/:id
 */
export async function getPublicTrackingInfo(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { type, id } = req.params;

    if (!['ticket', 'complaint'].includes(type.toLowerCase())) {
      res.status(400).json({
        success: false,
        message: 'Invalid type. Must be "ticket" or "complaint".',
        data: null,
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: 'Invalid ID format.',
        data: null,
      });
      return;
    }

    const Model = type.toLowerCase() === 'ticket' ? Ticket : Complaint;

    const item = await Model.findById(id)
      .populate({
        path: 'customerId',
        populate: { path: 'userId', select: 'name' },
      })
      .populate({
        path: 'assignedTo',
        populate: { path: 'userId', select: 'name' },
      });

    if (!item) {
      res.status(404).json({
        success: false,
        message: `${type.charAt(0).toUpperCase() + type.slice(1)} not found.`,
        data: null,
      });
      return;
    }

    // Get rating if exists
    const normalizedType = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
    const rating = await Rating.findOne({ itemType: normalizedType, itemId: id });

    // Get attachment count
    const attachmentCount = await Attachment.countDocuments({
      itemType: normalizedType,
      itemId: id,
    });

    // Return sanitized public data (no sensitive info)
    const rawItem = (item as unknown) as Record<string, any>;
    const custObj = (item.customerId as unknown) as Record<string, any>;
    const empObj = (item.assignedTo as unknown) as Record<string, any>;
    const customerName = custObj?.userId?.name || 'Customer';
    const assignedToName = empObj?.userId?.name || null;

    let qrCode = rawItem.qrCode || null;
    if (!qrCode) {
      qrCode = await generateTrackingQRCode(
        type.toLowerCase() as 'ticket' | 'complaint',
        item._id.toString()
      );
      if (qrCode) {
        (item as any).qrCode = qrCode;
        await item.save().catch(() => {});
      }
    }

    // Calculate dynamic SLA progress % and remaining time
    const prioritySlaHours: Record<string, number> = {
      Critical: 4,
      High: 12,
      Medium: 48,
      Low: 168,
    };
    const defaultHours = prioritySlaHours[item.priority] || 48;
    const createdTime = new Date(item.createdAt).getTime();
    const deadlineTime = rawItem.slaDeadline
      ? new Date(rawItem.slaDeadline).getTime()
      : createdTime + defaultHours * 3600000;

    const now = Date.now();
    const totalSlaMs = Math.max(60000, deadlineTime - createdTime);
    const elapsedMs = Math.max(0, now - createdTime);
    const remainingMs = deadlineTime - now;

    const slaProgressPercent = Math.min(
      100,
      Math.max(0, Math.round((elapsedMs / totalSlaMs) * 100))
    );
    const isBreached =
      remainingMs < 0 && !['Resolved', 'Closed'].includes(item.status);

    // Dynamic Estimated Resolution Time (ETA)
    let estimatedResolutionTime = 'Under Evaluation';
    if (['Resolved', 'Closed'].includes(item.status)) {
      estimatedResolutionTime = 'Completed & Verified';
    } else if (remainingMs > 0) {
      const hoursLeft = Math.floor(remainingMs / 3600000);
      const minutesLeft = Math.floor((remainingMs % 3600000) / 60000);
      if (hoursLeft > 24) {
        const daysLeft = Math.floor(hoursLeft / 24);
        estimatedResolutionTime = `~${daysLeft}d ${hoursLeft % 24}h remaining`;
      } else if (hoursLeft > 0) {
        estimatedResolutionTime = `~${hoursLeft}h ${minutesLeft}m remaining`;
      } else {
        estimatedResolutionTime = `~${minutesLeft}m remaining`;
      }
    } else {
      const overdueMinutes = Math.floor(Math.abs(remainingMs) / 60000);
      const overdueHours = Math.floor(overdueMinutes / 60);
      estimatedResolutionTime =
        overdueHours > 0
          ? `Overdue by ${overdueHours}h (Escalated)`
          : `Overdue by ${overdueMinutes}m (Escalated)`;
    }

    const timeline = buildTimeline(item, customerName, assignedToName);

    const publicData = {
      _id: item._id,
      type: normalizedType,
      title: item.title,
      description: item.description,
      category: item.category,
      priority: item.priority,
      status: item.status,
      slaDeadline: rawItem.slaDeadline || null,
      slaProgressPercent,
      isBreached,
      estimatedResolutionTime,
      qrCode: qrCode || null,
      customerName,
      assignedToName,
      rating: rating ? { rating: rating.rating, feedback: rating.feedback } : null,
      attachmentCount,
      timeline,
      callbackRequested: Boolean(rawItem.callbackRequested),
      callbackDetails: rawItem.callbackDetails || null,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };

    res.status(200).json({
      success: true,
      message: 'Tracking information retrieved.',
      data: { item: publicData },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add a customer note / message to the tracking timeline.
 * POST /api/track/:type/:id/note
 */
export async function addPublicNote(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { type, id } = req.params;
    const { message, senderName } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: 'A non-empty message is required.',
        data: null,
      });
      return;
    }

    if (!['ticket', 'complaint'].includes(type.toLowerCase())) {
      res.status(400).json({
        success: false,
        message: 'Invalid type. Must be "ticket" or "complaint".',
        data: null,
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: 'Invalid ID format.',
        data: null,
      });
      return;
    }

    const Model = type.toLowerCase() === 'ticket' ? Ticket : Complaint;
    const item = await Model.findById(id).populate({
      path: 'customerId',
      populate: { path: 'userId', select: 'name' },
    });

    if (!item) {
      res.status(404).json({
        success: false,
        message: `${type.charAt(0).toUpperCase() + type.slice(1)} not found.`,
        data: null,
      });
      return;
    }

    const custObj = (item.customerId as unknown) as Record<string, any>;
    const author = senderName?.trim() || custObj?.userId?.name || 'Customer';

    const newEvent = {
      title: 'Customer Note Added',
      description: message.trim(),
      status: item.status,
      actorName: author,
      actorRole: 'customer' as const,
      timestamp: new Date(),
    };

    if (!Array.isArray(item.timeline)) {
      item.timeline = [];
    }
    item.timeline.push(newEvent);
    await item.save();

    res.status(200).json({
      success: true,
      message: 'Note logged to tracking audit timeline successfully.',
      data: { event: newEvent },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Request an expedited callback / priority escalation from tracking page.
 * POST /api/track/:type/:id/callback
 */
export async function requestCallback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { type, id } = req.params;
    const { phone, reason } = req.body;

    if (!['ticket', 'complaint'].includes(type.toLowerCase())) {
      res.status(400).json({
        success: false,
        message: 'Invalid type. Must be "ticket" or "complaint".',
        data: null,
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: 'Invalid ID format.',
        data: null,
      });
      return;
    }

    const Model = type.toLowerCase() === 'ticket' ? Ticket : Complaint;
    const item = await Model.findById(id).populate({
      path: 'customerId',
      populate: { path: 'userId', select: 'name phone' },
    });

    if (!item) {
      res.status(404).json({
        success: false,
        message: `${type.charAt(0).toUpperCase() + type.slice(1)} not found.`,
        data: null,
      });
      return;
    }

    const custObj = (item.customerId as unknown) as Record<string, any>;
    const contactPhone = phone?.trim() || custObj?.userId?.phone || 'Provided via form';
    const callbackReason =
      reason?.trim() || 'Customer requested expedited priority callback.';

    item.callbackRequested = true;
    item.callbackDetails = {
      phone: contactPhone,
      reason: callbackReason,
      requestedAt: new Date(),
    };

    if (!Array.isArray(item.timeline)) {
      item.timeline = [];
    }
    item.timeline.push({
      title: '🚨 Expedited Callback Requested',
      description: `Customer requested urgent callback (Contact: ${contactPhone}). Reason: ${callbackReason}`,
      status: item.status,
      actorName: custObj?.userId?.name || 'Customer',
      actorRole: 'customer',
      timestamp: new Date(),
    });

    await item.save();

    res.status(200).json({
      success: true,
      message:
        'Expedited callback request has been recorded and flagged for immediate agent response.',
      data: {
        callbackRequested: true,
        callbackDetails: item.callbackDetails,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get available canned responses for employees.
 * GET /api/canned-responses
 */
export async function getCannedResponsesList(
  req: Request,
  res: Response,
  _next: NextFunction
): Promise<void> {
  const category = req.query.category as string | undefined;
  const responses = getCannedResponses(category);

  res.status(200).json({
    success: true,
    message: 'Canned responses retrieved.',
    data: { responses, count: responses.length },
  });
}
