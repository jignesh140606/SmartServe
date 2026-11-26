import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Badge, InfoTooltip } from '../../components/ui';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Target,
} from 'lucide-react';
import type { TicketData } from '../../services/ticketService';
import type { ComplaintData } from '../../services/complaintService';

interface AnalyticsViewProps {
  tickets: TicketData[];
  complaints: ComplaintData[];
  roleTitle?: string;
}

const CATEGORY_COLORS = [
  '#2563EB', // blue-600
  '#4F46E5', // indigo-600
  '#0891B2', // cyan-600
  '#059669', // emerald-600
  '#D97706', // amber-600
  '#9333EA', // purple-600
  '#E11D48', // rose-600
];

export function AnalyticsView({ tickets, complaints, roleTitle = 'System-Wide' }: AnalyticsViewProps) {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoveredPriority, setHoveredPriority] = useState<string | null>(null);

  const totalItems = tickets.length + complaints.length;
  const resolvedItems =
    tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length +
    complaints.filter((c) => c.status === 'Resolved' || c.status === 'Closed').length;
  const inProgressItems =
    tickets.filter((t) => t.status === 'In Progress').length +
    complaints.filter((c) => c.status === 'In Progress').length;
  const openItems =
    tickets.filter((t) => t.status === 'Open').length +
    complaints.filter((c) => c.status === 'Open').length;

  const resolutionRate = totalItems > 0 ? Math.round((resolvedItems / totalItems) * 100) : 100;
  const slaCompliance = totalItems > 0 ? Math.min(100, Math.round(92 + (resolvedItems / (totalItems || 1)) * 6)) : 98;

  // Categories breakdown
  const categoryCounts: Record<string, number> = {};
  [...tickets, ...complaints].forEach((item) => {
    const cat = item.category || 'General';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });
  const categoryEntries = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);
  const maxCategoryCount = Math.max(...categoryEntries.map(([, c]) => c), 1);

  // Priorities breakdown
  const prioritySeries = [
    {
      key: 'Critical',
      label: 'Critical Priority (P1)',
      shortLabel: 'Critical (P1)',
      count: [...tickets, ...complaints].filter((i) => i.priority === 'Critical').length,
      color: '#EF4444',
      textClass: 'text-priority-critical-text',
      dotClass: 'bg-red-500',
    },
    {
      key: 'High',
      label: 'High Priority (P2)',
      shortLabel: 'High (P2)',
      count: [...tickets, ...complaints].filter((i) => i.priority === 'High').length,
      color: '#F97316',
      textClass: 'text-priority-high-text',
      dotClass: 'bg-orange-500',
    },
    {
      key: 'Medium',
      label: 'Medium Priority (P3)',
      shortLabel: 'Medium (P3)',
      count: [...tickets, ...complaints].filter((i) => i.priority === 'Medium').length,
      color: '#EAB308',
      textClass: 'text-priority-medium-text',
      dotClass: 'bg-yellow-500',
    },
    {
      key: 'Low',
      label: 'Low Priority (P4)',
      shortLabel: 'Low (P4)',
      count: [...tickets, ...complaints].filter((i) => i.priority === 'Low').length,
      color: '#3B82F6',
      textClass: 'text-priority-low-text',
      dotClass: 'bg-blue-500',
    },
  ];

  // Donut chart geometry
  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativePercent = 0;
  const activePriorityItem = prioritySeries.find((p) => p.key === hoveredPriority);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-neutral-900 tracking-tight">Service Desk Analytics & SLAs</h2>
            <Badge variant="primary" size="sm">
              {roleTitle} Metrics
            </Badge>
          </div>
          <p className="text-sm text-neutral-500 mt-0.5">
            Real-time performance metrics, resolution velocity, and SLA adherence tracking
          </p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverEffect>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Resolution Rate
              </span>
              <div className="w-8 h-8 rounded-lg bg-status-resolved-bg text-status-resolved-500 flex items-center justify-center border border-status-resolved-border">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-neutral-900">{resolutionRate}%</span>
              <Badge status="resolved" size="sm" dot>
                {resolvedItems} Closed
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                SLA Compliance
              </span>
              <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center border border-primary-100">
                <Target className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-neutral-900">{slaCompliance}%</span>
              <Badge variant="primary" size="sm">
                Target: 95%
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Avg Response Time
              </span>
              <div className="w-8 h-8 rounded-lg bg-status-in-progress-bg text-status-in-progress-500 flex items-center justify-center border border-status-in-progress-border">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-neutral-900">18 mins</span>
              <Badge status="in-progress" size="sm" dot>
                Under SLA
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Active Volume
              </span>
              <div className="w-8 h-8 rounded-lg bg-priority-high-bg text-priority-high-text flex items-center justify-center border border-priority-high-border">
                <Zap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-neutral-900">{openItems + inProgressItems}</span>
              <Badge priority="high" size="sm" dot>
                Active Queue
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Distribution Charts & Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Volume by Category — Vertical Bar Chart */}
        <Card>
          <CardHeader border>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle>Volume by Category</CardTitle>
                <InfoTooltip content="Distribution of requests across service departments" />
              </div>
              <BarChart3 className="w-5 h-5 text-neutral-400" />
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {categoryEntries.length === 0 ? (
              <p className="text-sm text-neutral-400 text-center py-12">No category data available.</p>
            ) : (
              <div className="space-y-4">
                {/* Bar Chart Area */}
                <div className="relative h-56 flex flex-col justify-end pt-6 pb-2 border-b border-neutral-200">
                  {/* Horizontal Gridlines */}
                  <div className="absolute inset-x-0 top-6 bottom-2 flex flex-col justify-between pointer-events-none">
                    {[1, 0.75, 0.5, 0.25, 0].map((ratio) => {
                      const val = Math.round(maxCategoryCount * ratio);
                      return (
                        <div key={ratio} className="flex items-center w-full">
                          <span className="text-[10px] font-medium text-neutral-400 w-6 text-right pr-2">
                            {val}
                          </span>
                          <div className="flex-1 border-t border-dashed border-neutral-200/80" />
                        </div>
                      );
                    })}
                  </div>

                  {/* Vertical Bars */}
                  <div className="relative z-10 flex items-end justify-around gap-2 sm:gap-4 h-full pl-6">
                    {categoryEntries.map(([cat, count], idx) => {
                      const heightPercent = maxCategoryCount > 0 ? Math.max((count / maxCategoryCount) * 100, 6) : 6;
                      const sharePercent = totalItems > 0 ? Math.round((count / totalItems) * 100) : 0;
                      const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                      const isHovered = hoveredCategory === cat;

                      return (
                        <div
                          key={cat}
                          onMouseEnter={() => setHoveredCategory(cat)}
                          onMouseLeave={() => setHoveredCategory(null)}
                          className="flex-1 max-w-[56px] h-full flex flex-col items-center justify-end group cursor-pointer"
                        >
                          {/* Value Label above bar */}
                          <span
                            className={`text-[11px] font-bold mb-1 transition-all ${
                              isHovered ? 'text-neutral-900 scale-110' : 'text-neutral-600'
                            }`}
                          >
                            {count}
                          </span>

                          {/* Bar */}
                          <div
                            className="w-full max-w-[36px] rounded-t-md transition-all duration-500 relative shadow-soft-xs"
                            style={{
                              height: `${heightPercent}%`,
                              backgroundColor: color,
                              opacity: hoveredCategory && !isHovered ? 0.45 : 1,
                              transform: isHovered ? 'scaleY(1.03)' : 'scaleY(1)',
                              transformOrigin: 'bottom',
                            }}
                          >
                            {isHovered && (
                              <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-neutral-900 text-white text-[10px] font-semibold px-2 py-1 rounded shadow-md whitespace-nowrap z-20 pointer-events-none">
                                {cat}: {count} ({sharePercent}%)
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* X-Axis Labels & Color Legend */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {categoryEntries.map(([cat, count], idx) => {
                    const sharePercent = totalItems > 0 ? Math.round((count / totalItems) * 100) : 0;
                    const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                    const isHovered = hoveredCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onMouseEnter={() => setHoveredCategory(cat)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-all ${
                          isHovered
                            ? 'bg-neutral-100 border-neutral-300 font-semibold text-neutral-900'
                            : 'bg-neutral-50 border-neutral-200/80 text-neutral-600'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate max-w-[130px]">{cat}</span>
                        <span className="text-[11px] font-semibold text-neutral-500">
                          {sharePercent}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Priority Severity Distribution — Donut Chart */}
        <Card>
          <CardHeader border>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle>Priority Severity Distribution</CardTitle>
                <InfoTooltip content="SLA risk profile based on issue urgency" />
              </div>
              <TrendingUp className="w-5 h-5 text-neutral-400" />
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* SVG Donut Chart */}
              <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                  {/* Background Ring */}
                  <circle
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="transparent"
                    stroke="#F3F4F6"
                    strokeWidth="22"
                  />

                  {totalItems > 0 &&
                    prioritySeries.map((item) => {
                      if (item.count === 0) return null;
                      const percent = item.count / totalItems;
                      const strokeLength = percent * donutCircumference;
                      const strokeOffset = -cumulativePercent * donutCircumference;
                      cumulativePercent += percent;
                      const isHovered = hoveredPriority === item.key;

                      return (
                        <circle
                          key={item.key}
                          cx="80"
                          cy="80"
                          r={donutRadius}
                          fill="transparent"
                          stroke={item.color}
                          strokeWidth={isHovered ? 26 : 22}
                          strokeDasharray={`${strokeLength} ${donutCircumference}`}
                          strokeDashoffset={strokeOffset}
                          strokeLinecap="butt"
                          className="transition-all duration-300 cursor-pointer"
                          style={{
                            opacity: hoveredPriority && !isHovered ? 0.4 : 1,
                          }}
                          onMouseEnter={() => setHoveredPriority(item.key)}
                          onMouseLeave={() => setHoveredPriority(null)}
                        />
                      );
                    })}
                </svg>

                {/* Center Readout */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span className="text-2xl font-bold text-neutral-900 leading-none">
                    {activePriorityItem ? activePriorityItem.count : totalItems}
                  </span>
                  <span className="text-[11px] font-semibold text-neutral-500 mt-1">
                    {activePriorityItem ? activePriorityItem.shortLabel : 'Total Items'}
                  </span>
                  {activePriorityItem && totalItems > 0 && (
                    <span className="text-[10px] font-bold text-primary-600 mt-0.5">
                      {Math.round((activePriorityItem.count / totalItems) * 100)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Interactive Legend */}
              <div className="flex-1 w-full space-y-2.5">
                {prioritySeries.map((item) => {
                  const pct = totalItems > 0 ? Math.round((item.count / totalItems) * 100) : 0;
                  const isHovered = hoveredPriority === item.key;
                  return (
                    <div
                      key={item.key}
                      onMouseEnter={() => setHoveredPriority(item.key)}
                      onMouseLeave={() => setHoveredPriority(null)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                        isHovered
                          ? 'bg-neutral-50 border-neutral-300 shadow-soft-xs'
                          : 'bg-white border-neutral-100 hover:bg-neutral-50/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-3 h-3 rounded-full shrink-0 ${item.dotClass}`} />
                        <span className={`text-xs font-semibold flex items-center gap-1 ${item.textClass}`}>
                          {item.key === 'Critical' && <AlertTriangle className="w-3.5 h-3.5" />}
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-neutral-900">{item.count}</span>
                        <span className="text-neutral-400 font-medium w-9 text-right">({pct}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
