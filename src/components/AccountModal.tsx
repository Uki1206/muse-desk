import React, { useEffect, useState } from 'react';
import { Activity, Check, Pin, ShieldCheck, X } from 'lucide-react';
import { ACCENT_LIST, URL_PRESETS } from '../constants';
import type { AccentColorKey, Account, AccountDraft, ProxyTestResult } from '../types';

interface AccountModalProps {
  open: boolean;
  editingAccount: Account | null;
  defaultUrl: string;
  onClose: () => void;
  onSave: (draft: AccountDraft, editingId?: string) => Promise<void>;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  editingAccount,
  defaultUrl,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [url, setUrl] = useState(defaultUrl);
  const [avatarText, setAvatarText] = useState('M');
  const [color, setColor] = useState<AccentColorKey>('iris');
  const [note, setNote] = useState('');
  const [proxyUrl, setProxyUrl] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingProxy, setTestingProxy] = useState(false);
  const [proxyResult, setProxyResult] = useState<ProxyTestResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setProxyResult(null);
    if (editingAccount) {
      setName(editingAccount.name);
      setUrl(editingAccount.url);
      setAvatarText(editingAccount.avatarText);
      setColor(editingAccount.color);
      setNote(editingAccount.note);
      setProxyUrl(editingAccount.proxyUrl);
      setPinned(editingAccount.pinned);
    } else {
      setName('');
      setUrl(defaultUrl || 'https://muse.ai');
      setAvatarText('M');
      setColor('iris');
      setNote('');
      setProxyUrl('');
      setPinned(false);
    }
  }, [open, editingAccount, defaultUrl]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || '新 Muse 账号';
    const finalAvatar = (avatarText.trim() || finalName.slice(0, 1)).slice(0, 2);
    setSaving(true);
    try {
      await onSave(
        {
          name: finalName,
          url: url.trim() || 'https://muse.ai',
          avatarText: finalAvatar,
          color,
          note: note.trim(),
          proxyUrl: proxyUrl.trim(),
          pinned,
          zoomFactor: editingAccount?.zoomFactor ?? 1,
          muted: editingAccount?.muted ?? false,
          cooldownUntil: editingAccount?.cooldownUntil ?? null,
          cooldownLabel: editingAccount?.cooldownLabel ?? '',
        },
        editingAccount?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[460px] rounded-2xl bg-[var(--bg-modal)] border border-[var(--border-hairline)] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              {editingAccount ? `编辑「${editingAccount.name}」` : '添加独立 Muse 账号'}
            </h2>
            <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5">
              自动分配独立 Session 分区，Cookie 与登录态完全隔离
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Name + Avatar */}
          <div className="grid grid-cols-[1fr_92px] gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                账号名称
              </label>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  if (!editingAccount && v.trim()) {
                    setAvatarText(v.trim().slice(0, 1));
                  }
                }}
                placeholder="例如：主力号 / 设计师号"
                className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] border border-transparent focus:border-[#5B5CE6]/50 focus:bg-[var(--bg-surface)] text-[13px] text-[var(--text-primary)] outline-none select-text transition-all"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                徽章文字
              </label>
              <input
                type="text"
                maxLength={2}
                value={avatarText}
                onChange={(e) => setAvatarText(e.target.value)}
                placeholder="M"
                className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] border border-transparent focus:border-[#5B5CE6]/50 focus:bg-[var(--bg-surface)] text-[13px] text-center font-semibold text-[var(--text-primary)] outline-none select-text transition-all"
              />
            </div>
          </div>

          {/* URL & Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                访问网址
              </label>
              <div className="flex items-center gap-1">
                {URL_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setUrl(preset.url)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium transition-colors ${
                      url === preset.url
                        ? 'bg-[#5B5CE6]/15 text-[#5B5CE6]'
                        : 'bg-[var(--bg-pill)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://muse.ai"
              className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] border border-transparent focus:border-[#5B5CE6]/50 focus:bg-[var(--bg-surface)] text-[12.5px] text-[var(--text-primary)] outline-none select-text transition-all"
            />
          </div>

          {/* Color Palette */}
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-2">
              专属标识色
            </label>
            <div className="flex items-center gap-2">
              {ACCENT_LIST.map((item) => {
                const selected = item.key === color;
                return (
                  <button
                    key={item.key}
                    type="button"
                    title={item.label}
                    onClick={() => setColor(item.key)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${
                      selected ? 'scale-110 ring-2 ring-offset-2 ring-[var(--text-primary)]/30' : 'hover:scale-105'
                    }`}
                    style={{ background: item.gradient }}
                  >
                    {selected && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note & Optional Proxy */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1.5">
                备注 / 邮箱（可选）
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：alex@gmail.com"
                className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] border border-transparent focus:border-[#5B5CE6]/50 focus:bg-[var(--bg-surface)] text-[12.5px] text-[var(--text-primary)] outline-none select-text transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  独立代理（可选）
                </label>
                <button
                  type="button"
                  disabled={testingProxy}
                  onClick={async () => {
                    setTestingProxy(true);
                    try {
                      const res = await window.museDesk.testProxy(proxyUrl);
                      setProxyResult(res);
                    } finally {
                      setTestingProxy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#5B5CE6] hover:underline disabled:opacity-50"
                >
                  <Activity className="w-3 h-3" />
                  {testingProxy ? '测速中…' : '测速'}
                </button>
              </div>
              <input
                type="text"
                value={proxyUrl}
                onChange={(e) => {
                  setProxyUrl(e.target.value);
                  setProxyResult(null);
                }}
                placeholder="http://127.0.0.1:7890"
                className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] border border-transparent focus:border-[#5B5CE6]/50 focus:bg-[var(--bg-surface)] text-[12.5px] text-[var(--text-primary)] outline-none select-text transition-all"
              />
              {proxyResult && (
                <p
                  className={`text-[10.5px] mt-1 ${
                    proxyResult.ok ? 'text-emerald-600' : 'text-rose-500'
                  }`}
                >
                  {proxyResult.ok
                    ? `✓ ${proxyResult.latencyMs}ms${proxyResult.region ? ` · ${proxyResult.region}` : ''}${proxyResult.ip ? ` (${proxyResult.ip})` : ''}`
                    : `✗ ${proxyResult.error || '连接失败'}`}
                </p>
              )}
            </div>
          </div>

          {/* Pin toggle */}
          <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--bg-pill)] cursor-pointer">
            <div className="flex items-center gap-2">
              <Pin className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              <div>
                <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
                  置顶防休眠
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  开启后不参与自动或一键后台休眠，保持随时在线
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="w-4 h-4 accent-[#5B5CE6]"
            />
          </label>

          <div className="pt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              独立沙盒分区，绝不串号
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-8 px-3.5 rounded-xl text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-8 px-4 rounded-xl text-[12.5px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] disabled:opacity-60 shadow-sm transition-colors"
              >
                {saving ? '保存中…' : editingAccount ? '保存修改' : '创建并打开'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
