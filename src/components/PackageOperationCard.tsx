import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Package,
  RefreshCw,
  X,
} from 'lucide-react';
import { UPDATES_OPERATION, useAppState } from '../context/AppContext';

export const PackageOperationCard: React.FC<{
  showResult?: boolean;
  onTap?: () => void;
  className?: string;
}> = ({ showResult = false, onTap, className = '' }) => {
  const {
    activePackage,
    activePackageName,
    packageRemoving,
    packageCancelling,
    packageProgress,
    packageStatus,
    packageLog,
    lastPackageResult,
    cancelPackageOperation,
    dismissPackageResult,
  } = useAppState();

  const [showLog, setShowLog] = useState(false);

  if (activePackage) {
    const isUpdateAll = activePackage === UPDATES_OPERATION;
    const verb = packageCancelling
      ? 'Cancelling'
      : packageRemoving
      ? 'Removing'
      : isUpdateAll
      ? 'Updating'
      : 'Installing';
    const pct = Math.round(packageProgress * 100);
    const logLines = packageLog
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(-6);

    return (
      <div
        onClick={onTap}
        className={`ss-card overflow-hidden transition-all ${onTap ? 'cursor-pointer' : ''} ${className}`}
      >
        <div className="p-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]"
              style={{
                backgroundColor: 'var(--ss-primary-soft)',
                color: 'var(--ss-primary)',
              }}
            >
              {isUpdateAll ? <RefreshCw size={19} /> : <Package size={19} />}
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="truncate text-[14px] font-semibold"
                style={{ color: 'var(--ss-text-primary)' }}
              >
                {verb} {activePackageName}
              </div>
              <div className="truncate text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
                {packageStatus}
              </div>
            </div>
            <div
              className="tabular-nums text-[14px] font-bold"
              style={{ color: 'var(--ss-primary)' }}
            >
              {pct}%
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                cancelPackageOperation();
              }}
              disabled={packageCancelling || packageRemoving}
              title="Cancel"
              aria-label="Cancel operation"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-opacity disabled:opacity-40 cursor-pointer"
              style={{
                backgroundColor: 'rgba(248, 113, 113, 0.14)',
                color: 'var(--ss-error)',
              }}
            >
              <X size={16} />
            </button>
          </div>

          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--ss-surface-light)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(5, pct)}%`,
                backgroundColor: 'var(--ss-primary)',
              }}
            />
          </div>

          {logLines.length > 0 && (
            <div className="mt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLog((v) => !v);
                }}
                className="flex items-center gap-1 py-1 text-[12px] font-semibold cursor-pointer"
                style={{ color: 'var(--ss-primary)' }}
              >
                <span>{showLog ? 'Hide output' : 'Show apt log'}</span>
                {showLog ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {showLog && (
                <pre
                  className="font-mono-ss mt-1 overflow-x-auto rounded-[10px] p-2.5 text-[11px] leading-relaxed"
                  style={{
                    backgroundColor: 'var(--ss-surface-light)',
                    color: 'var(--ss-text-muted)',
                  }}
                >
                  {logLines.join('\n')}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (showResult && lastPackageResult) {
    const success = lastPackageResult.ok && !lastPackageResult.cancelled;
    const isUpdateAll = lastPackageResult.package === UPDATES_OPERATION;
    const color = success
      ? 'var(--ss-accent)'
      : lastPackageResult.cancelled
      ? 'var(--ss-warning)'
      : 'var(--ss-error)';

    return (
      <div
        onClick={onTap}
        className={`ss-card overflow-hidden transition-all ${onTap ? 'cursor-pointer' : ''} ${className}`}
      >
        <div className="flex items-center gap-3 p-4">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]"
            style={{
              backgroundColor: 'var(--ss-primary-soft)',
              color: 'var(--ss-primary)',
            }}
          >
            {isUpdateAll ? <RefreshCw size={19} /> : <Package size={19} />}
          </div>
          <div className="min-w-0 flex-1">
            <div
              className="truncate text-[14px] font-semibold"
              style={{ color: 'var(--ss-text-primary)' }}
            >
              {lastPackageResult.message}
            </div>
            <div className="truncate text-[12px]" style={{ color: 'var(--ss-text-muted)' }}>
              {!isUpdateAll && success && !lastPackageResult.removed
                ? 'Ready in your Linux desktop menu and shell'
                : 'Open the Linux App Store for details'}
            </div>
          </div>
          {success ? (
            <CheckCircle2 size={20} style={{ color }} />
          ) : (
            <Info size={20} style={{ color }} />
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismissPackageResult();
            }}
            title="Dismiss"
            aria-label="Dismiss notification"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--ss-surface-light)] cursor-pointer"
            style={{ color: 'var(--ss-text-muted)' }}
          >
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  return null;
};
