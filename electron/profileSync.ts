import { nativeImage } from 'electron';

interface RawProfileMatch {
  name?: string;
  avatarDataUrl?: string;
  avatarSrc?: string;
}

const EXTRACT_PROFILE_SCRIPT = `(() => {
  const BAD_NAME_RE = /^(muse|muse\\s*ai|musedam|home|settings|profile|account|login|sign\\s*in|sign\\s*up|register|welcome|chat|new\\s*chat|connected|disconnected|connecting|online|offline|已连接|未连接|连接中|在线|离线|聊天|通话|邀请|消息|登录|注册|首页|设置|个人中心|账号|我的)$/i;
  const SLOGAN_RE = /^(muse[\\s,，\\-·:：]|.*助你办妥|.*personal\\s*ai)/i;
  const STATUS_RE = /^(已连接|未连接|连接中|在线|离线|Connected|Disconnected|Connecting|Online|Offline)$/i;

  const CLEAN = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const isValidName = (s) => {
    const t = CLEAN(s);
    if (!t || t.length < 1 || t.length > 28) return false;
    if (BAD_NAME_RE.test(t) || SLOGAN_RE.test(t)) return false;
    if (/[，。！？!?]/.test(t)) return false;
    if (/^https?:\\/\\//i.test(t)) return false;
    if (/^\\d+$/.test(t)) return false;
    return true;
  };

  const isVisible = (el) => {
    if (!el) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const hasCircularRadius = (el, w, h) => {
    let cur = el;
    for (let i = 0; i < 3 && cur; i++) {
      const br = window.getComputedStyle(cur).borderRadius || '';
      if (br.includes('%')) {
        const pct = parseFloat(br);
        if (pct >= 40) return true;
      }
      const px = parseFloat(br);
      if (!Number.isNaN(px) && px >= Math.min(w, h) * 0.38) return true;
      cur = cur.parentElement;
    }
    return false;
  };

  const getBgImageUrl = (el) => {
    const bg = window.getComputedStyle(el).backgroundImage || '';
    const m = bg.match(/url\\(["']?([^"')]+)["']?\\)/i);
    return m ? m[1] : '';
  };

  const captureMedia = (el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'img') {
      const src = el.currentSrc || el.getAttribute('src') || '';
      if (!src || src.startsWith('data:image/svg+xml')) return null;
      if (el.complete && el.naturalWidth > 0) {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 96;
          canvas.height = 96;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const scale = Math.max(96 / el.naturalWidth, 96 / el.naturalHeight);
            const dw = el.naturalWidth * scale;
            const dh = el.naturalHeight * scale;
            ctx.drawImage(el, (96 - dw) / 2, (96 - dh) / 2, dw, dh);
            return { avatarDataUrl: canvas.toDataURL('image/jpeg', 0.88) };
          }
        } catch {
          // Cross-origin tainted canvas: fall back to main-process authenticated fetch
        }
      }
      return { avatarSrc: src };
    }
    if (tag === 'canvas' || tag === 'video') {
      try {
        if (tag === 'video' && el.readyState < 2) return null;
        const sw = tag === 'video' ? el.videoWidth : el.width;
        const sh = tag === 'video' ? el.videoHeight : el.height;
        if (!sw || !sh) return null;
        const canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 96;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const scale = Math.max(96 / sw, 96 / sh);
          const dw = sw * scale;
          const dh = sh * scale;
          ctx.drawImage(el, (96 - dw) / 2, (96 - dh) / 2, dw, dh);
          return { avatarDataUrl: canvas.toDataURL('image/jpeg', 0.88) };
        }
      } catch {}
      return null;
    }
    const bgUrl = getBgImageUrl(el);
    if (bgUrl && !bgUrl.startsWith('data:image/svg+xml')) {
      return { avatarSrc: bgUrl };
    }
    return null;
  };

  const getMediaCandidates = (root) => {
    const out = [];
    const nodes = root.querySelectorAll('img, canvas, video, [style*="background-image"]');
    for (const el of nodes) {
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 44 || r.height < 44 || r.width > 280 || r.height > 280) continue;
      const ratio = r.width / r.height;
      if (ratio < 0.7 || ratio > 1.4) continue;
      const sig = ((el.alt || '') + ' ' + (el.className || '') + ' ' + (el.getAttribute('src') || '')).toLowerCase();
      if (/favicon|brand-logo|site-logo|wordmark|qr-code|qrcode/i.test(sig)) continue;
      const circular = hasCircularRadius(el, r.width, r.height);
      const area = r.width * r.height;
      out.push({ el, rect: r, circular, area });
    }
    return out;
  };

  // Strategy A: Anchor on connection status label (e.g. "已连接" / "Connected") in Muse profile panel
  const leafNodes = [];
  const allEls = document.querySelectorAll('span, div, p, h1, h2, h3, h4, strong, a');
  for (const el of allEls) {
    if (el.children.length > 0 || !isVisible(el)) continue;
    const text = CLEAN(el.textContent);
    if (text) leafNodes.push({ el, text, rect: el.getBoundingClientRect() });
  }

  for (const leaf of leafNodes) {
    if (!STATUS_RE.test(leaf.text)) continue;
    let card = leaf.el.parentElement;
    for (let depth = 0; depth < 5 && card; depth++) {
      const cr = card.getBoundingClientRect();
      if (cr.width <= 540 && cr.height <= 460) {
        const media = getMediaCandidates(card)
          .filter((m) => m.rect.bottom <= leaf.rect.top + 12)
          .sort((a, b) => (b.circular ? 1 : 0) - (a.circular ? 1 : 0) || b.area - a.area);

        if (media.length > 0) {
          const bestAvatar = media[0];
          const captured = captureMedia(bestAvatar.el);

          let matchedName = '';
          const cardLeaves = Array.from(card.querySelectorAll('span, div, p, h1, h2, h3, h4, strong'))
            .filter((n) => n.children.length === 0 && isVisible(n))
            .map((n) => ({ text: CLEAN(n.textContent), rect: n.getBoundingClientRect() }))
            .filter(
              (n) =>
                n.rect.top >= bestAvatar.rect.bottom - 8 &&
                n.rect.bottom <= leaf.rect.top + 4 &&
                isValidName(n.text)
            )
            .sort((a, b) => a.rect.top - b.rect.top);

          if (cardLeaves.length > 0) {
            matchedName = cardLeaves[0].text;
          }

          if (captured || matchedName) {
            return {
              name: matchedName || undefined,
              ...(captured || {}),
            };
          }
        }
      }
      card = card.parentElement;
    }
  }

  // Strategy B: Circular Muse portrait in right panel or top chrome + closest label below
  const globalMedia = getMediaCandidates(document)
    .filter((m) => m.circular)
    .sort((a, b) => {
      const aRight = a.rect.left >= window.innerWidth * 0.5 ? 1 : 0;
      const bRight = b.rect.left >= window.innerWidth * 0.5 ? 1 : 0;
      if (aRight !== bRight) return bRight - aRight;
      return b.area - a.area;
    });

  if (globalMedia.length > 0) {
    const best = globalMedia[0];
    const captured = captureMedia(best.el);
    const avatarCenterX = best.rect.left + best.rect.width / 2;

    let bestName = '';
    let bestDist = Infinity;
    for (const leaf of leafNodes) {
      if (!isValidName(leaf.text)) continue;
      const dy = leaf.rect.top - best.rect.bottom;
      if (dy < -4 || dy > 72) continue;
      const leafCenterX = leaf.rect.left + leaf.rect.width / 2;
      const dx = Math.abs(leafCenterX - avatarCenterX);
      if (dx > 120) continue;
      const dist = dy + dx * 0.5;
      if (dist < bestDist) {
        bestDist = dist;
        bestName = leaf.text;
      }
    }

    if (captured || bestName) {
      return {
        name: bestName || undefined,
        ...(captured || {}),
      };
    }
  }

  return null;
})()`;

async function imageUrlToDataUrl(
  src: string,
  ses: Electron.Session
): Promise<string | undefined> {
  try {
    let img: Electron.NativeImage | null = null;
    if (src.startsWith('data:image/')) {
      img = nativeImage.createFromDataURL(src);
    } else if (src.startsWith('http://') || src.startsWith('https://')) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await ses.fetch(src, { signal: controller.signal });
        if (!res.ok) return undefined;
        const arrBuf = await res.arrayBuffer();
        img = nativeImage.createFromBuffer(Buffer.from(arrBuf));
      } finally {
        clearTimeout(timer);
      }
    }

    if (!img || img.isEmpty()) return undefined;
    const resized = img.resize({ width: 96, height: 96 });
    const jpeg = resized.toJPEG(88);
    if (jpeg.length > 0) {
      return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
    }
    return resized.toDataURL();
  } catch {
    return undefined;
  }
}

export async function extractAndSyncProfile(
  wc: Electron.WebContents,
  ses: Electron.Session
): Promise<{ name?: string; avatarUrl?: string } | null> {
  if (wc.isDestroyed()) return null;
  try {
    const raw = (await wc.executeJavaScript(
      EXTRACT_PROFILE_SCRIPT,
      true
    )) as RawProfileMatch | null;
    if (!raw) return null;

    let avatarUrl = raw.avatarDataUrl;
    if (!avatarUrl && raw.avatarSrc) {
      avatarUrl = await imageUrlToDataUrl(raw.avatarSrc, ses);
    }

    if (!raw.name && !avatarUrl) return null;
    return {
      name: raw.name,
      avatarUrl,
    };
  } catch {
    return null;
  }
}
