import React, { useRef } from 'react';
import { AlertCircle, MoonStar, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { ACCENT_PALETTES } from '../constants';
import type { Account, AccountRuntimeState, SplitState } from '../types';

interface StagePlaceholderProps {
  accounts: Account[];
  activeAccount: Account | null;
  activeRuntime: AccountRuntimeState | null;
  split: SplitState;
  backdropImage: string | null;
  overlayActive: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
  onAddAccount: () => void;
  onRetry: (accountId: string) => void;
  onUpdateSplitRatio: (ratio: number) => void;
}

export const StagePlaceholder: React.FC<StagePlaceholderProps> = ({
  accounts,
  activeAccount,
  activeRuntime,
  split,
  backdropImage,
  overlayActive,
  stageRef,
  onAddAccount,
  onRetry,
  onUpdateSplitRatio,
}) => {
  const draggingRef = useRef(false);

  const handleDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    draggingRef.current = true;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const onMove = (moveEvt: PointerEvent) => {
      if (!draggingRef.current) return;
      const rect = stageEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawRatio = (moveEvt.clientX - rect.left) / rect.width;
      const clamped = Math.min(0.75, Math.max(0.25, rawRatio));
      onUpdateSplitRatio(clamped);
    };

    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const palette = activeAccount ? ACCENT_PALETTES[activeAccount.color] : null;
  const showFrostedBackdrop = overlayActive && Boolean(backdropImage);
  const showEmpty = !showFrostedBackdrop && (accounts.length === 0 || !activeAccount);
  const showError =
    !showFrostedBackdrop && !showEmpty && !split.enabled && activeRuntime?.status === 'error';
  const showLoadingOrSleep =
    !showFrostedBackdrop &&
    !showEmpty &&
    !split.enabled &&
    (activeRuntime?.status === 'loading' || activeRuntime?.status === 'sleeping');

  return (
    <div
      ref={stageRef}
      className="relative flex-1 min-w-0 min-h-0 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[var(--stage-shadow)] overflow-hidden flex items-center justify-center"
    >
      {showFrostedBackdrop && backdropImage && (
        <img
          src={backdropImage}
          alt=""
          className="absolute inset-0 w-full h-full object-cover blur-[10px] scale-[1.03] opacity-80 pointer-events-none select-none"
        />
      )}
      {showEmpty && (
        <div className="max-w-sm text-center px-6 py-8">
          <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#6B72F7] to-[#4E4BD8] flex items-center justify-center shadow-md">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-[16px] font-semibold text-[var(--text-primary)] mb-1.5">
            欢迎使用 MuseDesk
          </h2>
          <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)] mb-5">
            每个账号拥有完全独立的 Cookie 与本地存储空间，支持同时在线、快捷键秒切与双屏并排对比。
          </p>
          <button
            type="button"
            onClick={onAddAccount}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-[13px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            添加第一个 Muse 账号
          </button>
        </div>
      )}

      {showError && activeAccount && (
        <div className="max-w-md text-center px-6 py-8">
          <div className="w-11 h-11 mx-auto mb-3.5 rounded-2xl bg-rose-500/10 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-rose-500" />
          </div>
          <h3 className="text-[15px] font-semibold text-[var(--text-primary)] mb-1">
            「{activeAccount.name}」页面加载失败
          </h3>
          <p className="text-[12px] text-[var(--text-muted)] mb-4 break-all">
            {activeRuntime?.errorMessage || '请检查网络连接或账号代理设置'}
          </p>
          <button
            type="button"
            onClick={() => onRetry(activeAccount.id)}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl text-[12.5px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            重新加载
          </button>
        </div>
      )}

      {showLoadingOrSleep && activeAccount && (
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-white text-[15px] font-semibold shadow-sm animate-pulse"
            style={{ background: palette?.gradient ?? '#5B5CE6' }}
          >
            {activeRuntime?.status === 'sleeping' ? (
              <MoonStar className="w-5 h-5" />
            ) : (
              activeAccount.avatarText || activeAccount.name.slice(0, 1)
            )}
          </div>
          <div>
            <p className="text-[13.5px] font-medium text-[var(--text-primary)]">
              {activeRuntime?.status === 'sleeping'
                ? `「${activeAccount.name}」已休眠，正在唤醒…`
                : `正在载入「${activeAccount.name}」…`}
            </p>
            <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5">
              独立隔离环境：{activeAccount.url}
            </p>
          </div>
        </div>
      )}

      {/* Draggable Split-Screen Divider Handle sitting inside the 8px gap between panes */}
      {split.enabled && split.primaryId && split.secondaryId && (
        <div
          onPointerDown={handleDividerPointerDown}
          title="拖拽调整分屏比例"
          style={{ left: `calc(${split.ratio * 100}% - 4px)` }}
          className="absolute top-0 bottom-0 w-2 cursor-col-resize flex items-center justify-center bg-[var(--bg-shell)] hover:bg-[#5B5CE6]/15 transition-colors z-10"
        >
          <div className="w-[3px] h-9 rounded-full bg-[var(--border-strong)]" />
        </div>
      )}
    </div>
  );
};
