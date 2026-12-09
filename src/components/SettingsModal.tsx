import React, { useRef, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowUpCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderArchive,
  Lock,
  MoonStar,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { AppSettings, ProxyTestResult, ThemeMode, UpdateState } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  appVersion: string;
  totalMemoryMB: number;
  updateState: UpdateState;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<{ ok: boolean; error?: string }>;
  onHibernateInactive: () => Promise<void>;
  onCheckUpdates: () => Promise<void>;
  onDownloadUpdate: () => Promise<void>;
  onInstallUpdate: () => void;
}

function formatSpeed(bytesPerSecond?: number): string {
  if (!bytesPerSecond || bytesPerSecond <= 0) return '';
  if (bytesPerSecond >= 1024 * 1024) {
    return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
  }
  return `${Math.round(bytesPerSecond / 1024)} KB/s`;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  appVersion,
  totalMemoryMB,
  updateState,
  onClose,
  onUpdateSettings,
  onHibernateInactive,
  onCheckUpdates,
  onDownloadUpdate,
  onInstallUpdate,
}) => {
  const [shortcutDraft, setShortcutDraft] = useState(settings.globalShortcut);
  const [proxyDraft, setProxyDraft] = useState(settings.globalProxyUrl);
  const [defaultUrlDraft, setDefaultUrlDraft] = useState(settings.defaultUrl);
  const [pinDraft, setPinDraft] = useState('');
  const [testingProxy, setTestingProxy] = useState(false);
  const [proxyResult, setProxyResult] = useState<ProxyTestResult | null>(null);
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
          {/* Software Updates */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                软件更新
              </h3>
              <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                当前版本 v{appVersion}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-pill)] border border-[var(--border-hairline)] space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      {updateState.status === 'checking'
                        ? '正在检查新版本…'
                        : updateState.status === 'available'
                          ? `发现新版本 v${updateState.latestVersion}`
                          : updateState.status === 'downloading'
                            ? `正在下载更新 (${updateState.downloadPercent ?? 0}%)`
                            : updateState.status === 'downloaded'
                              ? `v${updateState.latestVersion} 已下载就绪`
                              : updateState.status === 'up-to-date'
                                ? '当前已是最新版本'
                                : updateState.status === 'error'
                                  ? '检查更新失败'
                                  : `MuseDesk v${appVersion}`}
                    </span>
                    {updateState.status === 'up-to-date' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    )}
                    {(updateState.status === 'available' ||
                      updateState.status === 'downloaded') && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/15 text-emerald-600">
                        NEW
                      </span>
                    )}
                  </div>
                  {updateState.status === 'error' && updateState.errorMessage && (
                    <p className="text-[11px] text-rose-500 mt-0.5 break-all">
                      {updateState.errorMessage}
                    </p>
                  )}
                </div>

                <div className="shrink-0 flex items-center gap-1.5">
                  {updateState.status === 'available' && (
                    <button
                      type="button"
                      onClick={() => void onDownloadUpdate()}
                      className="h-8 px-3 rounded-xl text-[12px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] inline-flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      {updateState.canAutoInstall ? (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          立即下载更新
                        </>
                      ) : (
                        <>
                          <ExternalLink className="w-3.5 h-3.5" />
                          前往下载新版
                        </>
                      )}
                    </button>
                  )}

                  {updateState.status === 'downloaded' && (
                    <button
                      type="button"
                      onClick={onInstallUpdate}
                      className="h-8 px-3 rounded-xl text-[12px] font-medium text-white bg-emerald-600 hover:bg-emerald-500 inline-flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      立即重启并安装
                    </button>
                  )}

                  {(updateState.status === 'idle' ||
                    updateState.status === 'up-to-date' ||
                    updateState.status === 'error' ||
                    updateState.status === 'checking') && (
                    <button
                      type="button"
                      disabled={updateState.status === 'checking'}
                      onClick={() => void onCheckUpdates()}
                      className="h-8 px-3 rounded-xl text-[12px] font-medium bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] text-[var(--text-primary)] inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          updateState.status === 'checking' ? 'animate-spin' : ''
                        }`}
                      />
                      {updateState.status === 'checking' ? '检查中…' : '检查更新'}
                    </button>
                  )}
                </div>
              </div>

              {updateState.status === 'downloading' && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5B5CE6] transition-all duration-200"
                      style={{ width: `${updateState.downloadPercent ?? 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] text-[var(--text-muted)] tabular-nums">
                    <span>{formatSpeed(updateState.bytesPerSecond)}</span>
                    <span>{updateState.downloadPercent ?? 0}%</span>
                  </div>
                </div>
              )}

              {updateState.status === 'available' && updateState.releaseNotes && (
                <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-secondary)] whitespace-pre-wrap max-h-24 overflow-y-auto leading-relaxed">
                  {updateState.releaseNotes}
                </div>
              )}

              {updateState.status === 'error' && (
                <button
                  type="button"
                  onClick={() => window.museDesk.openReleasesPage()}
                  className="inline-flex items-center gap-1 text-[11px] text-[#5B5CE6] hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  在浏览器中打开 GitHub Releases
                </button>
              )}
            </div>

            <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-pill)] cursor-pointer">
              <span className="text-[12.5px] text-[var(--text-primary)]">
                启动时自动检查更新
              </span>
              <input
                type="checkbox"
                checked={settings.autoCheckUpdates}
                onChange={(e) =>
                  void onUpdateSettings({ autoCheckUpdates: e.target.checked })
                }
                className="w-4 h-4 accent-[#5B5CE6]"
              />
            </label>
          </section>

          {/* Appearance */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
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

            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--bg-pill)] cursor-pointer">
              <div>
                <div className="text-[12.5px] text-[var(--text-primary)]">
                  Windows 11 云母半透明材质 (Mica)
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  让侧边栏与标题栏柔和透出桌面壁纸色彩
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.enableMica}
                onChange={(e) => void onUpdateSettings({ enableMica: e.target.checked })}
                className="w-4 h-4 accent-[#5B5CE6]"
              />
            </label>
          </section>

          {/* Memory & Hibernation */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  内存优化与休眠
                </h3>
                {totalMemoryMB > 0 && (
                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5">
                    当前活跃账号合计占用约 {totalMemoryMB} MB
                  </p>
                )}
              </div>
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
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[12px] text-[var(--text-secondary)]">
                    全局默认代理（留空走系统）
                  </label>
                  <button
                    type="button"
                    disabled={testingProxy}
                    onClick={async () => {
                      setTestingProxy(true);
                      try {
                        const res = await window.museDesk.testProxy(proxyDraft);
                        setProxyResult(res);
                      } finally {
                        setTestingProxy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5B5CE6] hover:underline disabled:opacity-50"
                  >
                    <Activity className="w-3 h-3" />
                    {testingProxy ? '测速中…' : '测速'}
                  </button>
                </div>
                <input
                  type="text"
                  value={proxyDraft}
                  onChange={(e) => {
                    setProxyDraft(e.target.value);
                    setProxyResult(null);
                  }}
                  placeholder="http://127.0.0.1:7890"
                  className="w-full h-9 px-3 rounded-xl bg-[var(--bg-pill)] text-[12.5px] text-[var(--text-primary)] outline-none select-text"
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

          {/* Privacy Lock */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                隐私锁保护 (PIN)
              </h3>
              {settings.pinHash && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                  <Lock className="w-3 h-3" />
                  已启用
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="password"
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value)}
                placeholder={settings.pinHash ? '输入新 PIN 密码以修改…' : '设置锁屏 PIN 密码…'}
                className="flex-1 h-9 px-3 rounded-xl bg-[var(--bg-pill)] text-[12.5px] text-[var(--text-primary)] outline-none select-text"
              />
              <button
                type="button"
                disabled={!pinDraft.trim()}
                onClick={async () => {
                  await window.museDesk.setPin(pinDraft);
                  setPinDraft('');
                  setFeedback('隐私锁 PIN 已保存');
                }}
                className="h-9 px-3.5 rounded-xl text-[12px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] disabled:opacity-40 transition-colors"
              >
                {settings.pinHash ? '更新 PIN' : '启用锁屏'}
              </button>
              {settings.pinHash && (
                <button
                  type="button"
                  onClick={async () => {
                    await window.museDesk.clearPin();
                    setFeedback('隐私锁已关闭');
                  }}
                  className="h-9 px-3 rounded-xl text-[12px] font-medium bg-[var(--bg-pill)] hover:bg-rose-500/15 hover:text-rose-500 text-[var(--text-secondary)] transition-colors"
                >
                  清除
                </button>
              )}
            </div>

            {settings.pinHash && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-pill)]">
                <span className="text-[12.5px] text-[var(--text-primary)]">
                  电脑空闲自动锁定
                </span>
                <select
                  value={settings.autoLockMinutes}
                  onChange={(e) =>
                    void onUpdateSettings({ autoLockMinutes: Number(e.target.value) })
                  }
                  className="h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] outline-none"
                >
                  <option value={0}>关闭</option>
                  <option value={5}>5 分钟</option>
                  <option value={15}>15 分钟</option>
                  <option value={30}>30 分钟</option>
                </select>
              </div>
            )}
          </section>

          {/* Backup */}
          <section className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              配置备份与整机迁移
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="flex-1 h-9 rounded-xl bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] text-[12px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                导出配置 JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 h-9 rounded-xl bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] text-[12px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const res = await window.museDesk.backupEnvironment();
                  if (res.ok) setFeedback(`完整环境已备份至 ${res.path}`);
                  else if (res.error) setFeedback(res.error);
                }}
                className="flex-1 h-9 rounded-xl bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] text-[12px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Archive className="w-3.5 h-3.5 text-[#5B5CE6]" />
                打包完整环境 (.zip，含登录态)
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await window.museDesk.restoreEnvironment();
                  if (res.error) setFeedback(res.error);
                }}
                className="flex-1 h-9 rounded-xl bg-[var(--bg-pill)] hover:bg-[var(--bg-pill-hover)] text-[12px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-1.5 transition-colors"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                从 .zip 恢复环境
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
