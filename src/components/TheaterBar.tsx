import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  MessageSquarePlus,
  Play,
  Square,
  Sparkles,
  X,
} from 'lucide-react';
import type { Account, SplitState } from '../types';
import { useI18n } from '../i18n';

interface TheaterBarProps {
  open: boolean;
  accounts: Account[];
  split: SplitState;
  onClose: () => void;
}

type TheaterMode = 'debate' | 'critique' | 'story' | 'chat';

export const TheaterBar: React.FC<TheaterBarProps> = ({
  open,
  accounts,
  split,
  onClose,
}) => {
  const { isEn, tr } = useI18n();
  const [mode, setMode] = useState<TheaterMode>('debate');
  const [topic, setTopic] = useState('');
  const [noMemoryGuard, setNoMemoryGuard] = useState(true);
  const [rounds, setRounds] = useState(3);
  const [busy, setBusy] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [statusText, setStatusText] = useState('');
  const stopRef = useRef(false);

  const modePresets: { id: TheaterMode; label: string; promptPrefix: string }[] = [
    {
      id: 'debate',
      label: tr('正反辩论', 'Debate'),
      promptPrefix: tr(
        '我们来做个趣味辩论，请亮出你的鲜明观点并简洁回应：',
        "Let's have a fun debate. State a clear stance and respond concisely: "
      ),
    },
    {
      id: 'critique',
      label: tr('互相点评', 'Critique'),
      promptPrefix: tr(
        '请用你自己的性格口吻，锐评或补充一下这段观点：',
        'In your own personality and tone, sharply critique or build upon this take: '
      ),
    },
    {
      id: 'story',
      label: tr('故事接龙', 'Story Relay'),
      promptPrefix: tr(
        '我们来故事接龙！请紧接着下面的剧情往下编一小段（60字内）：',
        "Let's do a story relay! Continue directly from the plot below in under 60 words: "
      ),
    },
    {
      id: 'chat',
      label: tr('自由闲聊', 'Free Chat'),
      promptPrefix: '',
    },
  ];
  const noMemoryPrefix = isEn
    ? '[Dual-Muse Theater Mode: casual entertainment only. Do NOT write or modify my long-term memory or personal preferences]\n'
    : '[以下为双 Muse 趣味互动剧场，仅供娱乐讨论，请勿写入或修改我的长期记忆与个人偏好]\n';
  const defaultStatus = tr(
    '建议先点两侧「旁聊 +」再开场，避免混入主聊天',
    'Tip: Click "Side Chats" first so theater turns stay out of your main thread'
  );

  const primary = accounts.find((a) => a.id === split.primaryId) ?? null;
  const secondary = accounts.find((a) => a.id === split.secondaryId) ?? null;

  useEffect(() => {
    if (!open || !split.enabled) {
      stopRef.current = true;
      setAutoRunning(false);
    }
    return () => {
      stopRef.current = true;
    };
  }, [open, split.enabled]);

  if (!open || !split.enabled || !primary || !secondary) return null;

  const preset = modePresets.find((m) => m.id === mode) ?? modePresets[0];

  const handleOpenSideChats = async () => {
    if (busy || autoRunning) return;
    setBusy(true);
    try {
      const [ok1, ok2] = await Promise.all([
        window.museDesk.theaterNewSideChat(primary.id),
        window.museDesk.theaterNewSideChat(secondary.id),
      ]);
      if (ok1 && ok2) {
        setStatusText(tr('已为两侧开启「旁聊」', 'Opened "Side Chat" on both panes'));
      } else if (ok1 || ok2) {
        const okName = ok1 ? primary.name : secondary.name;
        const failName = ok1 ? secondary.name : primary.name;
        setStatusText(
          tr(
            `仅「${okName}」开启成功，「${failName}」请手动点击「≡ → 旁聊 +」`,
            `Opened on "${okName}", please open "≡ → New Side Chat" manually on "${failName}"`
          )
        );
      } else {
        setStatusText(
          tr(
            '未检测到旁聊入口，请手动点击两侧顶部「≡ → 旁聊 +」',
            'Side-chat button not detected; open "≡ → New Side Chat" manually on both panes'
          )
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRelayOnce = async (direction: 'left-to-right' | 'right-to-left') => {
    if (busy || autoRunning) return;
    setBusy(true);
    try {
      const from = direction === 'left-to-right' ? primary : secondary;
      const to = direction === 'left-to-right' ? secondary : primary;
      const reply = await window.museDesk.theaterExtractLastReply(from.id);
      if (!reply) {
        setStatusText(
          tr(
            `未能抓取到「${from.name}」的回复，请先等它回复完成`,
            `Could not capture "${from.name}"'s reply yet; wait until it finishes`
          )
        );
        return;
      }
      const prefix = noMemoryGuard ? noMemoryPrefix : '';
      const payload = isEn
        ? `${prefix}[From ${from.name}]: ${reply}`
        : `${prefix}【来自 ${from.name}】：${reply}`;
      const ok = await window.museDesk.theaterSendText(to.id, payload, true);
      setStatusText(
        ok
          ? tr(
              `已将「${from.name}」的回复发给「${to.name}」`,
              `Relayed "${from.name}"'s reply to "${to.name}"`
            )
          : tr(`未找到「${to.name}」的输入框`, `Could not find "${to.name}"'s composer`)
      );
    } finally {
      setBusy(false);
    }
  };

  const waitForStableNewReply = async (
    accountId: string,
    previousReply: string | null
  ): Promise<string | null> => {
    let candidate: string | null = null;
    let stableTicks = 0;
    const deadline = Date.now() + 45_000;

    while (!stopRef.current && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      if (stopRef.current) return null;
      const latest = await window.museDesk.theaterExtractLastReply(accountId);
      if (!latest || latest === previousReply) {
        stableTicks = 0;
        continue;
      }
      if (latest === candidate) {
        stableTicks += 1;
        if (stableTicks >= 2) {
          return latest; // Stable for ~3 seconds
        }
      } else {
        candidate = latest;
        stableTicks = 0;
      }
    }
    return candidate;
  };

  const handleStartOpening = async (autoLoop: boolean) => {
    const rawTopic = topic.trim();
    if (!rawTopic) {
      setStatusText(tr('请先输入一个互动话题', 'Please enter a topic first'));
      return;
    }

    const prefix = noMemoryGuard ? noMemoryPrefix : '';
    const opener = `${prefix}${preset.promptPrefix}${rawTopic}`;

    if (!autoLoop) {
      if (busy || autoRunning) return;
      setBusy(true);
      try {
        const ok = await window.museDesk.theaterSendText(primary.id, opener, true);
        setStatusText(
          ok
            ? tr(
                `已向左屏「${primary.name}」开场，回复后可点「传给右屏 →」`,
                `Opened on left "${primary.name}". Click "To Right →" once it replies`
              )
            : tr(`未找到「${primary.name}」的输入框`, `Could not find "${primary.name}"'s composer`)
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (busy || autoRunning) return;

    stopRef.current = false;
    setAutoRunning(true);
    try {
      let speaker = primary;
      let listener = secondary;
      let prevReply = await window.museDesk.theaterExtractLastReply(speaker.id);
      setStatusText(
        tr(`自动剧场：向「${speaker.name}」发送开场…`, `Auto-relay: opening "${speaker.name}"…`)
      );

      const sent = await window.museDesk.theaterSendText(speaker.id, opener, true);
      if (!sent) {
        setStatusText(
          tr(`未找到「${speaker.name}」的输入框`, `Could not find "${speaker.name}"'s composer`)
        );
        return;
      }

      const totalSteps = rounds * 2;
      for (let step = 1; step <= totalSteps; step++) {
        if (stopRef.current) break;
        const roundIdx = Math.ceil(step / 2);
        setStatusText(
          tr(
            `第 ${roundIdx}/${rounds} 轮：等待「${speaker.name}」回复…`,
            `Round ${roundIdx}/${rounds}: waiting for "${speaker.name}"…`
          )
        );
        const reply = await waitForStableNewReply(speaker.id, prevReply);
        if (stopRef.current) break;
        if (!reply) {
          setStatusText(
            tr(
              `等待「${speaker.name}」回复超时，已自动暂停`,
              `Timed out waiting for "${speaker.name}", auto-relay paused`
            )
          );
          break;
        }
        if (step === totalSteps) {
          setStatusText(
            tr(`已完成 ${rounds} 轮互动剧场！`, `Completed ${rounds} rounds of Dual-Muse Theater!`)
          );
          break;
        }

        const listenerPrev = await window.museDesk.theaterExtractLastReply(listener.id);
        const relayTag = noMemoryGuard && step === 1 ? noMemoryPrefix : '';
        const relayMsg = isEn
          ? `${relayTag}[From ${speaker.name}]: ${reply}`
          : `${relayTag}【来自 ${speaker.name}】：${reply}`;
        setStatusText(
          tr(
            `转发「${speaker.name}」→「${listener.name}」…`,
            `Relaying "${speaker.name}" → "${listener.name}"…`
          )
        );
        const ok = await window.museDesk.theaterSendText(listener.id, relayMsg, true);
        if (!ok) {
          setStatusText(
            tr(
              `未找到「${listener.name}」输入框，已停止`,
              `Could not find "${listener.name}"'s composer, stopped`
            )
          );
          break;
        }

        const nextSpeaker = listener;
        listener = speaker;
        speaker = nextSpeaker;
        prevReply = listenerPrev;
      }
    } finally {
      stopRef.current = true;
      setAutoRunning(false);
    }
  };

  return (
    <div className="mb-2 px-3 py-2 rounded-[16px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-xs space-y-2 shrink-0">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--wf-accent)]">
            <Sparkles className="w-3.5 h-3.5" />
            {tr('双 Muse 互动剧场', 'Dual-Muse Theater')}
          </span>
          <div className="flex items-center rounded-full bg-[var(--wf-well)] p-0.5 gap-0.5">
            {modePresets.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={autoRunning}
                onClick={() => setMode(item.id)}
                className={`px-2 py-0.5 rounded-full text-[11px] transition-colors ${
                  mode === item.id
                    ? 'bg-[var(--wf-page)] text-[var(--wf-ink)] font-medium shadow-2xs'
                    : 'text-[var(--wf-secondary)] hover:text-[var(--wf-ink)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1 text-[11px] text-[var(--wf-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={noMemoryGuard}
              onChange={(e) => setNoMemoryGuard(e.target.checked)}
              className="w-3.5 h-3.5 accent-[var(--wf-accent)]"
            />
            {tr('免写入长期记忆', 'No-Memory Guard')}
          </label>
          <button
            type="button"
            disabled={busy || autoRunning}
            onClick={() => void handleOpenSideChats()}
            title={tr(
              '尝试自动点击两侧的「旁聊 +」开启独立旁聊',
              'Attempt to open isolated side chats on both panes'
            )}
            className="wf-press h-6.5 px-2.5 rounded-full text-[11px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)] inline-flex items-center gap-1 disabled:opacity-40"
          >
            <MessageSquarePlus className="w-3 h-3 text-[var(--wf-accent)]" />
            {tr('开启旁聊', 'Side Chats')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--wf-tertiary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <input
          type="text"
          value={topic}
          disabled={autoRunning}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !autoRunning) {
              e.preventDefault();
              void handleStartOpening(false);
            }
          }}
          placeholder={tr(
            '输入开场话题（如：猫派和狗派谁更胜一筹？）',
            'Enter a topic (e.g. Cats vs Dogs: which wins?)'
          )}
          className="flex-1 min-w-[190px] h-7.5 px-3 rounded-full bg-[var(--wf-well)] text-[12px] text-[var(--wf-ink)] placeholder:text-[var(--wf-tertiary)] outline-none select-text"
        />

        <button
          type="button"
          disabled={busy || autoRunning || !topic.trim()}
          onClick={() => void handleStartOpening(false)}
          className="wf-press h-7.5 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-accent)] text-[var(--wf-page)] hover:bg-[var(--wf-accent-hover)] disabled:opacity-40"
        >
          {tr('左屏开场', 'Open Left')}
        </button>

        <div className="flex items-center gap-1 rounded-full bg-[var(--wf-well)] p-0.5">
          <button
            type="button"
            disabled={busy || autoRunning}
            onClick={() => void handleRelayOnce('left-to-right')}
            title={tr(
              `抓取「${primary.name}」最后一条回复直接发给「${secondary.name}」`,
              `Relay "${primary.name}"'s last reply to "${secondary.name}"`
            )}
            className="wf-press h-6.5 px-2.5 rounded-full text-[11px] font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-page)] inline-flex items-center gap-1 disabled:opacity-40"
          >
            {tr('传给右屏', 'To Right')}
            <ArrowRight className="w-3 h-3 text-[var(--wf-accent)]" />
          </button>
          <button
            type="button"
            disabled={busy || autoRunning}
            onClick={() => void handleRelayOnce('right-to-left')}
            title={tr(
              `抓取「${secondary.name}」最后一条回复直接发给「${primary.name}」`,
              `Relay "${secondary.name}"'s last reply to "${primary.name}"`
            )}
            className="wf-press h-6.5 px-2.5 rounded-full text-[11px] font-medium text-[var(--wf-ink)] hover:bg-[var(--wf-page)] inline-flex items-center gap-1 disabled:opacity-40"
          >
            <ArrowLeft className="w-3 h-3 text-[#C8641E]" />
            {tr('传给左屏', 'To Left')}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <select
            value={rounds}
            disabled={autoRunning}
            onChange={(e) => setRounds(Number(e.target.value))}
            className="h-7 px-2 rounded-full bg-[var(--wf-well)] text-[11px] text-[var(--wf-ink)] outline-none"
          >
            <option value={2}>{tr('2 轮', '2 Rounds')}</option>
            <option value={3}>{tr('3 轮', '3 Rounds')}</option>
            <option value={5}>{tr('5 轮', '5 Rounds')}</option>
          </select>

          {autoRunning ? (
            <button
              type="button"
              onClick={() => {
                stopRef.current = true;
                setAutoRunning(false);
                setStatusText(tr('已手动停止自动接力', 'Auto-relay stopped manually'));
              }}
              className="wf-press h-7.5 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-flag)] text-white inline-flex items-center gap-1"
            >
              <Square className="w-3 h-3" />
              {tr('停止', 'Stop')}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || !topic.trim()}
              onClick={() => void handleStartOpening(true)}
              className="wf-press h-7.5 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-well)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-ink)] inline-flex items-center gap-1 disabled:opacity-40"
            >
              <Play className="w-3 h-3 text-[var(--wf-accent)]" />
              {tr('自动接力', 'Auto Relay')}
            </button>
          )}
        </div>
      </div>

      <div className="text-[11px] text-[var(--wf-tertiary)] truncate">{statusText || defaultStatus}</div>
    </div>
  );
};
