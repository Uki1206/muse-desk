import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Moon,
  MoreHorizontal,
  Pin,
  Plus,
  Settings,
  Sun,
  SunMoon,
  VolumeX,
} from 'lucide-react';
import { ACCENT_PALETTES } from '../constants';
import type {
  Account,
  AccountRuntimeState,
  SplitState,
  ThemeMode,
} from '../types';

interface SidebarProps {
  accounts: Account[];
  runtime: Record<string, AccountRuntimeState>;
  activeAccountId: string | null;
  split: SplitState;
  collapsed: boolean;
  theme: ThemeMode;
  hasUpdateAvailable: boolean;
  onSelectAccount: (id: string) => void;
  onReorderAccounts: (orderedIds: string[]) => void;
  onAddAccount: () => void;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
}

function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const Sidebar: React.FC<SidebarProps> = ({
  accounts,
  runtime,
  activeAccountId,
  split,
  collapsed,
  theme,
  hasUpdateAvailable,
  onSelectAccount,
  onReorderAccounts,
  onAddAccount,
  onCycleTheme,
  onOpenSettings,
}) => {
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const hasCooldown = accounts.some(
    (a) => typeof a.cooldownUntil === 'number' && a.cooldownUntil > now
  );

  useEffect(() => {
    if (!hasCooldown) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasCooldown]);

  const activeCount = Object.values(runtime).filter(
    (r) => r.status === 'active' || r.status === 'loading'
  ).length;

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    const ids = accounts.map((a) => a.id);
    const fromIdx = ids.indexOf(dragId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      ids.splice(fromIdx, 1);
      ids.splice(toIdx, 0, dragId);
      onReorderAccounts(ids);
    }
    setDragId(null);
    setDragOverId(null);
  };

  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : SunMoon;
  const themeLabel =
    theme === 'light' ? '浅色瓷白' : theme === 'dark' ? '深色曜石' : '跟随系统';

  return (
    <aside
      className={`shrink-0 flex flex-col justify-between pb-3 transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[68px] px-2' : 'w-[228px] px-2.5'
      }`}
    >
      {/* Top Brand Header */}
      <div className="flex flex-col min-h-0 flex-1">
        <div
          className={`flex items-center mb-2.5 ${
            collapsed ? 'justify-center pt-1' : 'justify-between px-2 pt-1'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#6B72F7] to-[#4E4BD8] flex items-center justify-center shadow-sm shrink-0">
              <span className="text-[11px] font-bold text-white tracking-tight">M</span>
            </div>
            {!collapsed && (
              <span className="text-[13.5px] font-semibold tracking-tight text-[var(--text-primary)] truncate">
                MuseDesk
              </span>
            )}
          </div>
          {!collapsed && (
            <span
              title="当前内存中活跃的账号实例数"
              className="text-[10.5px] font-medium tabular-nums px-1.5 py-0.5 rounded-full bg-[var(--bg-pill)] text-[var(--text-secondary)]"
            >
              {activeCount}/{accounts.length} 在线
            </span>
          )}
        </div>

        {/* Account List */}
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
          {accounts.map((acct, index) => {
            const rt = runtime[acct.id];
            const palette = ACCENT_PALETTES[acct.color];
            const isPrimary = split.enabled
              ? split.primaryId === acct.id
              : activeAccountId === acct.id;
            const isSecondary = split.enabled && split.secondaryId === acct.id;
            const isSelected = isPrimary || isSecondary;
            const isFocused = split.enabled
              ? (split.focusedPane === 'primary' && isPrimary) ||
                (split.focusedPane === 'secondary' && isSecondary)
              : isPrimary;

            const statusColor =
              rt?.status === 'active'
                ? '#22C55E'
                : rt?.status === 'loading'
                  ? '#F59E0B'
                  : rt?.status === 'error'
                    ? '#EF4444'
                    : '#94A3B8';

            return (
              <div
                key={acct.id}
                draggable
                onDragStart={() => setDragId(acct.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverId !== acct.id) setDragOverId(acct.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === acct.id) setDragOverId(null);
                }}
                onDrop={() => handleDrop(acct.id)}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                onClick={() => onSelectAccount(acct.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  window.museDesk.showAccountContextMenu(acct.id);
                }}
                title={
                  collapsed
                    ? `${acct.name} (${index < 9 ? `Ctrl+${index + 1}` : ''})`
                    : `${acct.name} · 右键更多操作`
                }
                className={`group relative flex items-center rounded-xl cursor-pointer transition-all duration-150 ${
                  collapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2.5 py-2'
                } ${
                  isSelected
                    ? 'bg-[var(--bg-surface)] shadow-[var(--card-shadow)] ring-1 ring-[var(--border-hairline)]'
                    : 'hover:bg-[var(--bg-surface-hover)]'
                } ${
                  dragOverId === acct.id ? 'ring-2 ring-[#5B5CE6]/50' : ''
                }`}
              >
                {/* Left subtle accent indicator */}
                {isSelected && !collapsed && (
                  <span
                    className="absolute left-0.5 top-2.5 bottom-2.5 w-[3px] rounded-full transition-opacity"
                    style={{
                      backgroundColor: palette.hex,
                      opacity: isFocused ? 1 : 0.45,
                    }}
                  />
                )}

                {/* Squircle Avatar */}
                <div className="relative shrink-0">
                  <div
                    className="w-8 h-8 rounded-[10px] flex items-center justify-center text-white text-[12.5px] font-semibold shadow-sm transition-transform duration-150 group-hover:scale-[1.03]"
                    style={{ background: palette.gradient }}
                  >
                    {acct.avatarText || acct.name.slice(0, 1) || 'M'}
                  </div>
                  {/* Status dot */}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--bg-shell)] ${
                      rt?.status === 'loading' ? 'animate-pulse' : ''
                    }`}
                    style={{ backgroundColor: statusColor }}
                  />
                  {/* Unread badge */}
                  {rt?.hasUnread && (
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-[var(--bg-shell)]" />
                  )}
                </div>

                {!collapsed && (
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                        {acct.name}
                      </span>
                      {acct.pinned && (
                        <Pin className="w-2.5 h-2.5 text-[var(--text-muted)] shrink-0" />
                      )}
                      {acct.muted && (
                        <VolumeX className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                      )}
                      {rt?.authExpired && (
                        <span
                          title="检测到可能已退出登录，请检查"
                          className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[9.5px] font-medium bg-amber-500/15 text-amber-600 shrink-0"
                        >
                          <AlertTriangle className="w-2.5 h-2.5" />
                          需重登
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] truncate">
                      {isPrimary && split.enabled && (
                        <span className="text-[10px] font-medium text-[#5B5CE6]">左屏</span>
                      )}
                      {isSecondary && split.enabled && (
                        <span className="text-[10px] font-medium text-emerald-600">右屏</span>
                      )}
                      {acct.cooldownUntil && acct.cooldownUntil > now ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-600 tabular-nums shrink-0">
                          <Clock className="w-2.5 h-2.5" />
                          {formatRemaining(acct.cooldownUntil - now)}
                        </span>
                      ) : rt?.memoryMB ? (
                        <span className="text-[10px] tabular-nums text-[var(--text-muted)] shrink-0">
                          {rt.memoryMB}MB
                        </span>
                      ) : null}
                      <span className="truncate">
                        {acct.note || extractHost(rt?.currentUrl || acct.url)}
                      </span>
                    </div>
                  </div>
                )}

                {!collapsed && (
                  <div className="shrink-0 flex items-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.museDesk.showAccountContextMenu(acct.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-pill)] transition-all"
                      title="更多操作"
                    >
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="pt-2.5 mt-2 border-t border-[var(--border-hairline)] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onAddAccount}
          title="添加 Muse 账号 (Ctrl+N)"
          className={`h-8 rounded-xl flex items-center justify-center gap-1.5 text-[12px] font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all ${
            collapsed ? 'w-full px-0' : 'px-3'
          }`}
        >
          <Plus className="w-3.5 h-3.5 text-[#5B5CE6]" />
          {!collapsed && <span>添加账号</span>}
        </button>

        <div
          className={`flex items-center gap-1 ${
            collapsed ? 'flex-col' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={onCycleTheme}
            title={`切换外观（当前：${themeLabel}）`}
            className={`h-8 rounded-xl flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors ${
              collapsed ? 'w-full justify-center' : 'flex-1 px-2.5'
            }`}
          >
            <ThemeIcon className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span className="truncate">{themeLabel}</span>}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title={
              hasUpdateAvailable
                ? '发现新版本，点击前往设置更新 (Ctrl+,)'
                : '应用设置 (Ctrl+,)'
            }
            className={`relative h-8 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors ${
              collapsed ? 'w-full' : 'w-8 shrink-0'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            {hasUpdateAvailable && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-[var(--bg-shell)]" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
