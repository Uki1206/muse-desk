import {
  BrowserWindow,
  WebContentsView,
  app,
  nativeTheme,
  session,
  shell,
} from 'electron';
import crypto from 'node:crypto';
import type {
  AcceleratorCommand,
  Account,
  AccountDraft,
  AccountRuntimeState,
  AppSettings,
  AppSnapshot,
  DownloadItem,
  StageBounds,
} from '../src/types';
import { ConfigStore } from './store';

function cleanUserAgent(rawUa: string): string {
  return rawUa
    .replace(/\sElectron\/[^\s]+/g, '')
    .replace(/\sMuseDesk\/[^\s]+/g, '')
    .replace(/\smuse-desk\/[^\s]+/gi, '');
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://muse.ai';
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) return trimmed;
  if (trimmed.includes('.') && !trimmed.includes(' ')) {
    return `https://${trimmed}`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`;
}

export class ViewManager {
  private mainWindow: BrowserWindow;
  private store: ConfigStore;
  private views = new Map<string, WebContentsView>();
  private runtime = new Map<string, AccountRuntimeState>();
  private registeredSessions = new Set<string>();
  private stageBounds: StageBounds = { x: 0, y: 0, width: 0, height: 0 };
  private overlayVisible = false;
  private hibernateTimer: NodeJS.Timeout | null = null;
  private onStateChanged?: () => void;

  constructor(
    mainWindow: BrowserWindow,
    store: ConfigStore,
    onStateChanged?: () => void
  ) {
    this.mainWindow = mainWindow;
    this.store = store;
    this.onStateChanged = onStateChanged;

    for (const acct of this.store.getAccounts()) {
      this.runtime.set(acct.id, this.createDefaultRuntime(acct));
    }

    this.hibernateTimer = setInterval(() => this.runAutoHibernate(), 60_000);
    nativeTheme.on('updated', () => this.emitSnapshot());
  }

  private createDefaultRuntime(account: Account): AccountRuntimeState {
    return {
      status: 'sleeping',
      currentUrl: account.url,
      pageTitle: account.name,
      canGoBack: false,
      canGoForward: false,
      hasUnread: false,
      lastActiveAt: Date.now(),
    };
  }

  private getPartition(accountId: string): string {
    return `persist:muse-acct-${accountId}`;
  }

  private getOrInitRuntime(account: Account): AccountRuntimeState {
    let rt = this.runtime.get(account.id);
    if (!rt) {
      rt = this.createDefaultRuntime(account);
      this.runtime.set(account.id, rt);
    }
    return rt;
  }

  private isAccountVisible(accountId: string): boolean {
    if (this.overlayVisible) return false;
    const split = this.store.getSplit();
    if (split.enabled) {
      return split.primaryId === accountId || split.secondaryId === accountId;
    }
    return this.store.getAll().activeAccountId === accountId;
  }

  private getVisibleIds(): string[] {
    const split = this.store.getSplit();
    if (split.enabled) {
      const ids: string[] = [];
      if (split.primaryId) ids.push(split.primaryId);
      if (split.secondaryId && split.secondaryId !== split.primaryId) {
        ids.push(split.secondaryId);
      }
      return ids;
    }
    const active = this.store.getAll().activeAccountId;
    return active ? [active] : [];
  }

  public getFocusedAccountId(): string | null {
    const split = this.store.getSplit();
    if (split.enabled) {
      return split.focusedPane === 'secondary' && split.secondaryId
        ? split.secondaryId
        : split.primaryId;
    }
    return this.store.getAll().activeAccountId;
  }

  private async applyProxyForAccount(account: Account): Promise<void> {
    const partition = this.getPartition(account.id);
    const ses = session.fromPartition(partition);
    const effectiveProxy = account.proxyUrl.trim() || this.store.getSettings().globalProxyUrl.trim();
    if (effectiveProxy) {
      await ses.setProxy({ proxyRules: effectiveProxy });
    } else {
      await ses.setProxy({ mode: 'system' });
    }
  }

  private ensureDownloadListener(accountId: string): void {
    const partition = this.getPartition(accountId);
    if (this.registeredSessions.has(partition)) return;
    this.registeredSessions.add(partition);

    const ses = session.fromPartition(partition);
    ses.on('will-download', (_event, item) => {
      const id = crypto.randomUUID();
      const sendUpdate = (state: DownloadItem['state']) => {
        if (this.mainWindow.isDestroyed()) return;
        const payload: DownloadItem = {
          id,
          accountId,
          filename: item.getFilename(),
          savePath: item.getSavePath(),
          receivedBytes: item.getReceivedBytes(),
          totalBytes: item.getTotalBytes(),
          state,
        };
        this.mainWindow.webContents.send('download:updated', payload);
      };

      item.on('updated', (_ev, state) => {
        sendUpdate(state === 'interrupted' ? 'interrupted' : 'progressing');
      });

      item.once('done', (_ev, state) => {
        sendUpdate(
          state === 'completed'
            ? 'completed'
            : state === 'cancelled'
              ? 'cancelled'
              : 'interrupted'
        );
      });
    });
  }

  private attachInputShortcuts(wc: Electron.WebContents, accountId: string): void {
    wc.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') return;
      const isCtrl = (input.control || input.meta) && !input.alt;
      if (!isCtrl) return;

      const sendAccel = (cmd: AcceleratorCommand) => {
        event.preventDefault();
        if (!this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send('app:accelerator', cmd);
        }
      };

      if (/^[1-9]$/.test(input.key) && !input.shift) {
        sendAccel({ type: 'switch-index', index: Number(input.key) - 1 });
        return;
      }

      const lower = input.key.toLowerCase();
      if (input.key === 'Tab') {
        sendAccel({ type: 'cycle-account', delta: input.shift ? -1 : 1 });
      } else if (lower === 'k' && !input.shift) {
        sendAccel({ type: 'command-palette' });
      } else if (lower === 'f' && !input.shift) {
        sendAccel({ type: 'find' });
      } else if (input.key === '\\' && !input.shift) {
        sendAccel({ type: 'toggle-split' });
      } else if (lower === 'r' && !input.shift) {
        event.preventDefault();
        this.reload(accountId, false);
      } else if (input.key === '=' || input.key === '+') {
        event.preventDefault();
        this.setZoom('in', accountId);
      } else if (input.key === '-') {
        event.preventDefault();
        this.setZoom('out', accountId);
      } else if (input.key === '0' && !input.shift) {
        event.preventDefault();
        this.setZoom('reset', accountId);
      } else if (lower === 'n' && !input.shift) {
        sendAccel({ type: 'new-account' });
      } else if (input.key === ',' && !input.shift) {
        sendAccel({ type: 'open-settings' });
      }
    });
  }

  private configurePopupRouting(wc: Electron.WebContents, partition: string): void {
    wc.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('mailto:') || url.startsWith('tel:')) {
        void shell.openExternal(url);
        return { action: 'deny' };
      }
      const isAuthLike = /oauth|login|signin|auth|accounts\.google|facebook|appleid|weixin|dingtalk|feishu/i.test(
        url
      );
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: isAuthLike ? 540 : 1120,
          height: isAuthLike ? 720 : 780,
          autoHideMenuBar: true,
          parent: this.mainWindow,
          webPreferences: {
            partition,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    });

    wc.on('did-create-window', (popupWindow) => {
      popupWindow.setMenuBarVisibility(false);
      const popWc = popupWindow.webContents;
      popWc.setUserAgent(cleanUserAgent(popWc.getUserAgent()));
      this.configurePopupRouting(popWc, partition);
    });
  }

  private async ensureView(account: Account): Promise<WebContentsView> {
    const existing = this.views.get(account.id);
    if (existing) return existing;

    const partition = this.getPartition(account.id);
    this.ensureDownloadListener(account.id);
    await this.applyProxyForAccount(account);

    const view = new WebContentsView({
      webPreferences: {
        partition,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: true,
      },
    });

    const wc = view.webContents;
    wc.setUserAgent(cleanUserAgent(wc.getUserAgent()));
    wc.setAudioMuted(account.muted);
    wc.setZoomFactor(account.zoomFactor || 1);

    this.configurePopupRouting(wc, partition);
    this.attachInputShortcuts(wc, account.id);

    const rt = this.getOrInitRuntime(account);
    rt.status = 'loading';
    rt.errorMessage = undefined;
    rt.lastActiveAt = Date.now();

    const syncNav = () => {
      if (wc.isDestroyed()) return;
      const current = this.runtime.get(account.id);
      if (!current) return;
      current.currentUrl = wc.getURL() || current.currentUrl;
      current.canGoBack = wc.navigationHistory.canGoBack();
      current.canGoForward = wc.navigationHistory.canGoForward();
      this.emitSnapshot();
    };

    wc.on('did-start-loading', () => {
      const current = this.runtime.get(account.id);
      if (!current) return;
      current.status = 'loading';
      current.errorMessage = undefined;
      this.emitSnapshot();
    });

    wc.on('did-stop-loading', () => {
      const current = this.runtime.get(account.id);
      if (!current) return;
      if (current.status !== 'error') {
        current.status = 'active';
      }
      wc.setZoomFactor(this.store.getAccount(account.id)?.zoomFactor || 1);
      syncNav();
    });

    wc.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      // -3 is ERR_ABORTED (e.g. redirect or user cancelled navigation)
      if (!isMainFrame || errorCode === -3) return;
      const current = this.runtime.get(account.id);
      if (!current) return;
      current.status = 'error';
      current.errorMessage = `${errorDescription} (${errorCode}) · ${validatedURL}`;
      this.emitSnapshot();
    });

    wc.on('did-navigate', () => syncNav());
    wc.on('did-navigate-in-page', () => syncNav());

    wc.on('page-title-updated', (_event, title) => {
      const current = this.runtime.get(account.id);
      if (!current) return;
      const changed = current.pageTitle !== title;
      current.pageTitle = title;
      if (
        changed &&
        !this.isAccountVisible(account.id) &&
        !this.store.getSettings().muteNotifications
      ) {
        current.hasUnread = true;
      }
      this.emitSnapshot();
    });

    wc.on('focus', () => {
      const split = this.store.getSplit();
      if (split.enabled) {
        if (split.primaryId === account.id && split.focusedPane !== 'primary') {
          this.store.updateSplit({ focusedPane: 'primary' });
          this.emitSnapshot();
        } else if (split.secondaryId === account.id && split.focusedPane !== 'secondary') {
          this.store.updateSplit({ focusedPane: 'secondary' });
          this.emitSnapshot();
        }
      }
    });

    wc.on('found-in-page', (_event, result) => {
      if (!this.mainWindow.isDestroyed()) {
        this.mainWindow.webContents.send('find:result', {
          activeMatchOrdinal: result.activeMatchOrdinal,
          matches: result.matches,
        });
      }
    });

    view.setVisible(false);
    this.mainWindow.contentView.addChildView(view);
    this.views.set(account.id, view);

    void wc.loadURL(normalizeUrl(account.url));
    this.emitSnapshot();
    return view;
  }

  public syncLayout(): void {
    const visibleIds = new Set(this.getVisibleIds());
    const split = this.store.getSplit();
    const { x, y, width, height } = this.stageBounds;
    const canShow = !this.overlayVisible && width > 40 && height > 40;

    for (const [id, view] of this.views.entries()) {
      if (!canShow || !visibleIds.has(id)) {
        view.setVisible(false);
        continue;
      }

      if (split.enabled && split.primaryId && split.secondaryId && split.primaryId !== split.secondaryId) {
        const dividerGap = 8;
        const leftWidth = Math.max(160, Math.floor((width - dividerGap) * split.ratio));
        const rightWidth = Math.max(160, width - dividerGap - leftWidth);
        if (id === split.primaryId) {
          view.setBounds({ x, y, width: leftWidth, height });
        } else {
          view.setBounds({ x: x + leftWidth + dividerGap, y, width: rightWidth, height });
        }
      } else {
        view.setBounds({ x, y, width, height });
      }
      view.setVisible(true);
    }
  }

  public setStageBounds(bounds: StageBounds): void {
    this.stageBounds = {
      x: Math.round(bounds.x),
      y: Math.round(bounds.y),
      width: Math.round(bounds.width),
      height: Math.round(bounds.height),
    };
    this.syncLayout();
  }

  public setOverlayVisible(visible: boolean): void {
    this.overlayVisible = visible;
    this.syncLayout();
  }

  public async activateAccount(id: string, pane?: 'primary' | 'secondary'): Promise<void> {
    const account = this.store.getAccount(id);
    if (!account) return;

    const split = this.store.getSplit();
    if (pane === 'secondary') {
      const primaryId = split.primaryId && split.primaryId !== id ? split.primaryId : this.store.getAll().activeAccountId;
      this.store.updateSplit({
        enabled: true,
        primaryId: primaryId && primaryId !== id ? primaryId : id,
        secondaryId: id,
        focusedPane: 'secondary',
      });
    } else if (split.enabled) {
      if (split.secondaryId === id) {
        this.store.updateSplit({ focusedPane: 'secondary' });
      } else {
        this.store.updateSplit({ primaryId: id, focusedPane: 'primary' });
      }
      this.store.setActiveAccountId(id);
    } else {
      this.store.setActiveAccountId(id);
      this.store.updateSplit({ primaryId: id });
    }

    const rt = this.getOrInitRuntime(account);
    rt.hasUnread = false;
    rt.lastActiveAt = Date.now();

    await this.ensureView(account);
    this.syncLayout();
    this.emitSnapshot();
  }

  public async setSplitEnabled(enabled: boolean, secondaryId?: string | null): Promise<void> {
    const accounts = this.store.getAccounts();
    const currentActive = this.store.getAll().activeAccountId ?? accounts[0]?.id ?? null;
    if (!enabled) {
      this.store.updateSplit({ enabled: false, focusedPane: 'primary' });
      this.syncLayout();
      this.emitSnapshot();
      return;
    }

    const primaryId = this.store.getSplit().primaryId ?? currentActive;
    const candidateSecondary =
      secondaryId && secondaryId !== primaryId
        ? secondaryId
        : this.store.getSplit().secondaryId && this.store.getSplit().secondaryId !== primaryId
          ? this.store.getSplit().secondaryId
          : accounts.find((a) => a.id !== primaryId)?.id ?? null;

    if (!primaryId || !candidateSecondary) {
      this.store.updateSplit({ enabled: false });
      this.emitSnapshot();
      return;
    }

    this.store.updateSplit({
      enabled: true,
      primaryId,
      secondaryId: candidateSecondary,
      focusedPane: 'primary',
    });

    const primaryAcct = this.store.getAccount(primaryId);
    const secondaryAcct = this.store.getAccount(candidateSecondary);
    if (primaryAcct) await this.ensureView(primaryAcct);
    if (secondaryAcct) await this.ensureView(secondaryAcct);
    this.syncLayout();
    this.emitSnapshot();
  }

  public async setFocusedPane(pane: 'primary' | 'secondary'): Promise<void> {
    this.store.updateSplit({ focusedPane: pane });
    const focusedId = this.getFocusedAccountId();
    if (focusedId) {
      const rt = this.runtime.get(focusedId);
      if (rt) {
        rt.hasUnread = false;
        rt.lastActiveAt = Date.now();
      }
    }
    this.emitSnapshot();
  }

  public async setSplitRatio(ratio: number): Promise<void> {
    this.store.updateSplit({ ratio });
    this.syncLayout();
    this.emitSnapshot();
  }

  public hibernateAccount(id: string): void {
    const view = this.views.get(id);
    if (view) {
      try {
        this.mainWindow.contentView.removeChildView(view);
        if (!view.webContents.isDestroyed()) {
          view.webContents.close();
        }
      } catch {
        // Ignore cleanup errors during shutdown
      }
      this.views.delete(id);
    }

    const account = this.store.getAccount(id);
    if (account) {
      const rt = this.getOrInitRuntime(account);
      rt.status = 'sleeping';
      rt.canGoBack = false;
      rt.canGoForward = false;
      rt.errorMessage = undefined;
    }

    // If hibernated account was visible in split, collapse split cleanly
    const split = this.store.getSplit();
    if (split.enabled && (split.primaryId === id || split.secondaryId === id)) {
      const survivor = split.primaryId === id ? split.secondaryId : split.primaryId;
      this.store.updateSplit({ enabled: false, focusedPane: 'primary' });
      if (survivor) {
        this.store.setActiveAccountId(survivor);
      }
    }

    this.syncLayout();
    this.emitSnapshot();
  }

  public hibernateInactive(): void {
    const visible = new Set(this.getVisibleIds());
    for (const acct of this.store.getAccounts()) {
      if (!visible.has(acct.id) && !acct.pinned && this.views.has(acct.id)) {
        this.hibernateAccount(acct.id);
      }
    }
  }

  private runAutoHibernate(): void {
    const minutes = this.store.getSettings().autoHibernateMinutes;
    if (!minutes || minutes <= 0) return;
    const cutoff = Date.now() - minutes * 60_000;
    const visible = new Set(this.getVisibleIds());
    for (const acct of this.store.getAccounts()) {
      if (visible.has(acct.id) || acct.pinned || !this.views.has(acct.id)) continue;
      const rt = this.runtime.get(acct.id);
      if (rt && rt.lastActiveAt < cutoff) {
        this.hibernateAccount(acct.id);
      }
    }
  }

  public async clearAccountSession(id: string): Promise<void> {
    const account = this.store.getAccount(id);
    if (!account) return;
    const ses = session.fromPartition(this.getPartition(id));
    await ses.clearStorageData();
    await ses.clearCache();
    const view = this.views.get(id);
    if (view && !view.webContents.isDestroyed()) {
      void view.webContents.loadURL(normalizeUrl(account.url));
    }
    this.emitSnapshot();
  }

  public async createAccount(draft: AccountDraft): Promise<Account> {
    const account = this.store.createAccount({
      ...draft,
      url: normalizeUrl(draft.url),
    });
    this.runtime.set(account.id, this.createDefaultRuntime(account));
    await this.activateAccount(account.id);
    return account;
  }

  public async updateAccount(id: string, patch: Partial<Account>): Promise<void> {
    const prev = this.store.getAccount(id);
    const nextPatch = patch.url ? { ...patch, url: normalizeUrl(patch.url) } : patch;
    const updated = this.store.updateAccount(id, nextPatch);
    if (!updated || !prev) return;

    const view = this.views.get(id);
    if (view && !view.webContents.isDestroyed()) {
      if (prev.proxyUrl !== updated.proxyUrl) {
        await this.applyProxyForAccount(updated);
      }
      if (prev.muted !== updated.muted) {
        view.webContents.setAudioMuted(updated.muted);
      }
      if (prev.zoomFactor !== updated.zoomFactor) {
        view.webContents.setZoomFactor(updated.zoomFactor || 1);
      }
      if (prev.url !== updated.url) {
        void view.webContents.loadURL(updated.url);
      }
    }
    this.emitSnapshot();
  }

  public deleteAccount(id: string): void {
    this.hibernateAccount(id);
    this.runtime.delete(id);
    this.store.deleteAccount(id);
    const nextActive = this.store.getAll().activeAccountId;
    if (nextActive) {
      void this.activateAccount(nextActive);
    } else {
      this.syncLayout();
      this.emitSnapshot();
    }
  }

  public reorderAccounts(orderedIds: string[]): void {
    this.store.reorderAccounts(orderedIds);
    this.emitSnapshot();
  }

  private resolveTargetView(accountId?: string): { id: string; view: WebContentsView } | null {
    const targetId = accountId ?? this.getFocusedAccountId();
    if (!targetId) return null;
    const view = this.views.get(targetId);
    if (!view || view.webContents.isDestroyed()) return null;
    return { id: targetId, view };
  }

  public goBack(accountId?: string): void {
    const target = this.resolveTargetView(accountId);
    if (target && target.view.webContents.navigationHistory.canGoBack()) {
      target.view.webContents.navigationHistory.goBack();
    }
  }

  public goForward(accountId?: string): void {
    const target = this.resolveTargetView(accountId);
    if (target && target.view.webContents.navigationHistory.canGoForward()) {
      target.view.webContents.navigationHistory.goForward();
    }
  }

  public reload(accountId?: string, ignoreCache = false): void {
    const target = this.resolveTargetView(accountId);
    if (!target) {
      const targetId = accountId ?? this.getFocusedAccountId();
      if (targetId) void this.activateAccount(targetId);
      return;
    }
    if (ignoreCache) {
      target.view.webContents.reloadIgnoringCache();
    } else {
      target.view.webContents.reload();
    }
  }

  public navigate(url: string, accountId?: string): void {
    const targetId = accountId ?? this.getFocusedAccountId();
    if (!targetId) return;
    const normalized = normalizeUrl(url);
    const view = this.views.get(targetId);
    if (view && !view.webContents.isDestroyed()) {
      void view.webContents.loadURL(normalized);
    } else {
      this.store.updateAccount(targetId, { url: normalized });
      void this.activateAccount(targetId);
    }
  }

  public setZoom(mode: 'in' | 'out' | 'reset', accountId?: string): void {
    const targetId = accountId ?? this.getFocusedAccountId();
    if (!targetId) return;
    const account = this.store.getAccount(targetId);
    if (!account) return;

    const current = account.zoomFactor || 1;
    const next =
      mode === 'reset'
        ? 1
        : mode === 'in'
          ? Math.min(2.0, Math.round((current + 0.1) * 10) / 10)
          : Math.max(0.5, Math.round((current - 0.1) * 10) / 10);

    this.store.updateAccount(targetId, { zoomFactor: next });
    const view = this.views.get(targetId);
    if (view && !view.webContents.isDestroyed()) {
      view.webContents.setZoomFactor(next);
    }
    this.emitSnapshot();
  }

  public toggleMute(accountId?: string): void {
    const targetId = accountId ?? this.getFocusedAccountId();
    if (!targetId) return;
    const account = this.store.getAccount(targetId);
    if (!account) return;
    const nextMuted = !account.muted;
    this.store.updateAccount(targetId, { muted: nextMuted });
    const view = this.views.get(targetId);
    if (view && !view.webContents.isDestroyed()) {
      view.webContents.setAudioMuted(nextMuted);
    }
    this.emitSnapshot();
  }

  public openDevTools(accountId?: string): void {
    const target = this.resolveTargetView(accountId);
    if (target) {
      target.view.webContents.openDevTools({ mode: 'detach' });
    }
  }

  public findInPage(text: string, options?: { forward?: boolean; findNext?: boolean }): void {
    const target = this.resolveTargetView();
    if (!target) return;
    if (!text) {
      target.view.webContents.stopFindInPage('clearSelection');
      return;
    }
    target.view.webContents.findInPage(text, {
      forward: options?.forward ?? true,
      findNext: options?.findNext ?? false,
    });
  }

  public stopFindInPage(): void {
    for (const view of this.views.values()) {
      if (!view.webContents.isDestroyed()) {
        view.webContents.stopFindInPage('clearSelection');
      }
    }
  }

  public async applyGlobalSettings(prevSettings: AppSettings, nextSettings: AppSettings): Promise<void> {
    if (prevSettings.globalProxyUrl !== nextSettings.globalProxyUrl) {
      for (const acct of this.store.getAccounts()) {
        if (!acct.proxyUrl.trim() && this.views.has(acct.id)) {
          await this.applyProxyForAccount(acct);
        }
      }
    }
    this.emitSnapshot();
  }

  public getSnapshot(): AppSnapshot {
    const all = this.store.getAll();
    const runtimeObj: Record<string, AccountRuntimeState> = {};
    for (const acct of all.accounts) {
      runtimeObj[acct.id] = this.getOrInitRuntime(acct);
    }
    const resolvedTheme: 'light' | 'dark' =
      all.settings.theme === 'system'
        ? nativeTheme.shouldUseDarkColors
          ? 'dark'
          : 'light'
        : all.settings.theme;

    return {
      accounts: all.accounts,
      runtime: runtimeObj,
      settings: all.settings,
      activeAccountId: all.activeAccountId,
      split: all.split,
      resolvedTheme,
      isMaximized: !this.mainWindow.isDestroyed() && this.mainWindow.isMaximized(),
      appVersion: app.getVersion(),
    };
  }

  public emitSnapshot(): void {
    if (!this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('app:snapshot', this.getSnapshot());
    }
    this.onStateChanged?.();
  }

  public dispose(): void {
    if (this.hibernateTimer) {
      clearInterval(this.hibernateTimer);
      this.hibernateTimer = null;
    }
    for (const view of this.views.values()) {
      try {
        if (!view.webContents.isDestroyed()) {
          view.webContents.close();
        }
      } catch {
        // Ignore shutdown errors
      }
    }
    this.views.clear();
  }
}
