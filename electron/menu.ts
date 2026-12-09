import { BrowserWindow, Menu, clipboard, dialog } from 'electron';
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
  const runtime = viewManager.getSnapshot().runtime[accountId];
  const split = store.getSplit();
  const isSleeping = !runtime || runtime.status === 'sleeping';
  const isSecondary = split.enabled && split.secondaryId === accountId;

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: isSecondary ? '关闭右侧分屏' : '在右侧分屏打开',
      enabled: store.getAccounts().length > 1,
      click: () => {
        if (isSecondary) {
          void viewManager.setSplitEnabled(false);
        } else {
          void viewManager.setSplitEnabled(true, accountId);
        }
      },
    },
    { type: 'separator' },
    {
      label: '刷新页面',
      click: () => viewManager.reload(accountId, false),
    },
    {
      label: '强制刷新（忽略缓存）',
      click: () => viewManager.reload(accountId, true),
    },
    {
      label: account.muted ? '取消静音' : '静音此账号',
      click: () => viewManager.toggleMute(accountId),
    },
    {
      label: account.pinned ? '取消防休眠置顶' : '置顶防休眠',
      click: () => void viewManager.updateAccount(accountId, { pinned: !account.pinned }),
    },
    {
      label: isSleeping ? '唤醒账号' : '休眠释放内存',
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
      label: '编辑账号设置…',
      click: () => {
        mainWindow.webContents.send('context:action', {
          action: 'edit',
          accountId,
        });
      },
    },
    {
      label: '复制备注 / 账号信息',
      enabled: Boolean(account.note),
      click: () => {
        if (account.note) clipboard.writeText(account.note);
      },
    },
    {
      label: '打开开发者工具',
      enabled: !isSleeping,
      click: () => viewManager.openDevTools(accountId),
    },
    { type: 'separator' },
    {
      label: '清除此账号登录缓存…',
      click: async () => {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          buttons: ['取消', '确认清除'],
          defaultId: 0,
          cancelId: 0,
          title: '清除登录缓存',
          message: `确定要清除「${account.name}」的 Cookie 与本地缓存吗？`,
          detail: '清除后需要重新登录该 Muse 账号，不影响其他账号。',
        });
        if (res.response === 1) {
          await viewManager.clearAccountSession(accountId);
        }
      },
    },
    {
      label: '删除账号…',
      click: async () => {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          buttons: ['取消', '删除'],
          defaultId: 0,
          cancelId: 0,
          title: '删除账号',
          message: `确定要删除「${account.name}」吗？`,
          detail: '此操作将从列表移除该账号并关闭其页面实例。',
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

export function buildTrayMenu(
  mainWindow: BrowserWindow,
  store: ConfigStore,
  viewManager: ViewManager,
  onQuit: () => void
): Menu {
  const accounts = store.getAccounts();
  const activeId = store.getAll().activeAccountId;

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
      label: '显示 MuseDesk 主窗口',
      click: () => {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      },
    },
    { type: 'separator' },
    ...(accountItems.length > 0
      ? accountItems
      : [{ label: '暂无账号', enabled: false }]),
    { type: 'separator' },
    {
      label: '休眠所有后台账号',
      click: () => viewManager.hibernateInactive(),
    },
    {
      label: '检查更新…',
      click: () => {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('context:action', { action: 'check-updates' });
      },
    },
    {
      label: '退出 MuseDesk',
      click: onQuit,
    },
  ]);
}
