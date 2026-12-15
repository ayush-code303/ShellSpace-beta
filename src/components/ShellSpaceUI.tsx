import React from 'react';
import { Search, X } from 'lucide-react';

export const SectionHeading: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2
        className="text-[20px] font-semibold tracking-[-0.35px] leading-tight"
        style={{ color: 'var(--ss-text-primary)' }}
      >
        {title}
      </h2>
      {subtitle && (
        <p className="mt-1 text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
          {subtitle}
        </p>
      )}
    </div>
    {action}
  </div>
);

export const GroupCard: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div className={`ss-card overflow-hidden ${className}`}>{children}</div>
);

export const InsetDivider: React.FC<{ indent?: number }> = ({ indent = 68 }) => (
  <div
    className="h-px"
    style={{
      marginLeft: `${indent}px`,
      backgroundColor: 'var(--ss-surface-border)',
      opacity: 0.75,
    }}
  />
);

export const EmptyCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}> = ({ icon, title, subtitle, action }) => (
  <GroupCard>
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3" style={{ color: 'var(--ss-text-dim)' }}>
        {icon}
      </div>
      <div
        className="text-[16px] font-semibold tracking-[-0.15px]"
        style={{ color: 'var(--ss-text-primary)' }}
      >
        {title}
      </div>
      <p className="mt-1 max-w-sm text-[13px]" style={{ color: 'var(--ss-text-muted)' }}>
        {subtitle}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  </GroupCard>
);

export const SearchField: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}> = ({ value, onChange, placeholder }) => (
  <div
    className="flex items-center gap-2.5 border px-3.5 py-2.5 transition-colors focus-within:border-[var(--ss-primary)]"
    style={{
      borderRadius: 'var(--ss-radius-btn)',
      backgroundColor: 'var(--ss-card-bg)',
      borderColor: 'var(--ss-surface-border)',
    }}
  >
    <Search size={17} style={{ color: 'var(--ss-text-muted)' }} className="shrink-0" />
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-transparent text-[14px] outline-none placeholder:text-[var(--ss-text-muted)]"
      style={{ color: 'var(--ss-text-primary)' }}
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="shrink-0 rounded-full p-0.5 cursor-pointer"
        style={{ color: 'var(--ss-text-dim)' }}
      >
        <X size={16} />
      </button>
    )}
  </div>
);

export const SegmentedTabs: React.FC<{
  tabs: { label: string; count?: number; icon?: React.ReactNode }[];
  selected: number;
  onChange: (index: number) => void;
}> = ({ tabs, selected, onChange }) => (
  <div
    className="inline-flex max-w-full flex-wrap items-center gap-1 p-1"
    style={{
      borderRadius: 'var(--ss-radius-btn)',
      backgroundColor: 'var(--ss-surface-light)',
    }}
  >
    {tabs.map((tab, i) => {
      const isSelected = i === selected;
      return (
        <button
          key={tab.label}
          type="button"
          onClick={() => onChange(i)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            borderRadius: 'calc(var(--ss-radius-btn) - 3px)',
            backgroundColor: isSelected ? 'var(--ss-card-bg)' : 'transparent',
            color: isSelected ? 'var(--ss-text-primary)' : 'var(--ss-text-muted)',
          }}
        >
          {tab.icon}
          <span>{tab.label}</span>
          {typeof tab.count === 'number' && (
            <span className="tabular-nums opacity-70">({tab.count})</span>
          )}
        </button>
      );
    })}
  </div>
);
