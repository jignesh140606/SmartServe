import React from 'react';
import { Info } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface InfoTooltipProps {
  content: string | React.ReactNode;
  className?: string;
  iconClassName?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export function InfoTooltip({
  content,
  className,
  iconClassName,
  position = 'top',
}: InfoTooltipProps) {
  if (!content) return null;

  return (
    <div className={cn('relative inline-flex items-center group cursor-help select-none', className)}>
      <button
        type="button"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-neutral-400 hover:text-primary-600 hover:bg-neutral-100 transition-colors focus:outline-none focus:ring-1 focus:ring-primary-500"
        aria-label="Information"
      >
        <Info className={cn('w-3.5 h-3.5', iconClassName)} />
      </button>

      {/* Tooltip Floating Bubble */}
      <div
        className={cn(
          'absolute z-50 pointer-events-none opacity-0 scale-95 transition-all duration-150 ease-out group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto',
          'w-64 max-w-xs px-2.5 py-1.5 text-xs text-white font-normal bg-neutral-900/95 backdrop-blur-sm rounded-lg shadow-soft-lg',
          position === 'top' && 'bottom-full left-1/2 -translate-x-1/2 mb-2',
          position === 'bottom' && 'top-full left-1/2 -translate-x-1/2 mt-2',
          position === 'right' && 'left-full top-1/2 -translate-y-1/2 ml-2',
          position === 'left' && 'right-full top-1/2 -translate-y-1/2 mr-2'
        )}
      >
        <span className="block leading-relaxed">{content}</span>
        {/* Tooltip Arrow */}
        <div
          className={cn(
            'absolute w-2 h-2 bg-neutral-900/95 rotate-45',
            position === 'top' && 'top-full left-1/2 -translate-x-1/2 -translate-y-1',
            position === 'bottom' && 'bottom-full left-1/2 -translate-x-1/2 translate-y-1',
            position === 'right' && 'right-full top-1/2 translate-x-1 -translate-y-1/2',
            position === 'left' && 'left-full top-1/2 -translate-x-1 -translate-y-1/2'
          )}
        />
      </div>
    </div>
  );
}
