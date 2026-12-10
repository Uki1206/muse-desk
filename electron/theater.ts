import type { WebContents } from 'electron';

const EXTRACT_LAST_REPLY_BODY = `
  const SKIP_RE = /^(聊天|通话|邀请|旁聊|新旁聊|主聊天|消息|搜索|分享我的新形象|我换新形象啦|已连接|未连接|连接中|选项\\d+|\\d{1,2}:\\d{2})$/i;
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

  const hasVisibleBg = (el) => {
    const bg = window.getComputedStyle(el).backgroundColor;
    return Boolean(bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent');
  };

  // Locate bottom composer and derive the exact chat column bounds
  let composerTop = window.innerHeight - 70;
  let colLeft = 0;
  let colRight = window.innerWidth;

  const composerCandidates = Array.from(
    document.querySelectorAll('textarea, [contenteditable="true"], input')
  )
    .filter((el) => {
      if (!isVisible(el)) return false;
      const r = el.getBoundingClientRect();
      return r.top >= window.innerHeight * 0.45 && r.width > 40;
    })
    .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);

  const composerEl = composerCandidates[0];
  if (composerEl) {
    let box = composerEl;
    let boxRect = box.getBoundingClientRect();
    let cur = composerEl.parentElement;
    for (let i = 0; i < 4 && cur && cur !== document.body; i++) {
      const cr = cur.getBoundingClientRect();
      const st = window.getComputedStyle(cur);
      const radius = parseFloat(st.borderRadius) || 0;
      if (
        cr.width >= boxRect.width &&
        cr.width <= window.innerWidth &&
        cr.top >= window.innerHeight * 0.45 &&
        (radius > 0 || hasVisibleBg(cur))
      ) {
        box = cur;
        boxRect = cr;
      }
      cur = cur.parentElement;
    }
    composerTop = Math.min(composerTop, boxRect.top - 10);
    colLeft = Math.max(0, boxRect.left);
    colRight = Math.min(window.innerWidth, boxRect.right);
  }

  const colWidth = Math.max(120, colRight - colLeft);

  const isRightAlignedBubble = (r) => {
    const distLeft = Math.max(0, r.left - colLeft);
    const distRight = Math.max(0, colRight - r.right);
    return distRight < distLeft - 12 && r.left > colLeft + colWidth * 0.14;
  };

  const candidates = [];
  const blocks = document.querySelectorAll('div, article, section, p');
  for (const el of blocks) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom <= 60 || r.top >= composerTop) continue;
    if (r.left < colLeft - 14 || r.right > colRight + 14) continue;
    if (r.width < 20 || r.width > colWidth * 0.96) continue;
    if (r.height < 20 || r.height > window.innerHeight * 0.85) continue;

    if (isRightAlignedBubble(r)) continue;

    const text = (el.innerText || '').trim();
    if (!text || text.length < 1 || text.length > 4000) continue;
    if (SKIP_RE.test(CLEAN(text))) continue;
    if (text.startsWith('[以下为双 Muse 趣味互动剧场') || text.startsWith('【来自 ')) continue;
    if (text.includes('我换新形象啦') && text.includes('分享我的新形象')) continue;
    if (el.querySelector('textarea, input')) continue;

    // Exclude message-list wrappers that contain any right-aligned user bubble descendant
    const descendants = el.querySelectorAll('div, article, section, p');
    let containsUserBubble = false;
    let wrapsSingleColoredBubble = false;
    const area = r.width * r.height;

    for (const c of descendants) {
      if (!isVisible(c) || !hasVisibleBg(c)) continue;
      const cr = c.getBoundingClientRect();
      if (cr.width >= 20 && isRightAlignedBubble(cr)) {
        containsUserBubble = true;
        break;
      }
      const ct = (c.innerText || '').trim();
      if (
        ct.length >= Math.max(1, text.length * 0.88) &&
        cr.width * cr.height < area * 0.96
      ) {
        wrapsSingleColoredBubble = true;
      }
    }
    if (containsUserBubble || wrapsSingleColoredBubble) continue;

    candidates.push({
      text,
      bottom: r.bottom,
      hasBubbleBg: hasVisibleBg(el),
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (Math.abs(b.bottom - a.bottom) > 20) {
      return b.bottom - a.bottom;
    }
    if (b.hasBubbleBg !== a.hasBubbleBg) {
      return (b.hasBubbleBg ? 1 : 0) - (a.hasBubbleBg ? 1 : 0);
    }
    return b.text.length - a.text.length;
  });

  const chosen = candidates[0].text;
  return chosen.length > 1500 ? chosen.slice(0, 1500) + '…' : chosen;
`;

const EXTRACT_LAST_REPLY_SCRIPT = `(() => {${EXTRACT_LAST_REPLY_BODY}})()`;

const FOCUS_COMPOSER_SCRIPT = `(() => {
  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 40 && r.height > 16;
  };
  const list = Array.from(
    document.querySelectorAll(
      'textarea, [contenteditable="true"], input[type="text"], input:not([type])'
    )
  );
  const visible = list
    .filter((el) => isVisible(el) && el.getBoundingClientRect().top >= window.innerHeight * 0.45)
    .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
  const target = visible[0];
  if (!target) return false;
  target.focus();
  target.click();
  return true;
})()`;

const FALLBACK_CLICK_SEND_SCRIPT = `(() => {
  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const list = Array.from(
    document.querySelectorAll(
      'textarea, [contenteditable="true"], input[type="text"], input:not([type])'
    )
  )
    .filter((el) => isVisible(el) && el.getBoundingClientRect().top >= window.innerHeight * 0.45)
    .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);

  const composer = list[0];
  if (!composer) return false;

  const val =
    typeof composer.value === 'string'
      ? composer.value.trim()
      : (composer.innerText || '').trim();
  if (!val) return true; // Already cleared by Return keyDown

  let container = composer.parentElement;
  let composerRect = composer.getBoundingClientRect();
  for (let i = 0; i < 4 && container && container !== document.body; i++) {
    const cr = container.getBoundingClientRect();
    if (cr.width >= composerRect.width && cr.top >= window.innerHeight * 0.45) {
      composerRect = cr;
      if (container.querySelectorAll('button, [role="button"]').length > 0) {
        break;
      }
    }
    container = container.parentElement;
  }

  const scope = container || document.body;
  const btns = Array.from(scope.querySelectorAll('button, [role="button"]')).filter((btn) => {
    if (!isVisible(btn)) return false;
    const r = btn.getBoundingClientRect();
    return (
      r.top >= composerRect.top - 16 &&
      r.bottom <= composerRect.bottom + 16 &&
      r.left >= composerRect.left + composerRect.width * 0.6
    );
  });
  if (btns.length === 0) return false;
  btns.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right);
  const sendBtn = btns[0];
  if (typeof sendBtn.click === 'function') sendBtn.click();
  sendBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return true;
})()`;

const TRY_CLICK_SIDE_CHAT_PLUS_SCRIPT = `(() => {
  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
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

    const range = document.createRange();
    range.selectNodeContents(node);
    const lr = range.getBoundingClientRect();
    if (lr.width === 0 || lr.height === 0) continue;
    const labelCenterY = lr.top + lr.height / 2;

    let row = labelEl.parentElement;
    const candidates = [];
    for (let i = 0; i < 4 && row; i++) {
      const items = row.querySelectorAll('button, [role="button"], svg');
      for (const item of items) {
        if (!isVisible(item)) continue;
        const br = item.getBoundingClientRect();
        const centerY = br.top + br.height / 2;
        if (Math.abs(centerY - labelCenterY) < 26 && br.left >= lr.right - 8) {
          const target = item.closest('button, [role="button"]') || item;
          if (!candidates.includes(target)) {
            candidates.push(target);
          }
        }
      }
      if (candidates.length > 0) break;
      row = row.parentElement;
    }

    if (candidates.length > 0) {
      candidates.sort(
        (a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right
      );
      const target = candidates[0];
      if (typeof target.click === 'function') target.click();
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    }
  }
  return false;
})()`;

const IS_EMPTY_NEW_SIDE_CHAT_SCRIPT = `(() => {
  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  let hasHeader = false;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const t = (node.nodeValue || '').trim();
    if (!/^(新旁聊|New\\s*side\\s*chat)$/i.test(t)) continue;
    const el = node.parentElement;
    if (!el || !isVisible(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    if (r.width > 0 && r.top >= 0 && r.bottom <= 76) {
      hasHeader = true;
      break;
    }
  }
  if (!hasHeader) return false;

  const existingReply = (() => {${EXTRACT_LAST_REPLY_BODY}})();
  return existingReply === null;
})()`;

const OPEN_DRAWER_SCRIPT = `(() => {
  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const controls = [];
  const raw = document.querySelectorAll('button, [role="button"], svg');
  for (const el of raw) {
    if (!isVisible(el)) continue;
    const target = el.closest('button, [role="button"]') || el;
    if (target.tagName.toLowerCase() === 'svg' && !target.parentElement) continue;
    const r = target.getBoundingClientRect();
    if (r.top < 72 && r.left < 140 && r.width <= 120 && r.height <= 56) {
      if (!controls.includes(target)) {
        controls.push(target);
      }
    }
  }

  if (controls.length === 0) return 'none';
  controls.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);

  if (controls.length >= 2) {
    const menuBtn = controls[1];
    if (typeof menuBtn.click === 'function') menuBtn.click();
    menuBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return 'menu';
  }

  const singleBtn = controls[0];
  if (typeof singleBtn.click === 'function') singleBtn.click();
  singleBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return 'single';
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
        await new Promise((r) => setTimeout(r, 180));
        if (!wc.isDestroyed()) {
          await wc.executeJavaScript(FALLBACK_CLICK_SEND_SCRIPT, true);
        }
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
    if (await wc.executeJavaScript(TRY_CLICK_SIDE_CHAT_PLUS_SCRIPT, true)) {
      return true;
    }
    if (await wc.executeJavaScript(IS_EMPTY_NEW_SIDE_CHAT_SCRIPT, true)) {
      return true;
    }

    const drawerState = (await wc.executeJavaScript(OPEN_DRAWER_SCRIPT, true)) as
      | 'menu'
      | 'single'
      | 'none';
    if (drawerState === 'none') return false;

    await new Promise((r) => setTimeout(r, 380));
    if (wc.isDestroyed()) return false;

    if (await wc.executeJavaScript(TRY_CLICK_SIDE_CHAT_PLUS_SCRIPT, true)) {
      return true;
    }

    if (drawerState === 'single') {
      const nextState = (await wc.executeJavaScript(OPEN_DRAWER_SCRIPT, true)) as
        | 'menu'
        | 'single'
        | 'none';
      if (nextState === 'none') return false;
      await new Promise((r) => setTimeout(r, 380));
      if (wc.isDestroyed()) return false;
      return Boolean(await wc.executeJavaScript(TRY_CLICK_SIDE_CHAT_PLUS_SCRIPT, true));
    }

    return false;
  } catch {
    return false;
  }
}
