import type { ReactNode } from 'react';

const RING_RADIUS = 42;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  ariaLabel?: string;
  className?: string;
  children?: ReactNode;
}

export function ProgressRing({
  percent,
  size = 152,
  strokeWidth = 8,
  color = 'var(--lab-accent-fill)',
  trackColor = 'var(--lab-panel-3)',
  ariaLabel,
  className = '',
  children,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel ?? `${Math.round(clamped)}%`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE * (1 - clamped / 100)}
          className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function WindowDots() {
  return (
    <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
      <span className="h-2.5 w-2.5 rounded-full bg-[#e06c6c]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#e3b25c]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#9fca66]" />
    </span>
  );
}
