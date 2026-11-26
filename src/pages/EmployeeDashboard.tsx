import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  SidebarLayout,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  Badge,
  Input,
  Select,
  Textarea,
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Modal,
  SlaBadge,
  QRCodeModal,
  AttachmentSection,
  CannedResponsesModal,
  CustomerFeedbackSection,
  InfoTooltip,
} from '../components/ui';
import {
  TicketCheck,
  CheckCircle2,
  Clock,
  LogOut,
  Search,
  Plus,
  Loader2,
  FileQuestion,
  Sparkles,
  RefreshCw,
  Mail,
  Briefcase,
  Ticket,
  AlertTriangle,
  Filter,
  ChevronDown,
  ArrowUpDown,
  LayoutDashboard,
  Flame,
  ArrowRight,
  QrCode,
  Paperclip,
  MessageSquare,
  Star,
  ShieldCheck,
} from 'lucide-react';
import {
  complaintService,
  type ComplaintData,
  type ComplaintStatus,
} from '../services/complaintService';
import {
  ticketService,
  type TicketData,
  type TicketPriority,
  type TicketStatus,
} from '../services/ticketService';
import {
  ratingService,
  type RatingStats,
  type RatingData,
} from '../services/ratingService';
import { formatTimeAgo, getPriorityWeight } from '../lib/dateUtils';
import { AnalyticsView } from './shared/AnalyticsView';
import { SettingsView } from './shared/SettingsView';

type EmployeeViewTab = 'overview' | 'my-work' | 'tickets' | 'complaints' | 'reviews' | 'analytics' | 'settings';

interface EmployeeWorkItem {
  id: string;
  kind: 'Ticket' | 'Complaint';
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  customerName: string;
  customerEmail: string;
  slaDeadline?: string;
  qrCode?: string;
  createdAt: string;
  updatedAt: string;
}

export function EmployeeDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<EmployeeViewTab>('overview');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target as Node)) {
        setIsFilterDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Rating & Feedback states
  const [ratingStats, setRatingStats] = useState<RatingStats | null>(null);
  const [recentRatings, setRecentRatings] = useState<RatingData[]>([]);

  // Modal states for new features
  const [activeQrModal, setActiveQrModal] = useState<{
    isOpen: boolean;
    itemType: 'ticket' | 'complaint';
    itemId: string;
    title: string;
    qrCode?: string | null;
  }>({
    isOpen: false,
    itemType: 'ticket',
    itemId: '',
    title: '',
    qrCode: null,
  });

  const [activeAttachmentModal, setActiveAttachmentModal] = useState<{
    isOpen: boolean;
    itemType: 'ticket' | 'complaint';
    itemId: string;
    title: string;
  }>({
    isOpen: false,
    itemType: 'ticket',
    itemId: '',
    title: '',
  });

  const [activeCannedModal, setActiveCannedModal] = useState<{
    isOpen: boolean;
    itemCategory?: string;
  }>({
    isOpen: false,
    itemCategory: undefined,
  });

  // Data states
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [complaints, setComplaints] = useState<ComplaintData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'priority'>('date');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Direct Incident Logging Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Technical Support',
    priority: 'Medium' as TicketPriority,
    description: '',
  });

  useEffect(() => {
    fetchAssignedWork();
  }, []);

  const fetchAssignedWork = async () => {
    try {
      setIsLoading(true);
      const [ticketsData, complaintsData, statsData, ratingsData] = await Promise.all([
        ticketService.getTickets().catch(() => []),
        complaintService.getComplaints().catch(() => []),
        ratingService.getRatingStats().catch(() => null),
        ratingService.getAllRatings().catch(() => []),
      ]);
      if (ticketsData) setTickets(ticketsData);
      if (complaintsData) setComplaints(complaintsData);
      if (statsData) setRatingStats(statsData);
      if (ratingsData) setRecentRatings(ratingsData);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  const handleTicketStatusUpdate = async (ticketId: string, newStatus: TicketStatus) => {
    try {
      const updated = await ticketService.updateTicketStatus(ticketId, newStatus);
      setTickets((prev) => prev.map((t) => (t._id === ticketId ? updated : t)));
      setToastMessage(`Ticket status updated to ${newStatus}.`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch {
      setToastMessage('Failed to update ticket status.');
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const handleComplaintStatusUpdate = async (complaintId: string, newStatus: ComplaintStatus) => {
    try {
      const updated = await complaintService.updateComplaintStatus(complaintId, newStatus);
      setComplaints((prev) => prev.map((c) => (c._id === complaintId ? updated : c)));
      setToastMessage(`Complaint status updated to ${newStatus}.`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch {
      setToastMessage('Failed to update complaint status.');
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const handleCreateDirectItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description) return;

    try {
      setIsSubmitting(true);
      if (activeTab === 'complaints') {
        const newComplaint = await complaintService.createComplaint(formData);
        setComplaints([newComplaint, ...complaints]);
        setToastMessage('Complaint logged successfully.');
      } else {
        const newTicket = await ticketService.createTicket(formData);
        setTickets([newTicket, ...tickets]);
        setToastMessage('Ticket logged successfully.');
      }
      setIsModalOpen(false);
      setFormData({
        title: '',
        category: 'Technical Support',
        priority: 'Medium',
        description: '',
      });
      setTimeout(() => setToastMessage(null), 3500);
    } catch {
      setToastMessage('Failed to log record.');
      setTimeout(() => setToastMessage(null), 3500);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Combine tickets + complaints into "My Work"
  const myWorkCombined: EmployeeWorkItem[] = [
    ...tickets.map((t) => ({
      id: t._id,
      kind: 'Ticket' as const,
      title: t.title,
      description: t.description,
      category: t.category,
      priority: t.priority,
      status: t.status,
      customerName: t.customerId?.userId?.name || 'Customer Account',
      customerEmail: t.customerId?.userId?.email || 'N/A',
      slaDeadline: t.slaDeadline,
      qrCode: t.qrCode,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    })),
    ...complaints.map((c) => ({
      id: c._id,
      kind: 'Complaint' as const,
      title: c.title,
      description: c.description,
      category: c.category,
      priority: c.priority,
      status: c.status,
      customerName: c.customerId?.userId?.name || 'Customer Account',
      customerEmail: c.customerId?.userId?.email || 'N/A',
      slaDeadline: c.slaDeadline,
      qrCode: c.qrCode,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    })),
  ].sort((a, b) => {
    // 1. Prioritize active items: In Progress & Open MUST appear first before completed items
    const isAActive = a.status === 'In Progress' || a.status === 'Open';
    const isBActive = b.status === 'In Progress' || b.status === 'Open';
    if (isAActive && !isBActive) return -1;
    if (!isAActive && isBActive) return 1;

    // 2. If user explicitly chose priority sorting, sort by priority within the active group
    if (sortBy === 'priority') {
      const pDiff = getPriorityWeight(b.priority) - getPriorityWeight(a.priority);
      if (pDiff !== 0) return pDiff;
    }

    // 3. Newest updated / assigned activity first
    return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
  });

  // Urgent subset for Overview (Critical or High priority)
  const urgentItems = myWorkCombined.filter(
    (item) => (item.priority === 'Critical' || item.priority === 'High') && item.status !== 'Resolved' && item.status !== 'Closed'
  );

  const filteredMyWork = myWorkCombined.filter((item) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = item.title.toLowerCase().includes(query);
    const customerMatch = item.customerName.toLowerCase().includes(query);
    const categoryMatch = item.category?.toLowerCase().includes(query);
    const searchPass = !searchQuery || titleMatch || customerMatch || categoryMatch;
    const statusPass =
      statusFilter === 'all' || item.status.toLowerCase() === statusFilter.toLowerCase();
    return searchPass && statusPass;
  });

  // Dedicated Tickets / Complaints list (sorted active-first & newest-first)
  const rawTabList = activeTab === 'tickets' ? tickets : complaints;
  const currentTabList = [...rawTabList].sort((a, b) => {
    const isAActive = a.status === 'In Progress' || a.status === 'Open';
    const isBActive = b.status === 'In Progress' || b.status === 'Open';
    if (isAActive && !isBActive) return -1;
    if (!isAActive && isBActive) return 1;
    return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
  });
  const filteredTabList = currentTabList.filter((item) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = item.title.toLowerCase().includes(query);
    const customerMatch = item.customerId?.userId?.name?.toLowerCase().includes(query) || false;
    const categoryMatch = item.category?.toLowerCase().includes(query) || false;
    const searchPass = !searchQuery || titleMatch || customerMatch || categoryMatch;
    const statusPass =
      statusFilter === 'all' || item.status.toLowerCase() === statusFilter.toLowerCase();
    return searchPass && statusPass;
  });

  const totalAssignedCount = myWorkCombined.length;
  const inProgressCount = myWorkCombined.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = myWorkCombined.filter((c) => c.status === 'Resolved' || c.status === 'Closed').length;
  const urgentCount = urgentItems.length;

  return (
    <SidebarLayout
      activeNavId={
        activeTab === 'overview'
          ? 'dashboard'
          : activeTab === 'my-work' || activeTab === 'tickets'
          ? 'tickets'
          : activeTab === 'complaints'
          ? 'queues'
          : activeTab === 'analytics'
          ? 'analytics'
          : activeTab === 'settings'
          ? 'settings'
          : 'dashboard'
      }
      topbarTitle="Support Specialist Workspace"
      ticketsBadge={tickets.length}
      queuesBadge={complaints.length}
      onNavSelect={(id) => {
        if (id === 'dashboard') setActiveTab('overview');
        else if (id === 'tickets') setActiveTab('my-work');
        else if (id === 'queues') setActiveTab('complaints');
        else if (id === 'customers') navigate('/admin');
        else if (id === 'analytics') setActiveTab('analytics');
        else if (id === 'settings') setActiveTab('settings');
      }}
      onNewTicketClick={() => setIsModalOpen(true)}
    >
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-neutral-900 tracking-tight">Agent Service Desk</h2>
            <Badge variant="primary" size="sm">
              Assigned Specialist
            </Badge>
          </div>
          <p className="text-sm text-neutral-500 mt-0.5">
            Signed in as <strong className="text-neutral-700">{user?.name}</strong> ({user?.email})
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Work Queue Switcher with Filter Dropdown */}
          <div className="relative inline-flex items-center shrink-0 bg-neutral-100 p-1 rounded-lg border border-neutral-200 shadow-soft-xs" ref={filterDropdownRef}>
            <button
              onClick={() => {
                setActiveTab('overview');
                setSearchQuery('');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'bg-white text-primary-700 shadow-soft-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Overview
            </button>

            <button
              onClick={() => setIsFilterDropdownOpen((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab !== 'overview'
                  ? 'bg-white text-primary-700 shadow-soft-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Filter className="w-3.5 h-3.5 text-primary-600" />
              <span>
                {activeTab === 'overview'
                  ? 'Filter'
                  : activeTab === 'my-work'
                  ? `My Work (${totalAssignedCount})`
                  : activeTab === 'tickets'
                  ? `Tickets (${tickets.length})`
                  : activeTab === 'complaints'
                  ? `Complaints (${complaints.length})`
                  : activeTab === 'reviews'
                  ? `Reviews (${recentRatings.length})`
                  : 'Filter'}
              </span>
              <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform ${isFilterDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isFilterDropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-56 bg-white rounded-xl border border-neutral-200 shadow-soft-lg py-1.5 z-50 animate-in fade-in slide-in-from-top-1">
                <div className="px-3 py-1.5 border-b border-neutral-100 mb-1">
                  <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Assigned Queues</p>
                </div>
                {[
                  { id: 'overview' as const, label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
                  { id: 'my-work' as const, label: 'All My Work', count: totalAssignedCount, icon: <Briefcase className="w-3.5 h-3.5" /> },
                  { id: 'tickets' as const, label: 'Service Tickets', count: tickets.length, icon: <Ticket className="w-3.5 h-3.5" /> },
                  { id: 'complaints' as const, label: 'Formal Complaints', count: complaints.length, icon: <AlertTriangle className="w-3.5 h-3.5" /> },
                  { id: 'reviews' as const, label: 'Customer Reviews', count: recentRatings.length, icon: <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" /> },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setActiveTab(opt.id);
                      setSearchQuery('');
                      setIsFilterDropdownOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-xs font-medium flex items-center justify-between text-left transition-colors ${
                      (activeTab as string) === opt.id
                        ? 'bg-primary-50 text-primary-700 font-semibold'
                        : 'text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={(activeTab as string) === opt.id ? 'text-primary-600' : 'text-neutral-400'}>
                        {opt.icon}
                      </span>
                      <span>{opt.label}</span>
                    </div>
                    {typeof opt.count === 'number' && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                        (activeTab as string) === opt.id
                          ? 'bg-primary-100 text-primary-800'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}>
                        {opt.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button variant="secondary" size="sm" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={fetchAssignedWork}>
            Refresh
          </Button>

          {user?.role === 'admin' && (
            <Button
              variant="primary"
              size="sm"
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-soft-xs"
              leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
              onClick={() => navigate('/admin')}
            >
              Admin Center
            </Button>
          )}

          <Button variant="secondary" size="sm" leftIcon={<LogOut className="w-3.5 h-3.5" />} onClick={logout}>
            Sign Out
          </Button>

          <Button variant="primary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setIsModalOpen(true)}>
            Log Incident
          </Button>
        </div>
      </div>

      {/* Action Notification Toast */}
      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-status-resolved-bg border border-status-resolved-border flex items-center justify-between text-status-resolved-text text-sm shadow-soft-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-status-resolved-500 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-xs font-semibold text-status-resolved-600 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Render Active Tab */}
      {activeTab === 'analytics' ? (
        <AnalyticsView tickets={tickets} complaints={complaints} roleTitle="Desk" />
      ) : activeTab === 'settings' ? (
        <SettingsView />
      ) : activeTab === 'reviews' ? (
        <div className="space-y-6">
          <CustomerFeedbackSection
            stats={ratingStats}
            ratings={recentRatings}
            isLoading={isLoading}
          />
        </div>
      ) : activeTab === 'overview' ? (
        /* 2. EMPLOYEE DASHBOARD OVERVIEW HOME VIEW */
        <div className="space-y-6">
          {/* Personal Metric Cards (5 Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card hoverEffect>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Assigned Work Total
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center border border-primary-100">
                    <TicketCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-neutral-900">{totalAssignedCount} Items</span>
                  <Badge variant="primary" size="sm">
                    Personal Queue
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card hoverEffect>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    In Progress
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-status-in-progress-bg text-status-in-progress-500 flex items-center justify-center border border-status-in-progress-border">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-neutral-900">{inProgressCount} Active</span>
                  <Badge status="in-progress" size="sm" dot>
                    Handling Now
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card hoverEffect>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Resolved Successfully
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-status-resolved-bg text-status-resolved-500 flex items-center justify-center border border-status-resolved-border">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-neutral-900">{resolvedCount} Completed</span>
                  <Badge status="resolved" size="sm" dot>
                    Closed Out
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card
              hoverEffect
              className="border-amber-200/80 bg-gradient-to-br from-amber-50/40 via-white to-white cursor-pointer transition-transform hover:-translate-y-0.5"
              onClick={() => setActiveTab('reviews')}
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                    CSAT Satisfaction
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-soft-xs">
                    <Star className="w-4 h-4 fill-white" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-amber-700">
                      {ratingStats && ratingStats.totalRatings > 0
                        ? Number(ratingStats.averageRating).toFixed(1)
                        : recentRatings.length > 0
                          ? (recentRatings.reduce((s, r) => s + r.rating, 0) / recentRatings.length).toFixed(1)
                          : '5.0'}
                    </span>
                    <span className="text-xs font-semibold text-neutral-400">/ 5.0</span>
                  </div>
                  <Badge variant="warning" size="sm" className="cursor-pointer hover:bg-amber-200">
                    {ratingStats?.totalRatings || recentRatings.length} Reviews &rarr;
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card hoverEffect>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Urgent (Critical / High)
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-priority-critical-bg text-priority-critical-text flex items-center justify-center border border-priority-critical-border">
                    <Flame className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-neutral-900">{urgentCount} Urgent</span>
                  <Badge priority="critical" size="sm" dot>
                    High Attention
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Urgent Items List (High & Critical) */}
          <Card>
            <CardHeader border>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>Urgent Action Queue</CardTitle>
                    <InfoTooltip content="Assigned items requiring immediate resolution or progress status updates" />
                    <Badge priority="critical" size="sm">
                      Critical & High SLA
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => setActiveTab('my-work')}
                >
                  View All Work ({totalAssignedCount})
                </Button>
              </div>
            </CardHeader>

            <CardContent noPadding>
              {isLoading ? (
                <div className="py-12 text-center text-neutral-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary-600" />
                  Loading urgent assignments...
                </div>
              ) : urgentItems.length === 0 ? (
                <div className="py-12 text-center text-neutral-400">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-status-resolved-500 opacity-80" />
                  <p className="font-semibold text-neutral-800">No Pending Urgent Items!</p>
                  <p className="text-xs text-neutral-500 mt-0.5">All critical and high priority tasks are handled.</p>
                </div>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {urgentItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-neutral-50/50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          <Badge variant={item.kind === 'Ticket' ? 'primary' : 'danger'} size="sm">
                            {item.kind}
                          </Badge>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-neutral-900 text-sm">{item.title}</span>
                            <Badge priority={item.priority as any} dot size="sm">
                              {item.priority}
                            </Badge>
                            <Badge status={item.status as any} dot size="sm">
                              {item.status}
                            </Badge>
                            <SlaBadge deadline={item.slaDeadline} status={item.status} />
                          </div>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            Customer: <strong className="text-neutral-700">{item.customerName}</strong> ({item.customerEmail}) •{' '}
                            Category: <span className="text-neutral-700">{item.category}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end lg:self-center shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-neutral-500 hover:text-blue-600"
                          title="Smart Auto-Replies"
                          onClick={() => setActiveCannedModal({ isOpen: true, itemCategory: item.category })}
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-neutral-500 hover:text-primary-600"
                          title="View / Upload Documents & Evidence"
                          onClick={() =>
                            setActiveAttachmentModal({
                              isOpen: true,
                              itemType: item.kind === 'Ticket' ? 'ticket' : 'complaint',
                              itemId: item.id,
                              title: item.title,
                            })
                          }
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-neutral-500 hover:text-primary-600"
                          title="Live QR Tracking"
                          onClick={() =>
                            setActiveQrModal({
                              isOpen: true,
                              itemType: item.kind === 'Ticket' ? 'ticket' : 'complaint',
                              itemId: item.id,
                              title: item.title,
                              qrCode: item.qrCode,
                            })
                          }
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </Button>

                        <span className="text-xs text-neutral-400 flex items-center gap-1 mx-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeAgo(item.updatedAt || item.createdAt)}
                        </span>

                        <select
                          value={item.status}
                          onChange={(e) => {
                            if (item.kind === 'Ticket') {
                              handleTicketStatusUpdate(item.id, e.target.value as TicketStatus);
                            } else {
                              handleComplaintStatusUpdate(item.id, e.target.value as ComplaintStatus);
                            }
                          }}
                          className="text-xs font-semibold bg-neutral-100 border border-neutral-200 rounded-lg px-2.5 py-1.5 text-neutral-800 focus:bg-white focus:border-primary-500 transition-colors"
                        >
                          <option value="Open">Open</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Mark Resolved</option>
                          <option value="Closed">Close</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>

            <CardFooter border className="justify-between text-xs text-neutral-500">
              <span>{urgentItems.length} urgent tasks requiring attention</span>
              <span className="flex items-center gap-1 text-primary-600 font-medium">
                <Sparkles className="w-3.5 h-3.5" /> High priority SLA guaranteed
              </span>
            </CardFooter>
          </Card>
        </div>
      ) : (
        /* My Work (Combined) or Dedicated Views Table */
        <Card>
          <CardHeader border>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle>
                    {activeTab === 'my-work' ? 'My Work — Unified Queue' : activeTab === 'tickets' ? 'My Assigned Tickets' : 'SLA Complaints Queue'}
                  </CardTitle>
                  <InfoTooltip
                    content={
                      activeTab === 'my-work'
                        ? 'Combined queue of all service tickets and complaints assigned to you'
                        : activeTab === 'tickets'
                        ? 'Service tickets assigned to your engineering desk'
                        : 'Formal complaints and high-priority SLA escalations assigned to your desk'
                    }
                  />
                  {activeTab === 'my-work' && (
                    <span className="text-xs font-medium text-neutral-500 flex items-center gap-1">
                      <ArrowUpDown className="w-3 h-3" /> Sorted by {sortBy === 'priority' ? 'Priority' : 'Recent Activity'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-48">
                  <Input
                    placeholder="Filter work..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    leftIcon={<Search className="w-3.5 h-3.5" />}
                  />
                </div>

                {activeTab === 'my-work' && (
                  <div className="w-36">
                    <Select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'priority' | 'date')}
                    >
                      <option value="priority">Sort by Priority</option>
                      <option value="date">Sort by Recent</option>
                    </Select>
                  </div>
                )}

                <div className="w-36">
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </Select>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent noPadding>
            <TableContainer className="border-none rounded-none shadow-none">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type & ID</TableHead>
                    <TableHead>Subject & Customer</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Current Status</TableHead>
                    <TableHead>SLA Timer</TableHead>
                    <TableHead>Last Activity</TableHead>
                    <TableHead className="min-w-[140px]">Update Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeTab === 'my-work' ? (
                    isLoading ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-10 text-neutral-400">
                          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary-600" />
                          Loading assigned queue...
                        </TableCell>
                      </TableRow>
                    ) : filteredMyWork.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-10 text-neutral-400">
                          <FileQuestion className="w-8 h-8 mx-auto mb-2 opacity-40" />
                          <p className="font-medium">No assigned items found in your work queue.</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMyWork.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <span className="font-mono text-xs font-semibold text-primary-700">
                                {item.kind === 'Ticket' ? 'TCK' : 'CMP'}-{item.id.substring(item.id.length - 6).toUpperCase()}
                              </span>
                              <Badge variant={item.kind === 'Ticket' ? 'primary' : 'danger'} size="sm">
                                {item.kind}
                              </Badge>
                            </div>
                          </TableCell>

                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-semibold text-neutral-900 leading-tight">{item.title}</span>
                              <span className="text-xs text-neutral-500 mt-0.5 flex items-center gap-1">
                                <Mail className="w-3 h-3 text-neutral-400" />
                                {item.customerName} ({item.customerEmail})
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <span className="text-xs text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded">
                              {item.category}
                            </span>
                          </TableCell>

                          <TableCell>
                            <Badge priority={item.priority as any} dot size="sm">
                              {item.priority}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <Badge status={item.status as any} dot size="sm">
                              {item.status}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <SlaBadge deadline={item.slaDeadline} status={item.status} />
                          </TableCell>

                          <TableCell className="text-xs text-neutral-500 whitespace-nowrap">
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                              {formatTimeAgo(item.updatedAt || item.createdAt)}
                            </span>
                          </TableCell>

                          {/* Status Update Dropdown (Open -> In Progress -> Resolved -> Closed) */}
                          <TableCell>
                            <select
                              value={item.status}
                              onChange={(e) => {
                                if (item.kind === 'Ticket') {
                                  handleTicketStatusUpdate(item.id, e.target.value as TicketStatus);
                                } else {
                                  handleComplaintStatusUpdate(item.id, e.target.value as ComplaintStatus);
                                }
                              }}
                              className="w-full text-xs font-semibold bg-neutral-50 border border-neutral-200 rounded-lg px-2.5 py-1.5 text-neutral-800 focus:bg-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                            >
                              <option value="Open">Open</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Resolved">Resolved</option>
                              <option value="Closed">Closed</option>
                            </select>
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-1.5 text-neutral-500 hover:text-blue-600"
                                title="Smart Auto-Replies"
                                onClick={() => setActiveCannedModal({ isOpen: true, itemCategory: item.category })}
                              >
                                <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-1.5 text-neutral-500 hover:text-primary-600"
                                title="Documents & Evidence"
                                onClick={() =>
                                  setActiveAttachmentModal({
                                    isOpen: true,
                                    itemType: item.kind === 'Ticket' ? 'ticket' : 'complaint',
                                    itemId: item.id,
                                    title: item.title,
                                  })
                                }
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-1.5 text-neutral-500 hover:text-primary-600"
                                title="Live QR Tracking"
                                onClick={() =>
                                  setActiveQrModal({
                                    isOpen: true,
                                    itemType: item.kind === 'Ticket' ? 'ticket' : 'complaint',
                                    itemId: item.id,
                                    title: item.title,
                                    qrCode: item.qrCode,
                                  })
                                }
                              >
                                <QrCode className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )
                  ) : (
                    isLoading ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-10 text-neutral-400">
                          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary-600" />
                          Loading assigned items...
                        </TableCell>
                      </TableRow>
                    ) : filteredTabList.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-10 text-neutral-400">
                          <FileQuestion className="w-8 h-8 mx-auto mb-2 opacity-40" />
                          <p className="font-medium">No assigned items found.</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTabList.map((item) => (
                        <TableRow key={item._id}>
                          <TableCell className="font-mono text-xs font-semibold text-primary-700">
                            {item._id.length > 8
                              ? `${activeTab === 'tickets' ? 'TCK' : 'CMP'}-${item._id
                                .substring(item._id.length - 6)
                                .toUpperCase()}`
                              : item._id}
                          </TableCell>

                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-semibold text-neutral-900 leading-tight">{item.title}</span>
                              <span className="text-xs text-neutral-500 mt-0.5 flex items-center gap-1">
                                <Mail className="w-3 h-3 text-neutral-400" />
                                {item.customerId?.userId?.name || 'Customer'} ({item.customerId?.userId?.email || 'N/A'})
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <span className="text-xs text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded">
                              {item.category}
                            </span>
                          </TableCell>

                          <TableCell>
                            <Badge priority={item.priority as any} dot size="sm">
                              {item.priority}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <Badge status={item.status as any} dot size="sm">
                              {item.status}
                            </Badge>
                          </TableCell>

                          <TableCell>
                            <SlaBadge deadline={item.slaDeadline} status={item.status} />
                          </TableCell>

                          <TableCell className="text-xs text-neutral-500 whitespace-nowrap">
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                              {formatTimeAgo(item.updatedAt || item.createdAt)}
                            </span>
                          </TableCell>

                          <TableCell>
                            <select
                              value={item.status}
                              onChange={(e) => {
                                if (activeTab === 'tickets') {
                                  handleTicketStatusUpdate(item._id, e.target.value as TicketStatus);
                                } else {
                                  handleComplaintStatusUpdate(item._id, e.target.value as ComplaintStatus);
                                }
                              }}
                              className="w-full text-xs font-semibold bg-neutral-50 border border-neutral-200 rounded-lg px-2.5 py-1.5 text-neutral-800 focus:bg-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                            >
                              <option value="Open">Open</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Resolved">Resolved</option>
                              <option value="Closed">Closed</option>
                            </select>
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-1.5 text-neutral-500 hover:text-blue-600"
                                title="Smart Auto-Replies"
                                onClick={() => setActiveCannedModal({ isOpen: true, itemCategory: item.category })}
                              >
                                <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-1.5 text-neutral-500 hover:text-primary-600"
                                title="Documents & Evidence"
                                onClick={() =>
                                  setActiveAttachmentModal({
                                    isOpen: true,
                                    itemType: activeTab === 'tickets' ? 'ticket' : 'complaint',
                                    itemId: item._id,
                                    title: item.title,
                                  })
                                }
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-1.5 text-neutral-500 hover:text-primary-600"
                                title="Live QR Tracking"
                                onClick={() =>
                                  setActiveQrModal({
                                    isOpen: true,
                                    itemType: activeTab === 'tickets' ? 'ticket' : 'complaint',
                                    itemId: item._id,
                                    title: item.title,
                                    qrCode: item.qrCode,
                                  })
                                }
                              >
                                <QrCode className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>

          <CardFooter border className="justify-between text-xs text-neutral-500">
            <span>
              {activeTab === 'my-work' ? filteredMyWork.length : filteredTabList.length} items in personal work queue
            </span>
            <span className="flex items-center gap-1 text-primary-600 font-medium">
              <Sparkles className="w-3.5 h-3.5" /> Items under active SLA monitoring
            </span>
          </CardFooter>
        </Card>
      )}

      {/* Direct Incident Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={activeTab === 'complaints' ? 'Log Support Complaint' : 'Log Service Ticket'}
        description="Record a direct client communication or technical task."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleCreateDirectItem} isLoading={isSubmitting}>
              Add to Queue
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateDirectItem} className="space-y-4">
          <Input
            label="Subject"
            placeholder="Issue summary"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Priority"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as TicketPriority })}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </Select>

            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <option value="Technical Support">Technical Support</option>
              <option value="API & Infrastructure">API & Infrastructure</option>
              <option value="Billing & Plans">Billing & Plans</option>
            </Select>
          </div>

          <Textarea
            label="Detailed Description"
            placeholder="Agent notes, error logs, and client details..."
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            required
          />
        </form>
      </Modal>

      {/* QR Code Live Tracking Modal */}
      <QRCodeModal
        isOpen={activeQrModal.isOpen}
        onClose={() => setActiveQrModal((prev) => ({ ...prev, isOpen: false }))}
        itemType={activeQrModal.itemType}
        itemId={activeQrModal.itemId}
        itemTitle={activeQrModal.title}
        qrCodeDataUrl={activeQrModal.qrCode}
      />

      {/* Smart Canned Responses Modal */}
      <CannedResponsesModal
        isOpen={activeCannedModal.isOpen}
        onClose={() => setActiveCannedModal({ isOpen: false })}
        itemCategory={activeCannedModal.itemCategory}
      />

      {/* Documents & Evidence Attachment Modal */}
      <Modal
        isOpen={activeAttachmentModal.isOpen}
        onClose={() => setActiveAttachmentModal((prev) => ({ ...prev, isOpen: false }))}
        title={`Documents & Evidence — ${activeAttachmentModal.title}`}
        size="lg"
      >
        <AttachmentSection
          itemType={activeAttachmentModal.itemType}
          itemId={activeAttachmentModal.itemId}
          canUpload={true}
          canDelete={true}
        />
      </Modal>
    </SidebarLayout>
  );
}
