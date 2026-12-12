import React, { useEffect, useMemo, useState } from 'react';
import {
  Blocks,
  CalendarClock,
  Columns2,
  ExternalLink,
  Lock,
  Minimize2,
  MoonStar,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Settings,
  SunMoon,
} from 'lucide-react';
import { EDITORIAL_SWATCHES } from '../theme/tokens';
import { useI18n } from '../i18n';
import type { Account, SplitState } from '../types';

interface CommandItem {
  id: string;
  label: string;
  sublabel?: string;
  badge?: string;
  colorHex?: string;
  icon?: React.ReactNode;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  accounts: Account[];
  split: SplitState;
  hasFocusedAccount: boolean;
  hasPin: boolean;
  isAlwaysOnTop: boolean;
  platform: 'win32' | 'darwin' | 'linux';
  onClose: () => void;
  onSelectAccount: (id: string) => void;
  onOpenInSplit: (id: string) => void;
  onAddAccount: () => void;
  onCreateTab: () => void;
  onToggleAlwaysOnTop: () => void;
  onToggleMiniMode: () => void;
  onOpenTasks: () => void;
  onOpenExtensions: () => void;
  onPopOutFocused: () => void;
  onLockApp: () => void;
  onHibernateInactive: () => void;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
  onCheckUpdates: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  accounts,
  split,
  hasFocusedAccount,
  hasPin,
  isAlwaysOnTop,
  platform,
  onClose,
  onSelectAccount,
  onOpenInSplit,
  onAddAccount,
  onCreateTab,
  onToggleAlwaysOnTop,
  onToggleMiniMode,
  onOpenTasks,
  onOpenExtensions,
  onPopOutFocused,
  onLockApp,
  onHibernateInactive,
  onCycleTheme,
  onOpenSettings,
  onCheckUpdates,
}) => {
  const { lang, tr } = useI18n();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const modKey = platform === 'darwin' ? '⌘' : 'Ctrl+';

  const items = useMemo<CommandItem[]>(() => {
    const accountItems: CommandItem[] = accounts.map((acct, i) => ({
      id: `switch-${acct.id}`,
      label: tr(`切换到 ${acct.name}`, `Switch to ${acct.name}`),
      sublabel: acct.note || acct.url,
      badge: i < 9 ? `${modKey}${i + 1}` : undefined,
      colorHex: (EDITORIAL_SWATCHES[acct.color] ?? EDITORIAL_SWATCHES.sage).hex,
      run: () => onSelectAccount(acct.id),
    }));

    const splitItems: CommandItem[] =
      accounts.length > 1
        ? accounts.map((acct) => ({
            id: `split-${acct.id}`,
            label: tr(`在右侧分屏打开 ${acct.name}`, `Open ${acct.name} in Right Split`),
            sublabel: split.enabled
              ? tr('替换当前右侧分屏账号', 'Replace current right split pane')
              : tr('与当前账号并排对比', 'Compare side-by-side'),
            icon: <Columns2 className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
            run: () => onOpenInSplit(acct.id),
          }))
        : [];

    const actions: CommandItem[] = [
      ...(hasFocusedAccount
        ? [
            {
              id: 'action-new-tab',
              label: tr('为当前账号新建子标签页', 'New Sub-Tab in Current Account'),
              badge: `${modKey}T`,
              icon: <Plus className="w-3.5 h-3.5 text-[var(--wf-accent)]" />,
              run: onCreateTab,
            },
            {
              id: 'action-popout',
              label: tr('在独立窗口中弹出当前账号（副屏）', 'Pop Out Current Account'),
              icon: <ExternalLink className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
              run: onPopOutFocused,
            },
          ]
        : []),
      {
        id: 'action-add',
        label: tr('添加新的 Muse 账号', 'Add New Account'),
        badge: `${modKey}N`,
        icon: <Plus className="w-3.5 h-3.5 text-[var(--wf-accent)]" />,
        run: onAddAccount,
      },
      {
        id: 'action-mini',
        label: tr('切换桌面迷你伴侣小窗', 'Toggle Mini Companion Window'),
        badge: `${modKey}M`,
        icon: <Minimize2 className="w-3.5 h-3.5 text-[var(--wf-accent)]" />,
        run: onToggleMiniMode,
      },
      {
        id: 'action-tasks',
        label: tr('查看多号预定任务看板', 'Open Scheduled Tasks Digest'),
        icon: <CalendarClock className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
        run: onOpenTasks,
      },
      {
        id: 'action-extensions',
        label: tr('打开技能 & MCP 共享中心', 'Open Shared Skills & MCP Hub'),
        icon: <Blocks className="w-3.5 h-3.5 text-[var(--wf-accent)]" />,
        run: onOpenExtensions,
      },
      {
        id: 'action-top',
        label: isAlwaysOnTop
          ? tr('取消窗口置顶', 'Unpin Always on Top')
          : tr('将 MuseDesk 窗口置顶', 'Keep Window Always on Top'),
        icon: <Pin className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
        run: onToggleAlwaysOnTop,
      },
      ...(hasPin
        ? [
            {
              id: 'action-lock',
              label: tr('立即锁定应用', 'Lock App'),
              badge: `${modKey}L`,
              icon: <Lock className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
              run: onLockApp,
            },
          ]
        : []),
      {
        id: 'action-hibernate',
        label: tr('休眠所有后台账号（释放内存）', 'Hibernate Inactive Accounts (Save RAM)'),
        icon: <MoonStar className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
        run: onHibernateInactive,
      },
      {
        id: 'action-theme',
        label: tr(
          '切换浅色纸感 / 深色浓缩 / 跟随系统主题',
          'Cycle Light / Dark / System Theme'
        ),
        icon: <SunMoon className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
        run: onCycleTheme,
      },
      {
        id: 'action-settings',
        label: tr('打开 MuseDesk 设置', 'Open Preferences'),
        badge: `${modKey},`,
        icon: <Settings className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
        run: onOpenSettings,
      },
      {
        id: 'action-check-updates',
        label: tr('检查软件更新', 'Check for Updates'),
        sublabel: tr(
          '从 GitHub Releases 检查 MuseDesk 新版本',
          'Check GitHub Releases for a newer version'
        ),
        icon: <RefreshCw className="w-3.5 h-3.5 text-[var(--wf-secondary)]" />,
        run: onCheckUpdates,
      },
    ];

    const all = [...accountItems, ...actions, ...splitItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.sublabel?.toLowerCase().includes(q) ?? false)
    );
  }, [
    accounts,
    lang,
    split.enabled,
    query,
    onSelectAccount,
    onOpenInSplit,
    onAddAccount,
    hasFocusedAccount,
    hasPin,
    isAlwaysOnTop,
    modKey,
    onCreateTab,
    onToggleAlwaysOnTop,
    onToggleMiniMode,
    onOpenTasks,
    onOpenExtensions,
    onPopOutFocused,
    onLockApp,
    onHibernateInactive,
    onCycleTheme,
    onOpenSettings,
    onCheckUpdates,
  ]);

  if (!open) return null;

  const clampedIdx = Math.min(selectedIndex, Math.max(0, items.length - 1));

  const executeItem = (item?: CommandItem) => {
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-black/25 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[490px] rounded-[20px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        <div className="px-4 h-12 border-b border-[var(--wf-hairline)] flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[var(--wf-tertiary)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((prev) =>
                  items.length ? (prev - 1 + items.length) % items.length : 0
                );
              } else if (e.key === 'Enter') {
                e.preventDefault();
                executeItem(items[clampedIdx]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
            placeholder={tr('快速切号、分屏或执行操作…', 'Switch account, split view, or run action…')}
            className="flex-1 bg-transparent text-[13px] text-[var(--wf-ink)] placeholder:text-[var(--wf-tertiary)] outline-none select-text"
          />
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--wf-chip)] text-[var(--wf-secondary)]">
            ESC
          </span>
        </div>

        <div className="max-h-[330px] overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-[var(--wf-tertiary)]">
              {tr('没有匹配的命令或账号', 'No matching commands or accounts')}
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => executeItem(item)}
                className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${
                  idx === clampedIdx
                    ? 'bg-[var(--wf-accent-soft)] text-[var(--wf-ink)]'
                    : 'text-[var(--wf-secondary)] hover:bg-[var(--wf-well)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.colorHex ? (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.colorHex }}
                    />
                  ) : (
                    <span className="w-4 h-4 flex items-center justify-center shrink-0">
                      {item.icon}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[var(--wf-ink)] truncate">
                      {item.label}
                    </div>
                    {item.sublabel && (
                      <div className="text-[11px] text-[var(--wf-tertiary)] truncate">
                        {item.sublabel}
                      </div>
                    )}
                  </div>
                </div>

                {item.badge && (
                  <span className="shrink-0 text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--wf-chip)] text-[var(--wf-secondary)]">
                    {item.badge}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
