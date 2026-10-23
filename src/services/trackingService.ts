import api from './api';

export interface PublicTimelineEvent {
  title: string;
  description: string;
  status?: string;
  actorName: string;
  actorRole: 'customer' | 'employee' | 'admin' | 'system';
  timestamp: string;
}

export interface TrackingData {
  _id: string;
  type: 'ticket' | 'complaint' | 'Ticket' | 'Complaint';
  title: string;
  description: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  slaDeadline?: string | null;
  slaProgressPercent?: number;
  isBreached?: boolean;
  estimatedResolutionTime?: string;
  qrCode?: string | null;
  customerName: string;
  assignedToName?: string | null;
  rating?: {
    rating: number;
    feedback?: string;
  } | null;
  attachmentCount: number;
  timeline?: PublicTimelineEvent[];
  callbackRequested?: boolean;
  callbackDetails?: {
    phone?: string;
    reason?: string;
    requestedAt?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CannedResponseItem {
  id: string;
  title: string;
  text: string;
  category: string;
  tags: string[];
}

export const trackingService = {
  /**
   * Fetch public tracking info for a ticket or complaint (no auth required).
   */
  async getPublicTracking(type: string, id: string): Promise<TrackingData> {
    const res = await api.get(`/track/${type}/${id}`);
    return res.data?.data?.item;
  },

  /**
   * Post a public customer note/message onto the tracking timeline.
   */
  async addPublicNote(
    type: string,
    id: string,
    message: string,
    senderName?: string
  ): Promise<{ event: PublicTimelineEvent }> {
    const res = await api.post(`/track/${type}/${id}/note`, {
      message,
      senderName,
    });
    return res.data?.data;
  },

  /**
   * Request an expedited callback / priority escalation directly from the tracking view.
   */
  async requestCallback(
    type: string,
    id: string,
    phone?: string,
    reason?: string
  ): Promise<{ callbackRequested: boolean }> {
    const res = await api.post(`/track/${type}/${id}/callback`, {
      phone,
      reason,
    });
    return res.data?.data;
  },

  /**
   * Fetch canned responses for employee quick replies.
   */
  async getCannedResponses(category?: string): Promise<CannedResponseItem[]> {
    const res = await api.get('/canned-responses', { params: { category } });
    return res.data?.data?.responses || [];
  },
};

export default trackingService;
