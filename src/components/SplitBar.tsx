import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { Account, SplitState } from '../types';
import { DefaultMuseAvatar } from './DefaultMuseAvatar';

interface SplitBarProps {
  accounts: Account[];
  split: SplitState;
  theaterOpen: boolean;
  onFocusPane: (pane: 'primary' | 'secondary') => void;
  onToggleTheater: () => void;
  onCloseSplit: () => void;
}

export const SplitBar: React.FC<SplitBarProps> = ({
  accounts,
  split,
  theaterOpen,
  onFocusPane,
  onToggleTheater,
  onCloseSplit,
}) => {
  const { tr } = useI18n();
  if (!split.enabled || !split.primaryId || !split.secondaryId) return null;
  const primary = accounts.find((a) => a.id === split.primaryId);
  const secondary = accounts.find((a) => a.id === split.secondaryId);
  if (!primary || !secondary) return null;

  const renderPaneBadge = (
    acct: Account,
    pane: 'primary' | 'secondary',
    label: string
  ) => {
    const focused = split.focusedPane === pane;
    return (
      <button
        type="button"
        onClick={() => onFocusPane(pane)}
        className={`flex-1 h-7 px-2.5 rounded-full flex items-center gap-2 transition-all min-w-0 ${
          focused
            ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] shadow-2xs border border-[var(--wf-hairline)]'
            : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
        }`}
      >
        <span
          className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full shrink-0 ${
            pane === 'primary'
              ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-accent)]'
              : 'bg-[#C8641E]/15 text-[#C8641E]'
          }`}
        >
          {label}
        </span>
        {acct.avatarUrl ? (
          <img
            src={acct.avatarUrl}
            alt={acct.name}
            className="w-4 h-4 rounded-full object-cover shrink-0"
          />
        ) : (
          <DefaultMuseAvatar color={acct.color} size={16} className="rounded-full" />
        )}
        <span className="font-editorial text-[13px] truncate">{acct.name}</span>
      </button>
    );
  };

  return (
    <div className="mb-2 h-8 p-0.5 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] flex items-center gap-1 shrink-0">
      {renderPaneBadge(primary, 'primary', tr('左屏', 'Left'))}
      {renderPaneBadge(secondary, 'secondary', tr('右屏', 'Right'))}
      <button
        type="button"
        onClick={onToggleTheater}
        title={tr('开启/关闭双 Muse 互动剧场', 'Toggle Dual-Muse Interactive Theater')}
        className={`wf-press h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
          theaterOpen
            ? 'bg-[var(--wf-accent)] text-[var(--wf-page)]'
            : 'bg-[var(--wf-page)] text-[var(--wf-accent)] border border-[var(--wf-hairline)] hover:bg-[var(--wf-accent-soft)]'
        }`}
      >
        <Sparkles className="w-3 h-3" />
        <span>{tr('互动剧场', 'Theater')}</span>
      </button>
      <button
        type="button"
        onClick={onCloseSplit}
        title={tr('退出分屏 (Ctrl+\\)', 'Exit Split Screen')}
        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-flag)] hover:bg-[var(--wf-page)] shrink-0 transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
