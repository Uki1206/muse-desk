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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[560px] max-h-[84vh] flex flex-col rounded-[22px] bg-[var(--wf-page)] border border-[var(--wf-hairline)] shadow-[var(--wf-shadow-page)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--wf-hairline)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[var(--wf-accent-soft)] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[var(--wf-accent)]" />
            </div>
            <div>
              <h2 className="font-editorial text-[19px] text-[var(--wf-ink)]">
                常用<em className="italic text-[var(--wf-accent)]">提示词库</em>
              </h2>
              <p className="text-[11.5px] text-[var(--wf-secondary)]">
                一键填入当前账号输入框，分屏模式下支持双屏同步填入对比
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="wf-press w-8 h-8 rounded-full flex items-center justify-center text-[var(--wf-secondary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Add toolbar */}
        <div className="px-5 py-3 border-b border-[var(--wf-hairline)] flex items-center gap-2 shrink-0">
          <div className="flex-1 h-8 px-3 rounded-full bg-[var(--wf-well)] flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[var(--wf-tertiary)] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索提示词标题或内容…"
              className="flex-1 bg-transparent text-[12.5px] text-[var(--wf-ink)] placeholder:text-[var(--wf-tertiary)] outline-none select-text"
            />
          </div>
          <button
            type="button"
            onClick={startNew}
            className="wf-press h-8 px-3.5 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] inline-flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            新建模板
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-[var(--wf-hairline)]">
          {showEditor && (
            <form
              onSubmit={(e) => void handleSave(e)}
              className="pb-4 space-y-2.5"
            >
              <input
                type="text"
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                placeholder="提示词标题（如：代码审查 / 文案润色）"
                className="w-full h-9 px-3.5 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none select-text"
              />
              <textarea
                rows={4}
                value={contentDraft}
                onChange={(e) => setContentDraft(e.target.value)}
                placeholder="输入提示词正文…"
                className="w-full p-3 rounded-xl bg-[var(--wf-well)] text-[12.5px] text-[var(--wf-ink)] outline-none resize-none select-text"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditor(false)}
                  className="wf-press h-8 px-3.5 rounded-full text-[12px] text-[var(--wf-secondary)] hover:bg-[var(--wf-well)]"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="wf-press h-8 px-4 rounded-full text-[12px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)]"
                >
                  保存模板
                </button>
              </div>
            </form>
          )}

          {filtered.length === 0 ? (
            <div className="py-12 text-center text-[12.5px] text-[var(--wf-tertiary)]">
              暂无匹配的提示词模板，点击右上角「新建模板」添加
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="py-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-editorial text-[15.5px] text-[var(--wf-ink)] truncate">
                    {item.title}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      title="编辑"
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-tertiary)] hover:text-[var(--wf-ink)] hover:bg-[var(--wf-well)]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeletePrompt(item.id)}
                      title="删除"
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--wf-tertiary)] hover:text-[var(--wf-flag)] hover:bg-[var(--wf-well)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-[12.5px] text-[var(--wf-secondary)] whitespace-pre-wrap line-clamp-3 leading-relaxed">
                  {item.content}
                </p>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopy(item)}
                    className="wf-press h-7 px-3 rounded-full text-[11.5px] font-medium bg-[var(--wf-chip)] hover:bg-[var(--wf-well-hover)] text-[var(--wf-secondary)] inline-flex items-center gap-1"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--wf-accent)]" />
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
                    className="wf-press h-7 px-3 rounded-full text-[11.5px] font-medium text-[var(--wf-page)] bg-[var(--wf-accent)] hover:bg-[var(--wf-accent-hover)] disabled:opacity-40 inline-flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    填入当前账号
                  </button>

                  {split.enabled && (
                    <button
                      type="button"
                      onClick={() => void handleInsert(item.content, true)}
                      className="wf-press h-7 px-3 rounded-full text-[11.5px] font-medium text-white bg-[#C8641E] hover:opacity-90 inline-flex items-center gap-1"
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
