import React from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import type { AccountTab } from '../types';

interface TabStripProps {
  accountId: string;
  tabs: AccountTab[];
  activeTabId: string | null;
  accentHex: string;
  onSwitchTab: (accountId: string, tabId: string) => void;
  onCloseTab: (accountId: string, tabId: string) => void;
  onCreateTab: (accountId: string) => void;
}

export const TabStrip: React.FC<TabStripProps> = ({
  accountId,
  tabs,
  activeTabId,
  accentHex,
  onSwitchTab,
  onCloseTab,
  onCreateTab,
}) => {
  if (tabs.length <= 1) return null;

  return (
    <div className="mb-1.5 h-8 flex items-center gap-1.5 overflow-x-auto shrink-0 pr-1">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            onClick={() => onSwitchTab(accountId, tab.id)}
            title={tab.url}
            className={`group h-7 max-w-[200px] min-w-[110px] pl-2.5 pr-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all text-[11.5px] shrink-0 ${
              isActive
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-xs ring-1 ring-[var(--border-hairline)]'
                : 'bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.loading ? (
              <Loader2 className="w-3 h-3 animate-spin shrink-0" style={{ color: accentHex }} />
            ) : (
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{
                  backgroundColor: accentHex,
                  opacity: isActive ? 1 : 0.35,
                }}
              />
            )}
            <span className="truncate flex-1">{tab.title || '新标签页'}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(accountId, tab.id);
              }}
              title="关闭标签页 (Ctrl+W)"
              className="w-4 h-4 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-opacity"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={() => onCreateTab(accountId)}
        title="新建子标签页 (Ctrl+T)"
        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] shrink-0 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
