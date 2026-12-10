import type { WebContents } from 'electron';

const EXTRACT_LAST_REPLY_SCRIPT = `(() => {
  const SKIP_RE = /^(聊天|通话|邀请|旁聊|主聊天|消息|搜索|分享我的新形象|我换新形象啦|已连接|未连接|连接中|选项\\d+|\\d{1,2}:\\d{2})$/i;
  const CLEAN = (s) => (s || '').replace(/\\s+/g, ' ').trim();

  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // Find composer top bound so we only inspect message history above it
  let composerTop = window.innerHeight - 90;
  const composers = Array.from(document.querySelectorAll('textarea, [contenteditable="true"], input'));
  for (const el of composers) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.top >= window.innerHeight * 0.55) {
      composerTop = Math.min(composerTop, r.top - 10);
    }
  }

  // Locate chat scroll region (widest scrollable area in the center column)
  const chatLeftMin = window.innerWidth * 0.06;
  const chatRightMax = window.innerWidth * 0.94;
  const midX = window.innerWidth / 2;

  const candidates = [];
  const blocks = document.querySelectorAll('div, article, section, p');
  for (const el of blocks) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.top < 55 || r.bottom > composerTop) continue;
    if (r.left < chatLeftMin || r.right > chatRightMax) continue;
    if (r.width < 80 || r.width > window.innerWidth * 0.78) continue;
    if (r.height < 22 || r.height > window.innerHeight * 0.65) continue;

    // Skip right-aligned user bubbles
    if (r.left > midX - 20 && r.right > midX + 80) continue;
    // Skip right-side profile panel cards
    if (r.left > window.innerWidth * 0.62 && window.innerWidth > 900) continue;

    const text = (el.innerText || '').trim();
    if (!text || text.length < 4 || text.length > 2400) continue;
    if (SKIP_RE.test(CLEAN(text))) continue;
    if (text.includes('我换新形象啦') && text.includes('分享我的新形象')) continue;
    // Prefer leaf-ish message containers (not whole-column wrappers)
    if (el.querySelector('textarea, input')) continue;

    const st = window.getComputedStyle(el);
    const hasBubbleBg = st.backgroundColor && st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent';
    const hasChildBubble = Array.from(el.children).some((c) => {
      const ct = (c.innerText || '').trim();
      return ct.length >= Math.max(4, text.length * 0.85) && c.getBoundingClientRect().height < r.height;
    });
    if (hasChildBubble) continue;

    candidates.push({
      text,
      bottom: r.bottom,
      score: (hasBubbleBg ? 2 : 0) + (r.left < midX ? 1 : 0),
    });
  }

  if (candidates.length === 0) return null;
  // Pick the lowest (most recent) assistant message block
  candidates.sort((a, b) => b.bottom - a.bottom || b.score - a.score);
  const chosen = candidates[0].text;
  return chosen.length > 1200 ? chosen.slice(0, 1200) + '…' : chosen;
})()`;

const FOCUS_COMPOSER_SCRIPT = `(() => {
  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 40 && r.height > 16;
  };
  const list = Array.from(document.querySelectorAll('textarea, [contenteditable="true"], input[type="text"], input:not([type])'));
  const visible = list
    .filter((el) => isVisible(el) && el.getBoundingClientRect().top >= window.innerHeight * 0.45)
    .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
  const target = visible[0];
  if (!target) return false;
  target.focus();
  target.click();
  return true;
})()`;

const CLICK_SIDE_CHAT_SCRIPT = `(() => {
  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const t = (node.nodeValue || '').trim();
    if (!/^(旁聊|Side\\s*chat)$/i.test(t)) continue;
    const labelEl = node.parentElement;
    if (!labelEl || !isVisible(labelEl)) continue;
    let row = labelEl.parentElement;
    for (let i = 0; i < 3 && row; i++) {
      const btn = row.querySelector('button, [role="button"], svg');
      if (btn && isVisible(btn)) {
        const target = btn.closest('button, [role="button"]') || btn;
        target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return true;
      }
      row = row.parentElement;
    }
  }
  return false;
})()`;

export async function extractLastAssistantReply(
  wc: WebContents
): Promise<string | null> {
  if (wc.isDestroyed()) return null;
  try {
    const res = (await wc.executeJavaScript(EXTRACT_LAST_REPLY_SCRIPT, true)) as
      | string
      | null;
    return res && res.trim() ? res.trim() : null;
  } catch {
    return null;
  }
}

export async function injectTheaterMessage(
  wc: WebContents,
  text: string,
  autoSend: boolean
): Promise<boolean> {
  if (wc.isDestroyed() || !text.trim()) return false;
  try {
    const focused = (await wc.executeJavaScript(FOCUS_COMPOSER_SCRIPT, true)) as boolean;
    if (!focused) return false;
    wc.focus();
    await wc.insertText(text);
    if (autoSend) {
      await new Promise((r) => setTimeout(r, 120));
      if (!wc.isDestroyed()) {
        wc.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
        wc.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function clickNewSideChat(wc: WebContents): Promise<boolean> {
  if (wc.isDestroyed()) return false;
  try {
    return Boolean(await wc.executeJavaScript(CLICK_SIDE_CHAT_SCRIPT, true));
  } catch {
    return false;
  }
}
