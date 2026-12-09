import React from 'react';
import { CheckCircle2, FileDown, FolderOpen, X } from 'lucide-react';
import type { Account, DownloadItem } from '../types';

interface DownloadBarProps {
  open: boolean;
  downloads: DownloadItem[];
  accounts: Account[];
  onClose: () => void;
  onClearCompleted: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export const DownloadBar: React.FC<DownloadBarProps> = ({
  open,
  downloads,
  accounts,
  onClose,
  onClearCompleted,
}) => {
  if (!open || downloads.length === 0) return null;

  const accountNameMap = new Map(accounts.map((a) => [a.id, a.name]));

  return (
    <div className="mt-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-sm shrink-0">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
          最近下载 ({downloads.length})
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearCompleted}
            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            清空已完成
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-5 h-5 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {downloads.slice(0, 5).map((item) => {
          const pct =
            item.totalBytes > 0
              ? Math.round((item.receivedBytes / item.totalBytes) * 100)
              : 0;
          const acctName = accountNameMap.get(item.accountId);
          return (
            <div
              key={item.id}
              className="shrink-0 w-[235px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-pill)] flex items-center justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {item.state === 'completed' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5 text-[#5B5CE6] shrink-0" />
                  )}
                  <span className="text-[11.5px] font-medium text-[var(--text-primary)] truncate">
                    {item.filename}
                  </span>
                </div>
                <div className="text-[10.5px] text-[var(--text-muted)] truncate mt-0.5">
                  {acctName ? `${acctName} · ` : ''}
                  {item.state === 'completed'
                    ? formatBytes(item.receivedBytes)
                    : item.state === 'progressing'
                      ? `${pct}% · ${formatBytes(item.receivedBytes)}`
                      : '已中断'}
                </div>
              </div>

              {item.state === 'completed' && item.savePath && (
                <button
                  type="button"
                  onClick={() => window.museDesk.showDownloadInFolder(item.savePath)}
                  title="在文件夹中显示"
                  className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] shrink-0"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
