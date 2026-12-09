import React, { useMemo, useState } from 'react';
import {
  Check,
  Columns2,
  Copy,
  Edit3,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { PromptSnippet, SplitState } from '../types';

interface PromptModalProps {
  open: boolean;
  prompts: PromptSnippet[];
  split: SplitState;
  hasActiveAccount: boolean;
  onClose: () => void;
  onSavePrompt: (
    snippet: Omit<PromptSnippet, 'id' | 'updatedAt'> & { id?: string }
  ) => Promise<PromptSnippet>;
  onDeletePrompt: (id: string) => Promise<void>;
  onInsertPrompt: (content: string, broadcastSplit: boolean) => Promise<void>;
}

export const PromptModal: React.FC<PromptModalProps> = ({
  open,
  prompts,
  split,
  hasActiveAccount,
  onClose,
  onSavePrompt,
  onDeletePrompt,
  onInsertPrompt,
}) => {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [contentDraft, setContentDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return prompts;
    return prompts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q)
    );
  }, [prompts, query]);

  if (!open) return null;

  const startNew = () => {
    setEditingId(null);
    setTitleDraft('');
    setContentDraft('');
    setShowEditor(true);
  };

  const startEdit = (item: PromptSnippet) => {
    setEditingId(item.id);
    setTitleDraft(item.title);
    setContentDraft(item.content);
    setShowEditor(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentDraft.trim()) return;
    await onSavePrompt({
      id: editingId ?? undefined,
      title: titleDraft.trim() || '未命名提示词',
      content: contentDraft,
    });
    setShowEditor(false);
    setEditingId(null);
  };

  const handleCopy = async (item: PromptSnippet) => {
    await navigator.clipboard.writeText(item.content);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleInsert = async (content: string, broadcastSplit: boolean) => {
    onClose();
    await onInsertPrompt(content, broadcastSplit);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[560px] max-h-[84vh] flex flex-col rounded-2xl bg-[var(--bg-modal)] border border-[var(--border-hairline)] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#5B5CE6]/12 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#5B5CE6]" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                常用提示词库
              </h2>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                一键填入当前账号输入框，分屏模式下支持双屏同步填入对比
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Add toolbar */}
        <div className="px-5 py-3 border-b border-[var(--border-hairline)] flex items-center gap-2 shrink-0">
          <div className="flex-1 h-8 px-2.5 rounded-xl bg-[var(--bg-pill)] flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索提示词标题或内容…"
              className="flex-1 bg-transparent text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none select-text"
            />
          </div>
          <button
            type="button"
            onClick={startNew}
            className="h-8 px-3 rounded-xl text-[12px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            新建模板
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {showEditor && (
            <form
              onSubmit={(e) => void handleSave(e)}
              className="p-3.5 rounded-xl bg-[var(--bg-pill)] border border-[#5B5CE6]/30 space-y-2.5"
            >
              <input
                type="text"
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="提示词标题（如：代码审查 / 文案润色）"
                className="w-full h-8 px-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)] outline-none select-text"
              />
              <textarea
                rows={4}
                value={contentDraft}
                onChange={(e) => setContentDraft(e.target.value)}
                placeholder="输入提示词正文…"
                className="w-full p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)] outline-none resize-none select-text"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditor(false)}
                  className="h-7 px-3 rounded-lg text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="h-7 px-3 rounded-lg text-[12px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8]"
                >
                  保存模板
                </button>
              </div>
            </form>
          )}

          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[12.5px] text-[var(--text-muted)]">
              暂无匹配的提示词模板，点击右上角「新建模板」添加
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-[var(--bg-pill)] border border-[var(--border-hairline)] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                    {item.title}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      title="编辑"
                      className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeletePrompt(item.id)}
                      title="删除"
                      className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 hover:bg-[var(--bg-surface)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-[12px] text-[var(--text-secondary)] whitespace-pre-wrap line-clamp-3 leading-relaxed">
                  {item.content}
                </p>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopy(item)}
                    className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] text-[var(--text-secondary)] inline-flex items-center gap-1 transition-colors"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        已复制
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        复制
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!hasActiveAccount}
                    onClick={() => void handleInsert(item.content, false)}
                    className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium text-white bg-[#5B5CE6] hover:bg-[#4E4BD8] disabled:opacity-40 inline-flex items-center gap-1 transition-colors"
                  >
                    <Send className="w-3 h-3" />
                    填入当前账号
                  </button>

                  {split.enabled && (
                    <button
                      type="button"
                      onClick={() => void handleInsert(item.content, true)}
                      className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium text-white bg-emerald-600 hover:bg-emerald-500 inline-flex items-center gap-1 transition-colors"
                    >
                      <Columns2 className="w-3 h-3" />
                      双屏同步填入
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
