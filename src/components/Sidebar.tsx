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
import { EDITORIAL_SWATCHES } from '../theme/tokens';
import type {
  Account,
  AccountRuntimeState,
  SplitState,
  ThemeMode,
} from '../types';
import { DefaultMuseAvatar } from './DefaultMuseAvatar';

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
    theme === 'light' ? '浅色纸感' : theme === 'dark' ? '深色浓缩' : '跟随系统';

  return (
    <aside
      className={`shrink-0 flex flex-col justify-between pb-3 transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[72px] px-2' : 'w-[240px] px-3'
      }`}
    >
      {/* Editorial Brand Header */}
      <div className="flex flex-col min-h-0 flex-1">
        <div
          className={`flex items-center mb-3 ${
            collapsed ? 'justify-center pt-1' : 'justify-between px-1.5 pt-1'
          }`}
        >
          {collapsed ? (
            <div
              className="w-8 h-8 rounded-[10px] bg-[var(--wf-accent)] text-[var(--wf-page)] font-editorial text-[16px] flex items-center justify-center shadow-xs"
              title="MuseDesk"
            >
              M
            </div>
          ) : (
            <>
              <div className="flex items-baseline gap-1 min-w-0">
                <span className="font-editorial text-[19px] tracking-[-0.02em] text-[var(--wf-ink)]">
                  Muse<em className="italic text-[var(--wf-accent)]">Desk</em>
                </span>
              </div>
              <span
                title="当前内存中活跃的账号数"
                className="text-[10.5px] font-medium tabular-nums px-2 py-0.5 rounded-full bg-[var(--wf-chip)] text-[var(--wf-secondary)]"
              >
                {activeCount}/{accounts.length} 在线
              </span>
            </>
          )}
        </div>

        {/* Account List with hairline editorial separators */}
        <div className="flex-1 overflow-y-auto pr-0.5 divide-y divide-[var(--wf-hairline)]">
          {accounts.map((acct, index) => {
            const rt = runtime[acct.id];
            const swatch = EDITORIAL_SWATCHES[acct.color] ?? EDITORIAL_SWATCHES.sage;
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
                ? '#2F855A'
                : rt?.status === 'loading'
                  ? '#C8641E'
                  : rt?.status === 'error'
                    ? '#E5484D'
                    : '#9A9488';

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
                    ? `${acct.name}${index < 9 ? ` (Ctrl+${index + 1})` : ''}`
                    : `${acct.name} · 右键更多操作`
                }
                className={`group relative flex items-center cursor-pointer transition-all duration-150 ${
                  collapsed ? 'justify-center py-2 px-1' : 'gap-2.5 px-2.5 py-2.5'
                } ${
                  isSelected
                    ? 'rounded-[14px] bg-[var(--wf-page)] shadow-[var(--wf-shadow-card)] border border-[var(--wf-hairline)] my-0.5'
                    : 'rounded-[12px] hover:bg-[var(--wf-well)]/60'
                } ${
                  dragOverId === acct.id ? 'ring-2 ring-[var(--wf-accent)]/50' : ''
                }`}
              >
                {/* Warm Folio V-notch bookmark ribbon on active card */}
                {isSelected && !collapsed && (
                  <svg
                    viewBox="0 0 12 18"
                    className="absolute -top-[1px] right-3 w-2.5 h-3.5 pointer-events-none"
                    style={{ opacity: isFocused ? 1 : 0.45 }}
                    aria-hidden="true"
                  >
                    <path
                      d="M0 0H12V17L6 12.5L0 17V0Z"
                      fill={swatch.hex}
                    />
                  </svg>
                )}

                {/* Muse Avatar (synced character image or DefaultMuseAvatar) */}
                <div className="relative shrink-0">
                  {acct.avatarUrl ? (
                    <img
                      src={acct.avatarUrl}
                      alt={acct.name}
                      className="w-[38px] h-[38px] rounded-[10px] object-cover border border-[var(--wf-hairline)] bg-[var(--wf-well)] transition-transform duration-150 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <DefaultMuseAvatar
                      color={acct.color}
                      size={38}
                      className="transition-transform duration-150 group-hover:scale-[1.03]"
                    />
                  )}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[var(--wf-canvas)] ${
                      rt?.status === 'loading' ? 'animate-pulse' : ''
                    }`}
                    style={{ backgroundColor: statusColor }}
                  />
                  {rt?.hasUnread && (
                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--wf-flag)] ring-2 ring-[var(--wf-canvas)]" />
                  )}
                </div>

                {!collapsed && (
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-1">
                      <span className="font-editorial text-[14.5px] leading-snug text-[var(--wf-ink)] truncate">
                        {acct.name}
                      </span>
                      {acct.pinned && (
                        <Pin className="w-2.5 h-2.5 text-[var(--wf-tertiary)] shrink-0" />
                      )}
                      {acct.muted && (
                        <VolumeX className="w-2.5 h-2.5 text-[var(--wf-flag)] shrink-0" />
                      )}
                      {rt?.authExpired && (
                        <span
                          title="检测到可能已退出登录，请检查"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[9.5px] font-medium bg-[var(--wf-flag)]/12 text-[var(--wf-flag)] shrink-0"
                        >
                          <AlertTriangle className="w-2.5 h-2.5" />
                          需重登
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--wf-secondary)] truncate mt-0.5">
                      {isPrimary && split.enabled && (
                        <span className="text-[10px] font-semibold text-[var(--wf-accent)]">
                          左屏
                        </span>
                      )}
                      {isSecondary && split.enabled && (
                        <span className="text-[10px] font-semibold text-[#C8641E]">
                          右屏
                        </span>
                      )}
                      {acct.cooldownUntil && acct.cooldownUntil > now ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#C8641E] tabular-nums shrink-0">
                          <Clock className="w-2.5 h-2.5" />
                          {formatRemaining(acct.cooldownUntil - now)}
                        </span>
                      ) : rt?.memoryMB ? (
                        <span className="text-[10px] tabular-nums text-[var(--wf-tertiary)] shrink-0">
                          {rt.memoryMB} MB
                        </span>
                      ) : null}
                      <span className="truncate text-[var(--wf-tertiary)]">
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
                      className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-tertiary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] transition-all"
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

      {/* Bottom Editorial Controls */}
      <div className="pt-3 mt-2 border-t border-[var(--wf-hairline)] flex flex-col gap-2">
        <button
          type="button"
          onClick={onAddAccount}
          title="添加 Muse 账号 (Ctrl+N)"
          className={`wf-press h-9 rounded-full flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] shadow-xs ${
            collapsed ? 'w-full px-0' : 'px-4'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          {!collapsed && <span>添加 Muse</span>}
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
            className={`wf-press h-8 rounded-full flex items-center gap-1.5 text-[11.5px] text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] ${
              collapsed ? 'w-full justify-center' : 'flex-1 px-3'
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
            className={`wf-press relative h-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] ${
              collapsed ? 'w-full' : 'w-8 shrink-0'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            {hasUpdateAvailable && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--wf-accent)] ring-2 ring-[var(--wf-canvas)]" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
