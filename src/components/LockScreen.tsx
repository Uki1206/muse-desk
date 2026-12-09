import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';

interface LockScreenProps {
  open: boolean;
  onUnlock: (pin: string) => Promise<boolean>;
}

export const LockScreen: React.FC<LockScreenProps> = ({ open, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || checking) return;
    setChecking(true);
    try {
      const ok = await onUnlock(pin);
      if (ok) {
        setPin('');
        setError(false);
      } else {
        setError(true);
        setPin('');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[var(--bg-shell)]/90 backdrop-blur-xl">
      <div className="w-full max-w-[360px] rounded-2xl bg-[var(--bg-modal)] border border-[var(--border-hairline)] shadow-2xl p-6 text-center">
        <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-gradient-to-br from-[#6B72F7] to-[#4E4BD8] flex items-center justify-center shadow-md">
          <Lock className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
          MuseDesk 已锁定
        </h2>
        <p className="text-[12px] text-[var(--text-muted)] mt-1 mb-5">
          输入隐私锁 PIN 码以恢复你的 Muse 多账号工作台
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <input
            type="password"
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              if (error) setError(false);
            }}
            placeholder="输入 PIN 密码…"
            className={`w-full h-10 px-3.5 rounded-xl bg-[var(--bg-pill)] border text-center text-[14px] tracking-widest text-[var(--text-primary)] outline-none select-text transition-colors ${
              error ? 'border-rose-500' : 'border-transparent focus:border-[#5B5CE6]'
            }`}
          />

          {error && (
            <p className="text-[11.5px] text-rose-500">PIN 码不正确，请重试</p>
          )}

          <button
            type="submit"
            disabled={!pin.trim() || checking}
            className="w-full h-9 rounded-xl text-[13px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            {checking ? '验证中…' : '解锁进入'}
          </button>
        </form>
      </div>
    </div>
  );
};
