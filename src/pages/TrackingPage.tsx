import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  User,
  ShieldCheck,
  ArrowLeft,
  Paperclip,
  Star,
  RefreshCw,
  Clock,
  Printer,
  MessageSquare,
  PhoneCall,
  Send,
  Radio,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { trackingService, type TrackingData, type PublicTimelineEvent } from '../services/trackingService';
import { SlaBadge } from '../components/ui/SlaBadge';

export const TrackingPage: React.FC = () => {
  const { type = 'ticket', id = '' } = useParams<{ type: string; id: string }>();
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Live Auto-Polling State (Feature 4)
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(true);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  const [statusNotification, setStatusNotification] = useState<string | null>(null);
  const prevStatusRef = useRef<string | null>(null);

  // Quick Customer Note State (Feature 6)
  const [noteText, setNoteText] = useState<string>('');
  const [noteAuthor, setNoteAuthor] = useState<string>('');
  const [submittingNote, setSubmittingNote] = useState<boolean>(false);
  const [noteSuccess, setNoteSuccess] = useState<boolean>(false);
  const [isNoteSectionOpen, setIsNoteSectionOpen] = useState<boolean>(false);

  // Expedited Callback State (Feature 6)
  const [showCallbackModal, setShowCallbackModal] = useState<boolean>(false);
  const [callbackPhone, setCallbackPhone] = useState<string>('');
  const [callbackReason, setCallbackReason] = useState<string>('');
  const [submittingCallback, setSubmittingCallback] = useState<boolean>(false);

  const fetchTracking = async (isBackground = false) => {
    try {
      if (!isBackground) {
        setRefreshing(true);
      }
      const res = await trackingService.getPublicTracking(type, id);

      // Check if status changed during live polling
      if (prevStatusRef.current && prevStatusRef.current !== res.status) {
        setStatusNotification(`Status updated to "${res.status}" by specialist.`);
        setTimeout(() => setStatusNotification(null), 7000);
      }
      prevStatusRef.current = res.status;

      setData(res);
      setError(null);
      setLastSyncTime(new Date());
    } catch (err: any) {
      if (!isBackground) {
        console.error('Tracking fetch failed:', err);
        setError(
          err.response?.data?.message ||
            'Unable to find ticket or complaint with the provided ID. Please verify your tracking link.'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchTracking();
    }
  }, [type, id]);

  // Live Auto-Refresh Interval (12 seconds)
  useEffect(() => {
    if (!autoSyncEnabled || !id) return;

    const interval = setInterval(() => {
      fetchTracking(true);
    }, 12000);

    return () => clearInterval(interval);
  }, [autoSyncEnabled, type, id]);

  // Handle Note Submission
  const handleSendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    try {
      setSubmittingNote(true);
      await trackingService.addPublicNote(type, id, noteText.trim(), noteAuthor.trim() || undefined);
      setNoteText('');
      setNoteSuccess(true);
      setTimeout(() => setNoteSuccess(false), 4000);
      await fetchTracking(true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit note. Please try again.');
    } finally {
      setSubmittingNote(false);
    }
  };

  // Handle Callback Request
  const handleRequestCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingCallback(true);
      await trackingService.requestCallback(type, id, callbackPhone.trim(), callbackReason.trim());
      setStatusNotification('Priority callback request has been registered and alerted to support!');
      setShowCallbackModal(false);
      await fetchTracking(true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to request callback. Please try again.');
    } finally {
      setSubmittingCallback(false);
    }
  };

  // Print Official Incident Report (Feature 5)
  const handlePrintReport = () => {
    window.print();
  };

  const steps = ['Open', 'In Progress', 'Resolved', 'Closed'];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'Open':
        return 0;
      case 'In Progress':
        return 1;
      case 'Resolved':
        return 2;
      case 'Closed':
        return 3;
      default:
        return 0;
    }
  };

  const currentStep = data ? getStepIndex(data.status) : 0;

  // SLA Color helper
  const getSlaProgressColor = (percent: number, isClosed: boolean, isBreached: boolean) => {
    if (isClosed) return 'bg-emerald-500';
    if (isBreached) return 'bg-red-500 animate-pulse';
    if (percent > 85) return 'bg-amber-500';
    return 'bg-blue-600';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/20 py-8 px-4 sm:px-6 lg:px-8 print:p-0 print:bg-white">
      {/* Print-Only Official Letterhead Header */}
      <div className="hidden print:block mb-8 border-b-2 border-gray-900 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">SMARTSERVE INCIDENT REPORT</h1>
            <p className="text-xs text-gray-500 font-mono mt-0.5">Automated Service Desk & SLA Audit Document</p>
          </div>
          <div className="text-right text-xs text-gray-600 font-mono">
            <p>Verification Code: SS-{data?._id.slice(-8).toUpperCase()}</p>
            <p>Generated: {new Date().toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Header - Hidden in Print */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Portal
          </Link>

          <div className="flex items-center gap-3">
            {/* Live Auto-Sync Status Beacon (Feature 4) */}
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-gray-200 text-xs shadow-xs">
              <span className="relative flex h-2 w-2">
                {autoSyncEnabled && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    autoSyncEnabled ? 'bg-emerald-500' : 'bg-gray-400'
                  }`}
                />
              </span>
              <button
                type="button"
                onClick={() => setAutoSyncEnabled(!autoSyncEnabled)}
                className="text-gray-700 hover:text-blue-600 font-medium"
                title="Toggle real-time auto sync"
              >
                {autoSyncEnabled ? 'Live Pulse: ON' : 'Live Pulse: PAUSED'}
              </button>
            </div>

            {/* Print Official Summary Button (Feature 5) */}
            <button
              type="button"
              onClick={handlePrintReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg shadow-xs transition-colors"
              title="Print or export incident certificate to PDF"
            >
              <Printer className="w-3.5 h-3.5 text-gray-600" />
              Download PDF / Print
            </button>
          </div>
        </div>

        {/* Live Notification Toast */}
        {statusNotification && (
          <div className="p-4 rounded-xl bg-blue-600 text-white shadow-lg flex items-center justify-between animate-fade-in print:hidden">
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <Radio className="w-4 h-4 animate-spin" />
              <span>{statusNotification}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotification(null)}
              className="text-blue-200 hover:text-white text-xs font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl p-12 border border-gray-100 shadow-sm text-center space-y-4">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
            <p className="text-sm font-medium text-gray-600">
              Retrieving live status for {type} #{id.slice(-6)}...
            </p>
          </div>
        ) : error || !data ? (
          <div className="bg-white rounded-2xl p-10 border border-gray-200 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Record Not Found</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">{error}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => fetchTracking()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry Status Check
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden divide-y divide-gray-100 print:border-none print:shadow-none">
            {/* Header section with QR & metadata */}
            <div className="p-6 sm:p-8 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white print:bg-white print:text-gray-900 print:p-0 print:pb-6">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 backdrop-blur-xs text-blue-200 border border-white/15 uppercase tracking-wider print:bg-gray-100 print:text-gray-800 print:border-gray-300">
                      {data.type} #{data._id.slice(-8).toUpperCase()}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        data.priority === 'Critical'
                          ? 'bg-red-500/20 text-red-200 border border-red-400/30 print:bg-red-100 print:text-red-800'
                          : data.priority === 'High'
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/30 print:bg-amber-100 print:text-amber-800'
                          : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 print:bg-emerald-100 print:text-emerald-800'
                      }`}
                    >
                      {data.priority} Priority
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-200 border border-blue-400/30 print:bg-blue-100 print:text-blue-800">
                      Status: {data.status}
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-2xl font-bold text-white mb-1 leading-tight print:text-gray-900">
                    {data.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-blue-200/90 pt-1 print:text-gray-600">
                    <span>Category: <strong className="text-white print:text-gray-900">{data.category}</strong></span>
                    <span>•</span>
                    <span>Logged by: <strong className="text-white print:text-gray-900">{data.customerName}</strong></span>
                    <span>•</span>
                    <span>Date: {new Date(data.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* QR Code & Live Sync Indicator */}
                <div className="flex items-center gap-4 shrink-0 bg-white/10 p-3 rounded-xl border border-white/10 backdrop-blur-xs print:bg-transparent print:border-gray-200 print:p-2">
                  {data.qrCode ? (
                    <img
                      src={data.qrCode}
                      alt="Tracking QR Code"
                      className="w-20 h-20 bg-white rounded-lg p-1 shadow-xs object-contain"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-white/20 rounded-lg flex items-center justify-center text-[10px] text-white">
                      QR Code
                    </div>
                  )}
                  <div className="text-xs space-y-1.5 print:hidden">
                    <p className="text-blue-100 font-semibold text-[11px]">Direct QR Pass</p>
                    <p className="text-[10px] text-blue-300">Scan to track on mobile</p>
                    <button
                      type="button"
                      onClick={() => fetchTracking()}
                      disabled={refreshing}
                      className="inline-flex items-center gap-1 text-[11px] text-blue-200 hover:text-white bg-white/10 hover:bg-white/20 px-2 py-1 rounded transition-colors"
                    >
                      <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                      {refreshing ? 'Syncing...' : 'Sync Now'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Stepper Progress Lifecycle */}
            <div className="p-6 sm:p-8 bg-slate-50/50 print:bg-transparent">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-6 flex items-center justify-between">
                <span>Resolution Lifecycle</span>
                <span className="text-[11px] font-normal lowercase text-gray-400">
                  Step {currentStep + 1} of 4
                </span>
              </h2>

              <div className="relative">
                {/* Connecting bar */}
                <div className="hidden sm:block absolute top-1/2 left-0 right-0 h-0.5 bg-gray-200 -translate-y-1/2 z-0" />

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-2 relative z-10">
                  {steps.map((step, idx) => {
                    const isPassed = idx < currentStep;
                    const isCurrent = idx === currentStep;

                    return (
                      <div
                        key={step}
                        className={`flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2 p-2 rounded-lg ${
                          isCurrent ? 'bg-blue-50/80 sm:bg-transparent' : ''
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                            isPassed
                              ? 'bg-emerald-500 text-white shadow-xs'
                              : isCurrent
                              ? 'bg-blue-600 text-white ring-4 ring-blue-100 shadow-xs'
                              : 'bg-white text-gray-400 border border-gray-300'
                          }`}
                        >
                          {isPassed ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <span>{idx + 1}</span>
                          )}
                        </div>

                        <div>
                          <p
                            className={`text-xs font-semibold ${
                              isCurrent
                                ? 'text-blue-600'
                                : isPassed
                                ? 'text-emerald-700'
                                : 'text-gray-400'
                            }`}
                          >
                            {step}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {idx === 0
                              ? 'Logged & Verified'
                              : idx === 1
                              ? 'Specialist Assigned'
                              : idx === 2
                              ? 'Fix Implemented'
                              : 'Case Closed'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Dynamic SLA Countdown Bar & ETA Metrics (Feature 3) */}
            <div className="p-6 sm:p-8 bg-white space-y-4">
              <div className="p-5 rounded-xl border border-gray-200 bg-gradient-to-br from-slate-50 to-blue-50/30">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
                      SLA Performance & Estimated Resolution Time (ETA)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-gray-700">
                      ETA: <strong className="text-blue-700">{data.estimatedResolutionTime || 'Evaluating'}</strong>
                    </span>
                  </div>
                </div>

                {/* Progress bar container */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 font-medium">
                    <span>Elapsed Window ({data.slaProgressPercent || 0}%)</span>
                    <span>
                      {data.isBreached ? (
                        <span className="text-red-600 font-bold">⚠️ Overdue Breach</span>
                      ) : ['Resolved', 'Closed'].includes(data.status) ? (
                        <span className="text-emerald-600 font-bold">SLA Met on Time</span>
                      ) : (
                        <span>Target: {data.slaDeadline ? new Date(data.slaDeadline).toLocaleString() : 'Open'}</span>
                      )}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-2.5 rounded-full transition-all duration-500 ${getSlaProgressColor(
                        data.slaProgressPercent || 0,
                        ['Resolved', 'Closed'].includes(data.status),
                        Boolean(data.isBreached)
                      )}`}
                      style={{ width: `${Math.min(100, data.slaProgressPercent || 0)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Status Indicators Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-xl border border-gray-200 bg-white">
                  <span className="text-xs text-gray-500 font-medium">Service SLA</span>
                  <div className="mt-2">
                    <SlaBadge deadline={data.slaDeadline} status={data.status} />
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-gray-200 bg-white">
                  <span className="text-xs text-gray-500 font-medium">Assigned Specialist</span>
                  <div className="mt-2 flex items-center gap-2">
                    <User className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-gray-800 truncate">
                      {data.assignedToName || 'Awaiting Assignment'}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-gray-200 bg-white">
                  <span className="text-xs text-gray-500 font-medium">Attached Proof / Documents</span>
                  <div className="mt-2 flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-gray-500" />
                    <span className="text-xs font-semibold text-gray-800">
                      {data.attachmentCount} File(s)
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="pt-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Request Summary & Details
                </h3>
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-700 leading-relaxed whitespace-pre-line">
                  {data.description}
                </div>
              </div>

              {/* Expedited Callback Banner if Active */}
              {data.callbackRequested && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs text-rose-900">
                  <div className="flex items-center gap-2.5">
                    <PhoneCall className="w-4 h-4 text-rose-600 shrink-0 animate-bounce" />
                    <div>
                      <p className="font-semibold">Expedited Callback Alert Active</p>
                      <p className="text-[11px] text-rose-700">
                        Priority desk has been notified to phone you for urgent clarification.
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300">
                    Prioritized
                  </span>
                </div>
              )}

              {/* CSAT Rating display if available */}
              {data.rating && (
                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-900">
                      Customer Satisfaction Rating (CSAT)
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= data.rating!.rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {data.rating.feedback && (
                    <p className="text-xs text-amber-800 italic">"{data.rating.feedback}"</p>
                  )}
                </div>
              )}
            </div>

            {/* Detailed Activity Timeline & Audit Trail (Feature 1) */}
            <div className="p-6 sm:p-8 bg-slate-50/60 print:bg-white space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    Live Activity Timeline & Audit Trail
                  </h3>
                  <p className="text-xs text-gray-500">
                    Immutable event log of actions, transitions, and notes for this {data.type.toLowerCase()}.
                  </p>
                </div>
                <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-md font-medium">
                  {data.timeline?.length || 0} Event(s)
                </span>
              </div>

              {/* Timeline Items */}
              <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
                {data.timeline && data.timeline.length > 0 ? (
                  data.timeline.map((evt: PublicTimelineEvent, idx: number) => {
                    const isCustomer = evt.actorRole === 'customer';
                    const isEmployee = evt.actorRole === 'employee';
                    const isNote = evt.title.includes('Note');

                    return (
                      <div key={idx} className="relative group">
                        {/* Dot indicator */}
                        <div
                          className={`absolute -left-6 sm:-left-8 top-1 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-xs ${
                            isNote
                              ? 'bg-purple-600 ring-4 ring-purple-100'
                              : isCustomer
                              ? 'bg-blue-600 ring-4 ring-blue-100'
                              : isEmployee
                              ? 'bg-emerald-600 ring-4 ring-emerald-100'
                              : 'bg-slate-700 ring-4 ring-slate-100'
                          }`}
                        >
                          {idx + 1}
                        </div>

                        {/* Event Card */}
                        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs hover:border-gray-300 transition-colors">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <span className="text-xs font-bold text-gray-900">
                              {evt.title}
                            </span>
                            <span className="text-[11px] text-gray-400 font-mono">
                              {new Date(evt.timestamp).toLocaleString()}
                            </span>
                          </div>

                          <p className="text-xs text-gray-600 leading-relaxed">
                            {evt.description}
                          </p>

                          <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                            <span className="flex items-center gap-1.5">
                              <User className="w-3 h-3 text-gray-400" />
                              <span>{evt.actorName}</span>
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase tracking-wider bg-gray-100 text-gray-600">
                                {evt.actorRole}
                              </span>
                            </span>
                            {evt.status && (
                              <span className="text-gray-400">
                                Phase: <strong className="text-gray-700">{evt.status}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-gray-400 italic">No events recorded yet.</p>
                )}
              </div>
            </div>

            {/* Quick Customer Action Section (Feature 6) - Hidden in Print */}
            <div className="p-6 sm:p-8 bg-white print:hidden space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                    Need to provide additional information?
                  </h4>
                  <p className="text-xs text-gray-500">
                    Send a note or request a priority callback directly from this tracking view.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNoteSectionOpen(!isNoteSectionOpen)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {isNoteSectionOpen ? 'Close Note Form' : 'Post Note'}
                    {isNoteSectionOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCallbackModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    Request Expedited Callback
                  </button>
                </div>
              </div>

              {/* Note Form Expansion */}
              {isNoteSectionOpen && (
                <form onSubmit={handleSendNote} className="mt-3 p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Your Name (Optional)
                      </label>
                      <input
                        type="text"
                        value={noteAuthor}
                        onChange={(e) => setNoteAuthor(e.target.value)}
                        placeholder={data.customerName || 'Your Name'}
                        className="w-full text-xs px-3 py-1.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      Message / Additional Proof Notes *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="e.g. Tried restarting router, error code #044 still persists..."
                      className="w-full text-xs p-3 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    {noteSuccess ? (
                      <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Note appended to timeline!
                      </span>
                    ) : (
                      <span className="text-[11px] text-gray-500">
                        Notes are publicly visible to the assigned specialist.
                      </span>
                    )}

                    <button
                      type="submit"
                      disabled={submittingNote || !noteText.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {submittingNote ? 'Saving...' : 'Submit Note'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500 print:bg-white print:border-t print:border-gray-200">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Verified by SmartServe Service Desk</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-gray-400">
                  Last synced: {lastSyncTime.toLocaleTimeString()}
                </span>
                <span className="print:hidden">•</span>
                <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700 print:hidden">
                  Customer Sign In
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Expedited Callback Modal */}
      {showCallbackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in print:hidden">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900">Request Expedited Callback</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCallbackModal(false)}
                className="text-gray-400 hover:text-gray-600 text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Flag this incident for immediate phone consultation from our priority response team.
            </p>

            <form onSubmit={handleRequestCallback} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Contact Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+1 (555) 000-0000"
                  value={callbackPhone}
                  onChange={(e) => setCallbackPhone(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason for Urgency
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Critical production outage, need specialist on line..."
                  value={callbackReason}
                  onChange={(e) => setCallbackReason(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCallbackModal(false)}
                  className="px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCallback || !callbackPhone.trim()}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50"
                >
                  {submittingCallback ? 'Alerting Team...' : 'Submit Callback Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackingPage;
