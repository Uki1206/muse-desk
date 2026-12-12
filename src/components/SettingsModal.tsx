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
import { pickLocalizedReleaseNotes, useI18n } from '../i18n';
import type {
  AppSettings,
  LanguageMode,
  ProxyTestResult,
  ThemeMode,
  UpdateState,
} from '../types';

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
  const { lang, tr } = useI18n();
  const displayReleaseNotes = pickLocalizedReleaseNotes(updateState.releaseNotes, lang);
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
      setFeedback(tr('设置已保存并生效', 'Settings saved'));
      setTimeout(() => setFeedback(null), 2500);
    } else {
      setFeedback(res.error || tr('保存失败', 'Failed to save'));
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
      res.ok
        ? tr(
            `已成功导入 ${res.count ?? 0} 个账号配置`,
            `Imported ${res.count ?? 0} account(s)`
          )
        : res.error || tr('导入失败', 'Import failed')
    );
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] max-h-[86vh] flex flex-col rounded-[22px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--wf-hairline)] flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-editorial text-[19px] text-[var(--wf-ink)]">
              Muse<em className="italic text-[var(--wf-accent)]">Desk</em> {tr('偏好设置', 'Preferences')}
            </h2>
            <p className="text-[11.5px] text-[var(--wf-secondary)] mt-0.5">
              {tr(
                '在线更新、外观语言、后台预热、代理测速与隐私安全',
                'Updates, language, appearance, preloading, proxy & privacy'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="wf-press w-8 h-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Software Updates */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
                {tr('软件更新', 'Software Updates')}
              </h3>
              <span className="text-[11px] tabular-nums text-[var(--wf-tertiary)]">
                {tr(`当前版本 v${appVersion}`, `Current v${appVersion}`)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-[15.5px] text-[var(--wf-ink)]">
                    {updateState.status === 'checking'
                      ? tr('正在检查新版本…', 'Checking for updates…')
                      : updateState.status === 'available'
                        ? tr(
                            `发现新版本 v${updateState.latestVersion}`,
                            `Update available: v${updateState.latestVersion}`
                          )
                        : updateState.status === 'downloading'
                          ? tr(
                              `正在下载更新 (${updateState.downloadPercent ?? 0}%)`,
                              `Downloading update (${updateState.downloadPercent ?? 0}%)`
                            )
                          : updateState.status === 'downloaded'
                            ? tr(
                                `v${updateState.latestVersion} 已下载就绪`,
                                `v${updateState.latestVersion} ready to install`
                              )
                            : updateState.status === 'up-to-date'
                              ? tr('当前已是最新版本', "You're up to date")
                              : updateState.status === 'error'
                                ? tr('检查更新失败', 'Update check failed')
                                : `MuseDesk v${appVersion}`}
                  </span>
                  {updateState.status === 'up-to-date' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--wf-accent)] shrink-0" />
                  )}
                  {(updateState.status === 'available' ||
                    updateState.status === 'downloaded') && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--wf-accent-soft)] text-[var(--wf-accent)]">
                      NEW
                    </span>
                  )}
                </div>
                {updateState.status === 'error' && updateState.errorMessage && (
                  <p className="text-[11px] text-[var(--wf-flag)] mt-0.5 break-all">
                    {updateState.errorMessage}
                  </p>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-1.5">
                {updateState.status === 'available' && (
                  <button
                    type="button"
                    onClick={() => void onDownloadUpdate()}
                    className="wf-press h-8 px-3.5 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1.5"
                  >
                    {updateState.canAutoInstall ? (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        {tr('立即下载更新', 'Download Update')}
                      </>
                    ) : (
                      <>
                        <ExternalLink className="w-3.5 h-3.5" />
                        {tr('前往下载新版', 'Download Release')}
                      </>
                    )}
                  </button>
                )}

                {updateState.status === 'downloaded' && (
                  <button
                    type="button"
                    onClick={onInstallUpdate}
                    className="wf-press h-8 px-3.5 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1.5"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    {tr('立即重启并安装', 'Restart & Install')}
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
                    className="wf-press h-8 px-3.5 rounded-full text-[12px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)] inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        updateState.status === 'checking' ? 'animate-spin' : ''
                      }`}
                    />
                    {updateState.status === 'checking'
                      ? tr('检查中…', 'Checking…')
                      : tr('检查更新', 'Check Updates')}
                  </button>
                )}
              </div>
            </div>

            {updateState.status === 'downloading' && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-[var(--wf-well)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--wf-accent)] transition-all duration-200"
                    style={{ width: `${updateState.downloadPercent ?? 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-[var(--wf-tertiary)] tabular-nums">
                  <span>{formatSpeed(updateState.bytesPerSecond)}</span>
                  <span>{updateState.downloadPercent ?? 0}%</span>
                </div>
              </div>
            )}

            {displayReleaseNotes &&
              (updateState.status === 'available' ||
                updateState.status === 'downloading' ||
                updateState.status === 'downloaded' ||
                updateState.status === 'up-to-date') && (
                <div className="p-3 rounded-xl bg-[var(--wf-well)] border border-[var(--wf-hairline)] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--wf-ink)]">
                      v{updateState.latestVersion || updateState.currentVersion}{' '}
                      {tr('更新内容', 'Release Notes')}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.museDesk.openReleasesPage(updateState.releaseUrl)}
                      className="inline-flex items-center gap-1 text-[10.5px] text-[var(--wf-accent)] hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {tr('查看发布页', 'View on GitHub')}
                    </button>
                  </div>
                  <div className="text-[11.5px] text-[var(--wf-secondary)] whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed select-text">
                    {displayReleaseNotes}
                  </div>
                </div>
              )}

            {updateState.status === 'error' && (
              <button
                type="button"
                onClick={() => window.museDesk.openReleasesPage()}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--wf-accent)] hover:underline"
              >
                <ExternalLink className="w-3 h-3" />
                {tr('在浏览器中打开 GitHub Releases', 'Open GitHub Releases')}
              </button>
            )}

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('启动时自动检查更新', 'Check for updates automatically on launch')}
              </span>
              <input
                type="checkbox"
                checked={settings.autoCheckUpdates}
                onChange={(e) =>
                  void onUpdateSettings({ autoCheckUpdates: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>
          </section>

          {/* Appearance & Language */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
              {tr('外观、语言与材质', 'Appearance & Language')}
            </h3>

            {/* Language Selector */}
            <div>
              <label className="block text-[12px] text-[var(--wf-secondary)] mb-1.5">
                {tr('界面语言 (Language)', 'Interface Language')}
              </label>
              <div className="p-1 rounded-full bg-[var(--wf-well)] grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'system', label: tr('跟随系统', 'Auto (System)') },
                    { id: 'zh-CN', label: '简体中文' },
                    { id: 'en-US', label: 'English' },
                  ] as { id: LanguageMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void onUpdateSettings({ language: item.id })}
                    className={`h-8 rounded-full text-[12px] transition-all ${
                      (settings.language ?? 'system') === item.id
                        ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] font-semibold shadow-xs'
                        : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Warm Folio Segmented Well Capsule */}
            <div className="p-1 rounded-full bg-[var(--wf-well)] grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'light', label: tr('浅色纸感', 'Light Folio') },
                  { id: 'dark', label: tr('深色浓缩', 'Dark Espresso') },
                  { id: 'system', label: tr('跟随系统', 'System') },
                ] as { id: ThemeMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void onUpdateSettings({ theme: item.id })}
                  className={`h-8 rounded-full text-[12.5px] transition-all ${
                    settings.theme === item.id
                      ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] font-semibold shadow-xs'
                      : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[12px] text-[var(--wf-secondary)] mb-1">
                {tr('新建账号默认网址', 'Default URL for New Accounts')}
              </label>
              <input
                type="text"
                value={defaultUrlDraft}
                onChange={(e) => setDefaultUrlDraft(e.target.value)}
                className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
              />
            </div>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('随 Muse 头像自动适配强调色', 'Dynamic accent color from avatar')}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    '根据当前角色立绘主色调动态切换书签丝带与点缀色',
                    "Adapts accent & bookmark colors to the active Muse's portrait"
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.dynamicAccent}
                onChange={(e) => void onUpdateSettings({ dynamicAccent: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr(
                    '窗口半透明材质（Win11 Mica / macOS Vibrancy）',
                    'Translucent window material (Win11 Mica / macOS Vibrancy)'
                  )}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    '让暖纸侧边栏与标题栏柔和透出桌面壁纸色调（重启或切换主题后生效）',
                    'Subtly blends desktop wallpaper tones behind the sidebar and title bar'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.enableMica}
                onChange={(e) => void onUpdateSettings({ enableMica: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>
          </section>

          {/* Speed & Memory Optimization */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
                  {tr('加载速度与内存休眠', 'Performance & Hibernation')}
                </h3>
                {totalMemoryMB > 0 && (
                  <p className="text-[11px] text-[var(--wf-tertiary)] tabular-nums mt-0.5">
                    {tr(
                      `当前活跃账号合计占用约 ${totalMemoryMB} MB`,
                      `Active accounts total: ~${totalMemoryMB} MB`
                    )}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void onHibernateInactive()}
                className="wf-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)]"
              >
                <MoonStar className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
                {tr('立即休眠后台账号', 'Hibernate Inactive')}
              </button>
            </div>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('后台静默预热其他账号（推荐）', 'Silent background preloading (Recommended)')}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    '打开主号后自动在后台预载其余 Muse 账号，首次切换秒开不等待',
                    'Warms up secondary accounts after launch for instant switching'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.preloadAccounts}
                onChange={(e) =>
                  void onUpdateSettings({ preloadAccounts: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <div className="flex items-center justify-between py-1">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('自动休眠闲置账号（已置顶账号除外）', 'Auto-hibernate idle accounts (except pinned)')}
              </span>
              <select
                value={settings.autoHibernateMinutes}
                onChange={(e) =>
                  void onUpdateSettings({ autoHibernateMinutes: Number(e.target.value) })
                }
                className="h-8 px-3 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
              >
                <option value={0}>{tr('关闭', 'Off')}</option>
                <option value={5}>{tr('5 分钟', '5 min')}</option>
                <option value={10}>{tr('10 分钟', '10 min')}</option>
                <option value={15}>{tr('15 分钟', '15 min')}</option>
                <option value={30}>{tr('30 分钟', '30 min')}</option>
                <option value={60}>{tr('60 分钟', '60 min')}</option>
              </select>
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <div className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('最多同时保持活跃账号数', 'Max concurrent active accounts')}
                </div>
                <div className="text-[11px] text-[var(--wf-tertiary)]">
                  {tr(
                    '超出上限时自动休眠最久未使用的非置顶后台账号，大幅减轻多号卡顿',
                    'Auto-hibernates oldest unused unpinned background accounts to prevent lag'
                  )}
                </div>
              </div>
              <select
                value={settings.maxActiveAccounts ?? 3}
                onChange={(e) =>
                  void onUpdateSettings({ maxActiveAccounts: Number(e.target.value) })
                }
                className="h-8 px-3 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
              >
                <option value={2}>{tr('最多 2 个（最省资源）', 'Max 2 (Lowest RAM)')}</option>
                <option value={3}>{tr('最多 3 个（推荐）', 'Max 3 (Recommended)')}</option>
                <option value={4}>{tr('最多 4 个', 'Max 4')}</option>
                <option value={0}>{tr('不限制', 'Unlimited')}</option>
              </select>
            </div>
          </section>

          {/* Desktop & Proxy */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
              {tr('桌面行为与全局代理', 'Desktop Behavior & Global Proxy')}
            </h3>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('关闭窗口时最小化到系统托盘', 'Minimize to tray when closing window')}
              </span>
              <input
                type="checkbox"
                checked={settings.minimizeToTray}
                onChange={(e) => void onUpdateSettings({ minimizeToTray: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-[12.5px] text-[var(--wf-ink)]">
                {tr('静音后台账号未读红点提醒', 'Mute unread badge alerts for background accounts')}
              </span>
              <input
                type="checkbox"
                checked={settings.muteNotifications}
                onChange={(e) => void onUpdateSettings({ muteNotifications: e.target.checked })}
                className="w-4 h-4 accent-[var(--wf-accent)]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[var(--wf-secondary)] mb-1">
                  {tr('全局唤出快捷键', 'Global Toggle Shortcut')}
                </label>
                <input
                  type="text"
                  value={shortcutDraft}
                  onChange={(e) => setShortcutDraft(e.target.value)}
                  placeholder="Alt+Shift+M"
                  className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[12px] text-[var(--wf-secondary)]">
                    {tr('全局默认代理（留空走系统）', 'Global Proxy (blank = system)')}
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
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--wf-accent)] hover:underline disabled:opacity-50"
                  >
                    <Activity className="w-3 h-3" />
                    {testingProxy ? tr('测速中…', 'Testing…') : tr('测速', 'Test')}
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
                  className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
                />
                {proxyResult && (
                  <p
                    className={`text-[10.5px] mt-1 ${
                      proxyResult.ok ? 'text-[var(--wf-accent)]' : 'text-[var(--wf-flag)]'
                    }`}
                  >
                    {proxyResult.ok
                      ? `✓ ${proxyResult.latencyMs}ms${proxyResult.region ? ` · ${proxyResult.region}` : ''}${proxyResult.ip ? ` (${proxyResult.ip})` : ''}`
                      : `✗ ${proxyResult.error || tr('连接失败', 'Connection failed')}`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11.5px] text-[var(--wf-accent)]">{feedback ?? ''}</span>
              <button
                type="button"
                onClick={() => void handleSaveNetworkAndShortcut()}
                className="wf-press h-8 px-4 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)]"
              >
                {tr('应用网络与快捷键设置', 'Apply Network & Shortcut')}
              </button>
            </div>
          </section>

          {/* Privacy Lock */}
          <section className="space-y-3 pt-4 border-t border-[var(--wf-hairline)]">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
                {tr('隐私锁保护 (PIN)', 'Privacy PIN Lock')}
              </h3>
              {settings.pinHash && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--wf-accent)]">
                  <Lock className="w-3 h-3" />
                  {tr('已启用', 'Enabled')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="password"
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value)}
                placeholder={
                  settings.pinHash
                    ? tr('输入新 PIN 密码以修改…', 'Enter new PIN to update…')
                    : tr('设置锁屏 PIN 密码…', 'Set a lock PIN…')
                }
                className="flex-1 h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
              />
              <button
                type="button"
                disabled={!pinDraft.trim()}
                onClick={async () => {
                  await window.museDesk.setPin(pinDraft);
                  setPinDraft('');
                  setFeedback(tr('隐私锁 PIN 已保存', 'Privacy PIN saved'));
                }}
                className="wf-press h-9 px-4 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] disabled:opacity-40"
              >
                {settings.pinHash ? tr('更新 PIN', 'Update PIN') : tr('启用锁屏', 'Enable PIN')}
              </button>
              {settings.pinHash && (
                <button
                  type="button"
                  onClick={async () => {
                    await window.museDesk.clearPin();
                    setFeedback(tr('隐私锁已关闭', 'Privacy lock disabled'));
                  }}
                  className="wf-press h-9 px-3.5 rounded-full text-[12px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-flag)]/12 hover:text-[var(--wf-flag)] text-[var(--wf-secondary)]"
                >
                  {tr('清除', 'Clear')}
                </button>
              )}
            </div>

            {settings.pinHash && (
              <div className="flex items-center justify-between py-1">
                <span className="text-[12.5px] text-[var(--wf-ink)]">
                  {tr('电脑空闲自动锁定', 'Auto-lock after idle time')}
                </span>
                <select
                  value={settings.autoLockMinutes}
                  onChange={(e) =>
                    void onUpdateSettings({ autoLockMinutes: Number(e.target.value) })
                  }
                  className="h-8 px-3 rounded-full bg-[var(--wf-well)] border border-[var(--wf-hairline)] text-[12px] text-[var(--wf-ink)] outline-none"
                >
                  <option value={0}>{tr('关闭', 'Off')}</option>
                  <option value={5}>{tr('5 分钟', '5 min')}</option>
                  <option value={15}>{tr('15 分钟', '15 min')}</option>
                  <option value={30}>{tr('30 分钟', '30 min')}</option>
                </select>
              </div>
            )}
          </section>

          {/* Backup */}
          <section className="space-y-2.5 pt-4 border-t border-[var(--wf-hairline)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-[1.2px] text-[var(--wf-accent)]">
              {tr('配置备份与整机迁移', 'Backup & Migration')}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {tr('导出配置 JSON', 'Export Config JSON')}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                {tr('导入配置 JSON', 'Import Config JSON')}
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
                  if (res.ok)
                    setFeedback(
                      tr(`完整环境已备份至 ${res.path}`, `Environment backed up to ${res.path}`)
                    );
                  else if (res.error) setFeedback(res.error);
                }}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <Archive className="w-3.5 h-3.5 text-[var(--wf-accent)]" />
                {tr('打包完整环境 (.zip，含登录态)', 'Export Full Archive (.zip)')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await window.museDesk.restoreEnvironment();
                  if (res.error) setFeedback(res.error);
                }}
                className="wf-press flex-1 h-9 rounded-full bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[12px] font-medium text-[var(--wf-ink)] flex items-center justify-center gap-1.5"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                {tr('从 .zip 恢复环境', 'Restore from .zip')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
