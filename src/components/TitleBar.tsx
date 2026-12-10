import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Columns2,
  Copy,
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
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { EDITORIAL_SWATCHES } from '../theme/tokens';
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

  const swatch = focusedAccount
    ? EDITORIAL_SWATCHES[focusedAccount.color] ?? EDITORIAL_SWATCHES.sage
    : null;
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
      {/* Left navigation controls (Warm Folio circular wells) */}
      <div className="app-no-drag flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'}
          className="wf-press h-7 w-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="w-px h-3.5 bg-[var(--wf-hairline)] mx-0.5" />

        <button
          type="button"
          disabled={!focusedRuntime?.canGoBack}
          onClick={() => window.museDesk.goBack(focusedAccount?.id)}
          title="后退"
          className="wf-press h-7 w-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] disabled:opacity-30 disabled:pointer-events-none"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={!focusedRuntime?.canGoForward}
          onClick={() => window.museDesk.goForward(focusedAccount?.id)}
          title="前进"
          className="wf-press h-7 w-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] disabled:opacity-30 disabled:pointer-events-none"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={!focusedAccount}
          onClick={() => window.museDesk.reload(focusedAccount?.id, false)}
          title="刷新当前账号 (Ctrl+R)"
          className="wf-press h-7 w-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] disabled:opacity-30 disabled:pointer-events-none"
        >
          <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Center Address & Active Muse Capsule */}
      <div className="flex-1 max-w-[540px] flex items-center justify-center px-2">
        <form
          onSubmit={handleUrlSubmit}
          className="app-no-drag relative w-full h-[30px] rounded-full bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[0_1px_3px_rgba(35,37,29,0.04)] flex items-center gap-2 px-2.5 overflow-hidden focus-within:border-[var(--wf-accent)] transition-all"
        >
          {focusedAccount && swatch ? (
            <span
              className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
              style={{ backgroundColor: swatch.softBg, color: swatch.hex }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: swatch.hex }}
              />
              <span className="max-w-[96px] truncate">{focusedAccount.name}</span>
            </span>
          ) : (
            <Lock className="w-3 h-3 text-[var(--wf-tertiary)] shrink-0" />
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
            className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--wf-ink)] placeholder:text-[var(--wf-tertiary)] outline-none select-text"
          />

          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="快速命令面板 (Ctrl+K)"
            className="shrink-0 hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium text-[var(--wf-secondary)] bg-[var(--wf-chip)] hover:bg-[var(--wf-well-hover)] transition-colors"
          >
            Ctrl K
          </button>

          {isLoading && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden bg-transparent">
              <div
                className="h-full w-1/3 rounded-full loading-shimmer"
                style={{ backgroundColor: swatch?.hex ?? 'var(--wf-accent)' }}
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
            className="wf-press h-7 px-2.5 rounded-full text-[11px] font-medium tabular-nums text-[var(--wf-secondary)] bg-[var(--wf-chip)] hover:bg-[var(--wf-well-hover)]"
          >
            {zoomPct}%
          </button>
        )}

        {focusedAccount && (
          <button
            type="button"
            onClick={() => window.museDesk.toggleMute(focusedAccount.id)}
            title={focusedAccount.muted ? '取消静音' : '静音此账号'}
            className={`wf-press h-7 w-7 rounded-full flex items-center justify-center ${
              focusedAccount.muted
                ? 'text-[var(--wf-flag)] bg-[var(--wf-flag)]/12'
                : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]'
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
          className={`wf-press h-7 w-7 rounded-full flex items-center justify-center disabled:opacity-30 ${
            findOpen
              ? 'text-[var(--wf-accent)] bg-[var(--wf-accent-soft)]'
              : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={!focusedAccount}
          onClick={onCreateTab}
          title="当前账号新建子标签页 (Ctrl+T)"
          className="wf-press h-7 w-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] disabled:opacity-30"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenPromptLibrary}
          title="常用提示词库 (Ctrl+P)"
          className="wf-press h-7 w-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-accent)] hover:bg-[var(--wf-well)]"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleAlwaysOnTop}
          title={isAlwaysOnTop ? '取消窗口置顶' : '窗口置顶'}
          className={`wf-press h-7 w-7 rounded-full flex items-center justify-center ${
            isAlwaysOnTop
              ? 'text-[var(--wf-accent)] bg-[var(--wf-accent-soft)]'
              : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]'
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>

        {hasPin && (
          <button
            type="button"
            onClick={onLockApp}
            title="立即锁定 MuseDesk (Ctrl+L)"
            className="wf-press h-7 w-7 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          disabled={accounts.length < 2}
          onClick={handleSplitClick}
          title={split.enabled ? '关闭分屏 (Ctrl+\\)' : '双账号并排分屏 (Ctrl+\\)'}
          className={`wf-press h-7 px-2.5 rounded-full flex items-center gap-1.5 text-[11.5px] font-medium disabled:opacity-30 ${
            split.enabled
              ? 'text-[var(--wf-accent)] bg-[var(--wf-accent-soft)]'
              : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]'
          }`}
        >
          <Columns2 className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{split.enabled ? '分屏中' : '分屏'}</span>
        </button>

        {updateDownloadedVersion && (
          <button
            type="button"
            onClick={onInstallUpdate}
            title={`v${updateDownloadedVersion} 已就绪，点击立即重启安装`}
            className="wf-press h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)]"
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
            className={`wf-press h-7 w-7 rounded-full flex items-center justify-center ${
              downloadsOpen
                ? 'text-[var(--wf-accent)] bg-[var(--wf-accent-soft)]'
                : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        )}

        <div className="w-px h-3.5 bg-[var(--wf-hairline)] mx-1" />

        <button
          type="button"
          onClick={() => window.museDesk.windowMinimize()}
          title="最小化"
          className="h-7 w-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => window.museDesk.windowToggleMaximize()}
          title={isMaximized ? '还原' : '最大化'}
          className="h-7 w-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)] transition-colors"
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
          className="h-7 w-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-white hover:bg-[var(--wf-flag)] transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
