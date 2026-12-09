import React, { useRef, useState } from 'react';
import { Download, MoonStar, Upload, X } from 'lucide-react';
import type { AppSettings, ThemeMode } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<{ ok: boolean; error?: string }>;
  onHibernateInactive: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onClose,
  onUpdateSettings,
  onHibernateInactive,
}) => {
  const [shortcutDraft, setShortcutDraft] = useState(settings.globalShortcut);
  const [proxyDraft, setProxyDraft] = useState(settings.globalProxyUrl);
  const [defaultUrlDraft, setDefaultUrlDraft] = useState(settings.defaultUrl);
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleSaveNetworkAndShortcut = async () => {
    const res = await onUpdateSettings({
      globalShortcut: shortcutDraft.trim(),
      globalProxyUrl: proxyDraft.trim(),
      defaultUrl: defaultUrlDraft.trim() || 'https://muse.ai',
    });
    if (res.ok) {
      setFeedback('设置已保存并生效');
      setTimeout(() => setFeedback(null), 2500);
    } else {
      setFeedback(res.error || '保存失败');
    }
  };

  const handleExport = async () => {
    const json = await window.museDesk.exportConfig();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `musedesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await window.museDesk.importConfig(text);
    setFeedback(
      res.ok ? `已成功导入 ${res.count ?? 0} 个账号配置` : res.error || '导入失败'
    );
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[520px] max-h-[86vh] flex flex-col rounded-2xl bg-[var(--bg-modal)] border border-[var(--border-hairline)] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              MuseDesk 偏好设置
            </h2>
            <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5">
              外观风格、后台休眠策略、全局代理与数据备份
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

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Appearance */}
          <section className="space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              外观与默认地址
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: '浅色瓷白' },
                  { id: 'dark', label: '深色曜石' },
                  { id: 'system', label: '跟随系统' },
                ] as { id: ThemeMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void onUpdateSettings({ theme: item.id })}
                  className={`h-9 rounded-xl text-[12.5px] font-medium border transition-all ${
                    settings.theme === item.id
                      ? 'border-[#5B5CE6] bg-[#5B5CE6]/10 text-[#5B5CE6]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                新建账号默认网址
              </label>
              <input
                type="text"
                value={defaultUrlDraft}
                onChange={(e) => setDefaultUrlDraft(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] text-[12.5px] text-[var(--text-primary)] outline-none select-text"
              />
            </div>
          </section>

          {/* Memory & Hibernation */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                内存优化与休眠
              </h3>
              <button
                type="button"
                onClick={() => void onHibernateInactive()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-medium bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] text-[var(--text-primary)] transition-colors"
              >
                <MoonStar className="w-3.5 h-3.5 text-[#5B5CE6]" />
                立即休眠后台账号
              </button>
            </div>

            <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--bg-pill)]">
              <span className="text-[12.5px] text-[var(--text-primary)]">
                自动休眠闲置账号（已置顶账号除外）
              </span>
              <select
                value={settings.autoHibernateMinutes}
                onChange={(e) =>
                  void onUpdateSettings({ autoHibernateMinutes: Number(e.target.value) })
                }
                className="h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] outline-none"
              >
                <option value={0}>关闭</option>
                <option value={15}>15 分钟</option>
                <option value={30}>30 分钟</option>
                <option value={60}>60 分钟</option>
              </select>
            </div>
          </section>

          {/* Desktop & Proxy */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              桌面行为与全局代理
            </h3>

            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--bg-pill)] cursor-pointer">
              <span className="text-[12.5px] text-[var(--text-primary)]">
                关闭窗口时最小化到系统托盘
              </span>
              <input
                type="checkbox"
                checked={settings.minimizeToTray}
                onChange={(e) => void onUpdateSettings({ minimizeToTray: e.target.checked })}
                className="w-4 h-4 accent-[#5B5CE6]"
              />
            </label>

            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--bg-pill)] cursor-pointer">
              <span className="text-[12.5px] text-[var(--text-primary)]">
                静音后台账号未读红点提醒
              </span>
              <input
                type="checkbox"
                checked={settings.muteNotifications}
                onChange={(e) => void onUpdateSettings({ muteNotifications: e.target.checked })}
                className="w-4 h-4 accent-[#5B5CE6]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                  全局唤出快捷键
                </label>
                <input
                  type="text"
                  value={shortcutDraft}
                  onChange={(e) => setShortcutDraft(e.target.value)}
                  placeholder="Alt+Shift+M"
                  className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] text-[12.5px] text-[var(--text-primary)] outline-none select-text"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                  全局默认代理（留空走系统）
                </label>
                <input
                  type="text"
                  value={proxyDraft}
                  onChange={(e) => setProxyDraft(e.target.value)}
                  placeholder="http://127.0.0.1:7890"
                  className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] text-[12.5px] text-[var(--text-primary)] outline-none select-text"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11.5px] text-[#5B5CE6]">{feedback ?? ''}</span>
              <button
                type="button"
                onClick={() => void handleSaveNetworkAndShortcut()}
                className="h-8 px-3.5 rounded-xl text-[12px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] transition-colors"
              >
                应用网络与快捷键设置
              </button>
            </div>
          </section>

          {/* Backup */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              配置导入与导出
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="flex-1 h-9 rounded-xl bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] text-[12.5px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                导出账号配置 JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 h-9 rounded-xl bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] text-[12.5px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                导入配置 JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
