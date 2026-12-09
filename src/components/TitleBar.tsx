import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Columns2,
  Download,
  Lock,
  Minus,
  PanelLeft,
  Pin,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Square,
  Copy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ACCENT_PALETTES } from '../constants';
import type { Account, AccountRuntimeState, SplitState } from '../types';

interface TitleBarProps {
  accounts: Account[];
  focusedAccount: Account | null;
  focusedRuntime: AccountRuntimeState | null;
  sidebarCollapsed: boolean;
  split: SplitState;
  isMaximized: boolean;
  isAlwaysOnTop: boolean;
  hasPin: boolean;
  updateDownloadedVersion?: string;
  hasDownloads: boolean;
  downloadsOpen: boolean;
  findOpen: boolean;
  onToggleSidebar: () => void;
  onToggleFind: () => void;
  onToggleDownloads: () => void;
  onOpenCommandPalette: () => void;
  onToggleSplit: (secondaryId?: string) => void;
  onCreateTab: () => void;
  onOpenPromptLibrary: () => void;
  onToggleAlwaysOnTop: () => void;
  onLockApp: () => void;
  onInstallUpdate: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  accounts,
  focusedAccount,
  focusedRuntime,
  sidebarCollapsed,
  split,
  isMaximized,
  isAlwaysOnTop,
  hasPin,
  updateDownloadedVersion,
  hasDownloads,
  downloadsOpen,
  findOpen,
  onToggleSidebar,
  onToggleFind,
  onToggleDownloads,
  onOpenCommandPalette,
  onToggleSplit,
  onCreateTab,
  onOpenPromptLibrary,
  onToggleAlwaysOnTop,
  onLockApp,
  onInstallUpdate,
}) => {
  const [urlInput, setUrlInput] = useState(focusedRuntime?.currentUrl || focusedAccount?.url || '');
  const [isEditingUrl, setIsEditingUrl] = useState(false);

  useEffect(() => {
    if (!isEditingUrl) {
      setUrlInput(focusedRuntime?.currentUrl || focusedAccount?.url || '');
    }
  }, [focusedRuntime?.currentUrl, focusedAccount?.url, isEditingUrl]);

  const palette = focusedAccount ? ACCENT_PALETTES[focusedAccount.color] : null;
  const zoomPct = Math.round((focusedAccount?.zoomFactor ?? 1) * 100);
  const isLoading = focusedRuntime?.status === 'loading';

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusedAccount || !urlInput.trim()) return;
    window.museDesk.navigate(urlInput.trim(), focusedAccount.id);
    setIsEditingUrl(false);
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const handleSplitClick = () => {
    if (split.enabled) {
      void onToggleSplit();
      return;
    }
    const other = accounts.find((a) => a.id !== focusedAccount?.id);
    if (other) {
      void onToggleSplit(other.id);
    }
  };

  return (
    <header className="app-drag h-11 shrink-0 px-3 flex items-center justify-between gap-2">
      {/* Left navigation controls */}
      <div className="app-no-drag flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'}
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="w-px h-3.5 bg-[var(--border-hairline)] mx-0.5" />

        <button
          type="button"
          disabled={!focusedRuntime?.canGoBack}
          onClick={() => window.museDesk.goBack(focusedAccount?.id)}
          title="后退"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={!focusedRuntime?.canGoForward}
          onClick={() => window.museDesk.goForward(focusedAccount?.id)}
          title="前进"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={!focusedAccount}
          onClick={() => window.museDesk.reload(focusedAccount?.id, false)}
          title="刷新当前账号 (Ctrl+R)"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Center Address & Account Context Pill */}
      <div className="flex-1 max-w-[540px] flex items-center justify-center px-2">
        <form
          onSubmit={handleUrlSubmit}
          className="app-no-drag relative w-full h-[30px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex items-center gap-2 px-2.5 overflow-hidden focus-within:border-[var(--border-strong)] transition-all"
        >
          {focusedAccount && palette ? (
            <span
              className="shrink-0 inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-[11px] font-medium"
              style={{ backgroundColor: palette.softBg, color: palette.hex }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: palette.hex }}
              />
              <span className="max-w-[84px] truncate">{focusedAccount.name}</span>
            </span>
          ) : (
            <Lock className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
          )}

          <input
            type="text"
            value={urlInput}
            onFocus={(e) => {
              setIsEditingUrl(true);
              e.currentTarget.select();
            }}
            onBlur={() => setIsEditingUrl(false)}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="输入 Muse 网址或搜索…"
            disabled={!focusedAccount}
            className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none select-text"
          />

          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="快速命令面板 (Ctrl+K)"
            className="shrink-0 hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium text-[var(--text-muted)] bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-secondary)] transition-colors"
          >
            Ctrl K
          </button>

          {isLoading && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden bg-transparent">
              <div
                className="h-full w-1/3 rounded-full loading-shimmer"
                style={{ backgroundColor: palette?.hex ?? '#5B5CE6' }}
              />
            </div>
          )}
        </form>
      </div>

      {/* Right utilities + window controls */}
      <div className="app-no-drag flex items-center gap-1">
        {zoomPct !== 100 && focusedAccount && (
          <button
            type="button"
            onClick={() => window.museDesk.setZoom('reset', focusedAccount.id)}
            title="点击重置缩放 (Ctrl+0)"
            className="h-7 px-2 rounded-lg text-[11px] font-medium tabular-nums text-[var(--text-secondary)] bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] transition-colors"
          >
            {zoomPct}%
          </button>
        )}

        {focusedAccount && (
          <button
            type="button"
            onClick={() => window.museDesk.toggleMute(focusedAccount.id)}
            title={focusedAccount.muted ? '取消静音' : '静音此账号'}
            className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${
              focusedAccount.muted
                ? 'text-rose-500 bg-rose-500/10'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            {focusedAccount.muted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        <button
          type="button"
          disabled={!focusedAccount}
          onClick={onToggleFind}
          title="页内查找 (Ctrl+F)"
          className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors disabled:opacity-30 ${
            findOpen
              ? 'text-[#5B5CE6] bg-[#5B5CE6]/12'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={accounts.length < 2}
          onClick={handleSplitClick}
          title={split.enabled ? '关闭分屏 (Ctrl+\\)' : '双账号并排分屏 (Ctrl+\\)'}
          className={`h-7 px-2 rounded-lg flex items-center gap-1.5 text-[11.5px] font-medium transition-colors disabled:opacity-30 ${
            split.enabled
              ? 'text-[#5B5CE6] bg-[#5B5CE6]/12'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
          }`}
        >
          <Columns2 className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{split.enabled ? '分屏中' : '分屏'}</span>
        </button>

        <button
          type="button"
          disabled={!focusedAccount}
          onClick={onCreateTab}
          title="当前账号新建子标签页 (Ctrl+T)"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] disabled:opacity-30 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenPromptLibrary}
          title="常用提示词库 (Ctrl+P)"
          className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[#5B5CE6] hover:bg-[var(--bg-surface-hover)] transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleAlwaysOnTop}
          title={isAlwaysOnTop ? '取消窗口置顶' : '窗口置顶'}
          className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${
            isAlwaysOnTop
              ? 'text-[#5B5CE6] bg-[#5B5CE6]/12'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>

        {hasPin && (
          <button
            type="button"
            onClick={onLockApp}
            title="立即锁定 MuseDesk (Ctrl+L)"
            className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        )}

        {updateDownloadedVersion && (
          <button
            type="button"
            onClick={onInstallUpdate}
            title={`v${updateDownloadedVersion} 已就绪，点击立即重启安装`}
            className="h-7 px-2 rounded-lg inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
          >
            <ArrowUpCircle className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">重启升级</span>
          </button>
        )}

        {hasDownloads && (
          <button
            type="button"
            onClick={onToggleDownloads}
            title="下载列表"
            className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${
              downloadsOpen
                ? 'text-[#5B5CE6] bg-[#5B5CE6]/12'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        )}

        <div className="w-px h-3.5 bg-[var(--border-hairline)] mx-1" />

        {/* Native-feeling custom Windows controls */}
        <button
          type="button"
          onClick={() => window.museDesk.windowMinimize()}
          title="最小化"
          className="h-7 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => window.museDesk.windowToggleMaximize()}
          title={isMaximized ? '还原' : '最大化'}
          className="h-7 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
        >
          {isMaximized ? (
            <Copy className="w-3 h-3" />
          ) : (
            <Square className="w-3 h-3" />
          )}
        </button>

        <button
          type="button"
          onClick={() => window.museDesk.windowClose()}
          title="关闭"
          className="h-7 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-white hover:bg-rose-500 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
