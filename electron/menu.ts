import {
  BrowserWindow,
  Menu,
  app,
  clipboard,
  dialog,
  shell,
} from 'electron';
import type { ResolvedLanguage } from '../src/types';
import { resolveLanguage, tr } from './i18n';
import type { ConfigStore } from './store';
import type { ViewManager } from './viewManager';

export function showAccountContextMenu(
  mainWindow: BrowserWindow,
  store: ConfigStore,
  viewManager: ViewManager,
  accountId: string
): void {
  const account = store.getAccount(accountId);
  if (!account) return;
  const lang = resolveLanguage(store.getSettings().language, app.getLocale());
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const runtime = viewManager.getSnapshot().runtime[accountId];
  const split = store.getSplit();
  const isSleeping = !runtime || runtime.status === 'sleeping';
  const isSecondary = split.enabled && split.secondaryId === accountId;

  const setCooldown = (minutes: number | null, label?: string) => {
    void viewManager.setAccountCooldown(accountId, minutes, label);
  };

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: isSecondary
        ? t('关闭右侧分屏', 'Close Right Split Pane')
        : t('在右侧分屏打开', 'Open in Right Split'),
      enabled: store.getAccounts().length > 1,
      click: () => {
        if (isSecondary) {
          void viewManager.setSplitEnabled(false);
        } else {
          void viewManager.setSplitEnabled(true, accountId);
        }
      },
    },
    {
      label: t('在独立窗口打开（副屏）', 'Pop Out in New Window'),
      click: () => void viewManager.popOutAccount(accountId),
    },
    {
      label: t('新建子标签页 (Ctrl+T)', 'New Sub-Tab'),
      click: () => void viewManager.createTab(accountId),
    },
    { type: 'separator' },
    {
      label: t('刷新页面', 'Reload Page'),
      click: () => viewManager.reload(accountId, false),
    },
    {
      label: t('强制刷新（忽略缓存）', 'Force Reload (Ignore Cache)'),
      click: () => viewManager.reload(accountId, true),
    },
    {
      label: account.muted
        ? t('取消静音', 'Unmute Account')
        : t('静音此账号', 'Mute Account'),
      click: () => viewManager.toggleMute(accountId),
    },
    {
      label: account.pinned
        ? t('取消防休眠置顶', 'Unpin Account')
        : t('置顶防休眠', 'Pin (Prevent Hibernation)'),
      click: () => void viewManager.updateAccount(accountId, { pinned: !account.pinned }),
    },
    {
      label: t('额度冷却倒计时', 'Cooldown Reminder'),
      submenu: [
        {
          label: t('30 分钟后提醒', 'In 30 minutes'),
          click: () => setCooldown(30, t('30 分钟冷却', '30 min cooldown')),
        },
        {
          label: t('1 小时后提醒', 'In 1 hour'),
          click: () => setCooldown(60, t('1 小时冷却', '1 hr cooldown')),
        },
        {
          label: t('3 小时后提醒', 'In 3 hours'),
          click: () => setCooldown(180, t('3 小时冷却', '3 hr cooldown')),
        },
        {
          label: t('5 小时后提醒', 'In 5 hours'),
          click: () => setCooldown(300, t('5 小时冷却', '5 hr cooldown')),
        },
        { type: 'separator' },
        {
          label: t('清除倒计时', 'Clear Timer'),
          enabled: Boolean(account.cooldownUntil),
          click: () => setCooldown(null),
        },
      ],
    },
    {
      label: isSleeping
        ? t('唤醒账号', 'Wake Account')
        : t('休眠释放内存', 'Hibernate Account'),
      click: () => {
        if (isSleeping) {
          void viewManager.activateAccount(accountId);
        } else {
          viewManager.hibernateAccount(accountId);
        }
      },
    },
    { type: 'separator' },
    {
      label: t('从当前页面同步形象与名称', 'Sync Avatar & Name from Page'),
      enabled: !isSleeping,
      click: () => void viewManager.syncAccountProfile(accountId, true),
    },
    {
      label: t('编辑账号设置…', 'Edit Account…'),
      click: () => {
        mainWindow.webContents.send('context:action', {
          action: 'edit',
          accountId,
        });
      },
    },
    {
      label: t('复制备注 / 账号信息', 'Copy Note'),
      enabled: Boolean(account.note),
      click: () => {
        if (account.note) clipboard.writeText(account.note);
      },
    },
    {
      label: t('打开开发者工具', 'Open DevTools'),
      enabled: !isSleeping,
      click: () => viewManager.openDevTools(accountId),
    },
    { type: 'separator' },
    {
      label: t('清除此账号登录缓存…', 'Clear Session Data…'),
      click: async () => {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          buttons: [t('取消', 'Cancel'), t('确认清除', 'Clear Data')],
          defaultId: 0,
          cancelId: 0,
          title: t('清除登录缓存', 'Clear Session Data'),
          message: t(
            `确定要清除「${account.name}」的 Cookie 与本地缓存吗？`,
            `Clear cookies and local storage for "${account.name}"?`
          ),
          detail: t(
            '清除后需要重新登录该 Muse 账号，不影响其他账号。',
            'You will need to sign in again for this account. Other accounts are unaffected.'
          ),
        });
        if (res.response === 1) {
          await viewManager.clearAccountSession(accountId);
        }
      },
    },
    {
      label: t('删除账号…', 'Delete Account…'),
      click: async () => {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          buttons: [t('取消', 'Cancel'), t('删除', 'Delete')],
          defaultId: 0,
          cancelId: 0,
          title: t('删除账号', 'Delete Account'),
          message: t(
            `确定要删除「${account.name}」吗？`,
            `Are you sure you want to delete "${account.name}"?`
          ),
          detail: t(
            '此操作将从列表移除该账号并关闭其页面实例。',
            'This removes the account from the sidebar and closes its active tabs.'
          ),
        });
        if (res.response === 1) {
          viewManager.deleteAccount(accountId);
        }
      },
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  menu.popup({ window: mainWindow });
}

export function showWebContextMenu(
  ownerWindow: BrowserWindow,
  viewManager: ViewManager,
  accountId: string,
  wc: Electron.WebContents,
  params: Electron.ContextMenuParams,
  allowSplitAndSubtab: boolean,
  lang: ResolvedLanguage = 'zh-CN'
): void {
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const items: Electron.MenuItemConstructorOptions[] = [];

  if (params.isEditable) {
    items.push(
      { label: t('撤销', 'Undo'), role: 'undo', enabled: params.editFlags.canUndo },
      { label: t('重做', 'Redo'), role: 'redo', enabled: params.editFlags.canRedo },
      { type: 'separator' },
      { label: t('剪切', 'Cut'), role: 'cut', enabled: params.editFlags.canCut },
      { label: t('复制', 'Copy'), role: 'copy', enabled: params.editFlags.canCopy },
      { label: t('粘贴', 'Paste'), role: 'paste', enabled: params.editFlags.canPaste },
      { label: t('全选', 'Select All'), role: 'selectAll' }
    );
  } else if (params.selectionText) {
    items.push(
      { label: t('复制选中文本', 'Copy'), role: 'copy' },
      { type: 'separator' }
    );
  }

  if (params.linkURL) {
    if (allowSplitAndSubtab) {
      items.push({
        label: t('在当前账号新标签页打开链接', 'Open Link in New Sub-Tab'),
        click: () => void viewManager.createTab(accountId, params.linkURL),
      });
    }
    items.push(
      {
        label: t('在系统默认浏览器中打开链接', 'Open Link in Default Browser'),
        click: () => void shell.openExternal(params.linkURL),
      },
      {
        label: t('复制链接地址', 'Copy Link Address'),
        click: () => clipboard.writeText(params.linkURL),
      },
      { type: 'separator' }
    );
  }

  if (params.mediaType === 'image' && params.srcURL) {
    items.push(
      {
        label: t('复制图片', 'Copy Image'),
        click: () => wc.copyImageAt(params.x, params.y),
      },
      {
        label: t('图片另存为…', 'Save Image As…'),
        click: () => wc.downloadURL(params.srcURL),
      },
      {
        label: t('复制图片地址', 'Copy Image Address'),
        click: () => clipboard.writeText(params.srcURL),
      },
      { type: 'separator' }
    );
  }

  items.push(
    {
      label: t('后退', 'Back'),
      enabled: wc.navigationHistory.canGoBack(),
      click: () => wc.navigationHistory.goBack(),
    },
    {
      label: t('前进', 'Forward'),
      enabled: wc.navigationHistory.canGoForward(),
      click: () => wc.navigationHistory.goForward(),
    },
    {
      label: t('重新加载页面', 'Reload Page'),
      click: () => wc.reload(),
    },
    { type: 'separator' },
    {
      label: t('检查元素', 'Inspect Element'),
      click: () => wc.inspectElement(params.x, params.y),
    }
  );

  const menu = Menu.buildFromTemplate(items);
  menu.popup({ window: ownerWindow });
}

export function buildTrayMenu(
  mainWindow: BrowserWindow,
  store: ConfigStore,
  viewManager: ViewManager,
  onLockApp: () => void,
  onQuit: () => void
): Menu {
  const lang = resolveLanguage(store.getSettings().language, app.getLocale());
  const t = (zh: string, en: string) => tr(lang, zh, en);
  const accounts = store.getAccounts();
  const activeId = store.getAll().activeAccountId;
  const hasPin = Boolean(store.getSettings().pinHash);

  const accountItems: Electron.MenuItemConstructorOptions[] = accounts.map((acct) => ({
    label: acct.name,
    type: 'radio',
    checked: acct.id === activeId,
    click: () => {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      void viewManager.activateAccount(acct.id);
    },
  }));

  return Menu.buildFromTemplate([
    {
      label: t('显示 MuseDesk 主窗口', 'Show MuseDesk'),
      click: () => {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      },
    },
    { type: 'separator' },
    ...(accountItems.length > 0
      ? accountItems
      : [{ label: t('暂无账号', 'No accounts'), enabled: false }]),
    { type: 'separator' },
    {
      label: t('休眠所有后台账号', 'Hibernate Inactive Accounts'),
      click: () => viewManager.hibernateInactive(),
    },
    ...(hasPin
      ? [
          {
            label: t('立即锁定应用', 'Lock App'),
            click: onLockApp,
          },
        ]
      : []),
    {
      label: t('检查更新…', 'Check for Updates…'),
      click: () => {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('context:action', { action: 'check-updates' });
      },
    },
    {
      label: t('退出 MuseDesk', 'Quit MuseDesk'),
      click: onQuit,
    },
  ]);
}
