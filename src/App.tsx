import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { CommandPalette } from './components/CommandPalette';
import { DownloadBar } from './components/DownloadBar';
import { FindBar } from './components/FindBar';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { StagePlaceholder } from './components/StagePlaceholder';
import { TitleBar } from './components/TitleBar';
import type {
  AcceleratorCommand,
  Account,
  AccountDraft,
  AppSettings,
  AppSnapshot,
  DownloadItem,
  ThemeMode,
  UpdateState,
} from './types';

export const App: React.FC = () => {
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findMatchInfo, setFindMatchInfo] = useState({ activeMatchOrdinal: 0, matches: 0 });

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [updateState, setUpdateState] = useState<UpdateState>({
    status: 'idle',
    currentVersion: '1.0.1',
    canAutoInstall: false,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const snapshotRef = useRef<AppSnapshot | null>(null);
  snapshotRef.current = snapshot;

  // Apply resolved theme attribute to root element
  useEffect(() => {
    if (!snapshot) return;
    document.documentElement.setAttribute('data-theme', snapshot.resolvedTheme);
  }, [snapshot?.resolvedTheme]);

  // Toggle native WebContentsView visibility when any modal overlay is open
  useEffect(() => {
    const hasOverlay = accountModalOpen || settingsModalOpen || commandPaletteOpen;
    window.museDesk.setOverlayVisible(hasOverlay);
  }, [accountModalOpen, settingsModalOpen, commandPaletteOpen]);

  const handleAccelerator = useCallback((cmd: AcceleratorCommand) => {
    const snap = snapshotRef.current;
    if (!snap) return;

    switch (cmd.type) {
      case 'switch-index': {
        const target = snap.accounts[cmd.index];
        if (target) void window.museDesk.activateAccount(target.id);
        break;
      }
      case 'cycle-account': {
        if (snap.accounts.length < 2) break;
        const currentIdx = snap.accounts.findIndex((a) => a.id === snap.activeAccountId);
        const base = currentIdx === -1 ? 0 : currentIdx;
        const nextIdx =
          (base + cmd.delta + snap.accounts.length) % snap.accounts.length;
        void window.museDesk.activateAccount(snap.accounts[nextIdx].id);
        break;
      }
      case 'command-palette':
        setCommandPaletteOpen((v) => !v);
        break;
      case 'find':
        setFindOpen((v) => !v);
        break;
      case 'toggle-split': {
        if (snap.split.enabled) {
          void window.museDesk.setSplitEnabled(false);
        } else if (snap.accounts.length >= 2) {
          const other = snap.accounts.find((a) => a.id !== snap.activeAccountId);
          if (other) void window.museDesk.setSplitEnabled(true, other.id);
        }
        break;
      }
      case 'reload':
        window.museDesk.reload(undefined, false);
        break;
      case 'zoom':
        window.museDesk.setZoom(cmd.mode);
        break;
      case 'new-account':
        setEditingAccount(null);
        setAccountModalOpen(true);
        break;
      case 'open-settings':
        setSettingsModalOpen(true);
        break;
    }
  }, []);

  // Subscribe to Electron IPC events
  useEffect(() => {
    void window.museDesk.getInitialSnapshot().then((initial) => {
      setSnapshot(initial);
    });
    void window.museDesk.getUpdateState().then((state) => {
      setUpdateState(state);
    });

    const unsubSnapshot = window.museDesk.onSnapshot((next) => setSnapshot(next));
    const unsubUpdate = window.museDesk.onUpdateState((next) => setUpdateState(next));
    const unsubDownload = window.museDesk.onDownloadUpdated((item) => {
      setDownloads((prev) => {
        const exists = prev.some((d) => d.id === item.id);
        return exists
          ? prev.map((d) => (d.id === item.id ? item : d))
          : [item, ...prev];
      });
      setDownloadsOpen(true);
    });
    const unsubAccel = window.museDesk.onAccelerator((cmd) => handleAccelerator(cmd));
    const unsubContext = window.museDesk.onContextAction((evt) => {
      const snap = snapshotRef.current;
      if (evt.action === 'edit' && evt.accountId && snap) {
        const acct = snap.accounts.find((a) => a.id === evt.accountId) ?? null;
        setEditingAccount(acct);
        setAccountModalOpen(true);
      } else if (evt.action === 'new-account') {
        setEditingAccount(null);
        setAccountModalOpen(true);
      } else if (evt.action === 'open-settings') {
        setSettingsModalOpen(true);
      } else if (evt.action === 'check-updates') {
        setSettingsModalOpen(true);
        void window.museDesk.checkForUpdates();
      }
    });
    const unsubFind = window.museDesk.onFindResult((res) => setFindMatchInfo(res));

    return () => {
      unsubSnapshot();
      unsubUpdate();
      unsubDownload();
      unsubAccel();
      unsubContext();
      unsubFind();
    };
  }, [handleAccelerator]);

  // Renderer-level keyboard shortcuts (for when focus is inside the shell UI)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isCtrl = (e.ctrlKey || e.metaKey) && !e.altKey;
      if (!isCtrl) return;

      if (/^[1-9]$/.test(e.key) && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'switch-index', index: Number(e.key) - 1 });
        return;
      }

      const lower = e.key.toLowerCase();
      if (e.key === 'Tab') {
        e.preventDefault();
        handleAccelerator({ type: 'cycle-account', delta: e.shiftKey ? -1 : 1 });
      } else if (lower === 'k' && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'command-palette' });
      } else if (lower === 'f' && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'find' });
      } else if (e.key === '\\' && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'toggle-split' });
      } else if (lower === 'r' && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'reload' });
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        handleAccelerator({ type: 'zoom', mode: 'in' });
      } else if (e.key === '-') {
        e.preventDefault();
        handleAccelerator({ type: 'zoom', mode: 'out' });
      } else if (e.key === '0' && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'zoom', mode: 'reset' });
      } else if (lower === 'n' && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'new-account' });
      } else if (e.key === ',' && !e.shiftKey) {
        e.preventDefault();
        handleAccelerator({ type: 'open-settings' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAccelerator]);

  // Sync Stage bounds precisely with Electron WebContentsView
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const sendBounds = () => {
      const rect = el.getBoundingClientRect();
      window.museDesk.setStageBounds({
        x: rect.left + 1,
        y: rect.top + 1,
        width: Math.max(0, rect.width - 2),
        height: Math.max(0, rect.height - 2),
      });
    };

    sendBounds();
    const ro = new ResizeObserver(sendBounds);
    ro.observe(el);
    window.addEventListener('resize', sendBounds);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sendBounds);
    };
  }, [snapshot !== null, findOpen, downloadsOpen, downloads.length, snapshot?.settings.sidebarCollapsed]);

  const focusedAccount = useMemo(() => {
    if (!snapshot) return null;
    const focusedId = snapshot.split.enabled
      ? snapshot.split.focusedPane === 'secondary' && snapshot.split.secondaryId
        ? snapshot.split.secondaryId
        : snapshot.split.primaryId
      : snapshot.activeAccountId;
    return snapshot.accounts.find((a) => a.id === focusedId) ?? null;
  }, [snapshot]);

  const focusedRuntime =
    focusedAccount && snapshot ? snapshot.runtime[focusedAccount.id] ?? null : null;

  if (!snapshot) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[var(--bg-shell)] text-[var(--text-muted)] text-[13px]">
        正在初始化 MuseDesk…
      </div>
    );
  }

  const cycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const idx = order.indexOf(snapshot.settings.theme);
    const next = order[(idx + 1) % order.length];
    void window.museDesk.updateSettings({ theme: next });
  };

  const handleSaveAccount = async (draft: AccountDraft, editingId?: string) => {
    if (editingId) {
      await window.museDesk.updateAccount(editingId, draft);
    } else {
      await window.museDesk.createAccount(draft);
    }
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) =>
    window.museDesk.updateSettings(patch);

  return (
    <div className="h-screen w-screen flex flex-col bg-[var(--bg-shell)] text-[var(--text-primary)] overflow-hidden">
      <TitleBar
        accounts={snapshot.accounts}
        focusedAccount={focusedAccount}
        focusedRuntime={focusedRuntime}
        sidebarCollapsed={snapshot.settings.sidebarCollapsed}
        split={snapshot.split}
        isMaximized={snapshot.isMaximized}
        hasDownloads={downloads.length > 0}
        downloadsOpen={downloadsOpen}
        findOpen={findOpen}
        onToggleSidebar={() =>
          void window.museDesk.updateSettings({
            sidebarCollapsed: !snapshot.settings.sidebarCollapsed,
          })
        }
        onToggleFind={() => setFindOpen((v) => !v)}
        onToggleDownloads={() => setDownloadsOpen((v) => !v)}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onToggleSplit={(secondaryId) =>
          void window.museDesk.setSplitEnabled(!snapshot.split.enabled, secondaryId)
        }
      />

      <div className="flex-1 min-h-0 flex pr-3 pb-3 gap-1">
        <Sidebar
          accounts={snapshot.accounts}
          runtime={snapshot.runtime}
          activeAccountId={snapshot.activeAccountId}
          split={snapshot.split}
          collapsed={snapshot.settings.sidebarCollapsed}
          theme={snapshot.settings.theme}
          hasUpdateAvailable={
            updateState.status === 'available' || updateState.status === 'downloaded'
          }
          onSelectAccount={(id) => void window.museDesk.activateAccount(id)}
          onReorderAccounts={(orderedIds) => void window.museDesk.reorderAccounts(orderedIds)}
          onAddAccount={() => {
            setEditingAccount(null);
            setAccountModalOpen(true);
          }}
          onCycleTheme={cycleTheme}
          onOpenSettings={() => setSettingsModalOpen(true)}
        />

        <main className="flex-1 min-w-0 min-h-0 flex flex-col">
          <FindBar
            open={findOpen}
            matchInfo={findMatchInfo}
            onClose={() => setFindOpen(false)}
          />

          <StagePlaceholder
            accounts={snapshot.accounts}
            activeAccount={focusedAccount}
            activeRuntime={focusedRuntime}
            split={snapshot.split}
            stageRef={stageRef}
            onAddAccount={() => {
              setEditingAccount(null);
              setAccountModalOpen(true);
            }}
            onRetry={(accountId) => window.museDesk.reload(accountId, false)}
            onUpdateSplitRatio={(ratio) => void window.museDesk.setSplitRatio(ratio)}
          />

          <DownloadBar
            open={downloadsOpen}
            downloads={downloads}
            accounts={snapshot.accounts}
            onClose={() => setDownloadsOpen(false)}
            onClearCompleted={() =>
              setDownloads((prev) => prev.filter((d) => d.state === 'progressing'))
            }
          />
        </main>
      </div>

      <AccountModal
        open={accountModalOpen}
        editingAccount={editingAccount}
        defaultUrl={snapshot.settings.defaultUrl}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveAccount}
      />

      <SettingsModal
        open={settingsModalOpen}
        settings={snapshot.settings}
        appVersion={snapshot.appVersion}
        updateState={updateState}
        onClose={() => setSettingsModalOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onHibernateInactive={() => window.museDesk.hibernateInactive()}
        onCheckUpdates={async () => {
          await window.museDesk.checkForUpdates();
        }}
        onDownloadUpdate={() => window.museDesk.downloadUpdate()}
        onInstallUpdate={() => window.museDesk.installUpdate()}
      />

      <CommandPalette
        open={commandPaletteOpen}
        accounts={snapshot.accounts}
        split={snapshot.split}
        onClose={() => setCommandPaletteOpen(false)}
        onSelectAccount={(id) => void window.museDesk.activateAccount(id)}
        onOpenInSplit={(id) => void window.museDesk.setSplitEnabled(true, id)}
        onAddAccount={() => {
          setEditingAccount(null);
          setAccountModalOpen(true);
        }}
        onHibernateInactive={() => void window.museDesk.hibernateInactive()}
        onCycleTheme={cycleTheme}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onCheckUpdates={() => {
          setSettingsModalOpen(true);
          void window.museDesk.checkForUpdates();
        }}
      />
    </div>
  );
};

export default App;
