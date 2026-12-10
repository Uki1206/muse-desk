import { nativeImage } from 'electron';

interface RawProfileMatch {
  name?: string;
  avatarSrc?: string;
}

const EXTRACT_PROFILE_SCRIPT = `(() => {
  const BAD_NAME_RE = /^(muse|muse\\s*ai|musedam|home|settings|profile|account|login|sign\\s*in|sign\\s*up|register|welcome|chat|new\\s*chat|登录|注册|首页|设置|个人中心|账号|我的)$/i;
  const CLEAN_TEXT = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const isValidName = (s) => {
    const t = CLEAN_TEXT(s);
    if (!t || t.length < 2 || t.length > 36) return false;
    if (BAD_NAME_RE.test(t)) return false;
    if (/^https?:\\/\\//i.test(t)) return false;
    if (/^\\d+$/.test(t)) return false;
    return true;
  };

  let bestAvatar = null;
  let bestScore = -1;
  let bestImgEl = null;

  const imgs = Array.from(document.querySelectorAll('img'));
  for (const img of imgs) {
    const src = img.currentSrc || img.getAttribute('src') || '';
    if (!src || src.startsWith('data:image/svg+xml')) continue;
    const rect = img.getBoundingClientRect();
    const w = rect.width || img.naturalWidth || 0;
    const h = rect.height || img.naturalHeight || 0;
    if (w < 24 || h < 24 || w > 900 || h > 900) continue;
    const ratio = w / h;
    if (ratio < 0.65 || ratio > 1.55) continue;

    const sig = [
      img.alt || '',
      img.className || '',
      img.id || '',
      img.getAttribute('data-testid') || '',
      img.getAttribute('aria-label') || '',
      src,
      img.parentElement?.className || '',
      img.parentElement?.getAttribute('data-testid') || '',
    ].join(' ').toLowerCase();

    if (/favicon|brand-logo|site-logo|wordmark|qr-code|qrcode/i.test(sig)) continue;

    let score = 0;
    if (/avatar|portrait|mascot|character|persona|headimg|pfp|profile-img|user-img/i.test(sig)) score += 6;
    if (/muse|companion|agent/i.test(sig)) score += 4;
    const style = window.getComputedStyle(img);
    const radius = parseFloat(style.borderRadius) || 0;
    if (style.borderRadius.includes('%') || radius >= w * 0.25) score += 2;
    if (img.closest('aside, header, nav, [class*="sidebar" i], [class*="profile" i], [class*="account" i], [class*="muse" i], [class*="persona" i]')) {
      score += 3;
    }
    if (w >= 32 && w <= 260) score += 1;

    if (score > bestScore && score >= 4) {
      bestScore = score;
      bestAvatar = src;
      bestImgEl = img;
    }
  }

  let bestName = '';
  const nameSelectors = [
    '[data-testid*="muse-name" i]',
    '[data-testid*="character-name" i]',
    '[data-testid*="persona-name" i]',
    '[data-testid*="profile-name" i]',
    '[data-testid*="user-name" i]',
    '[data-testid*="username" i]',
    '[class*="museName" i]',
    '[class*="muse-name" i]',
    '[class*="characterName" i]',
    '[class*="character-name" i]',
    '[class*="personaName" i]',
    '[class*="persona-name" i]',
    '[class*="nickname" i]',
    '[class*="userName" i]',
    '[class*="user-name" i]',
    '[class*="displayName" i]',
    '[class*="accountName" i]',
  ];

  for (const sel of nameSelectors) {
    try {
      const els = document.querySelectorAll(sel);
      for (const el of els) {
        const text = CLEAN_TEXT(el.textContent);
        if (isValidName(text)) {
          bestName = text;
          break;
        }
      }
      if (bestName) break;
    } catch {}
  }

  // Try text near matched avatar container if no semantic selector matched
  if (!bestName && bestImgEl) {
    const container = bestImgEl.closest('a, button, [class*="profile" i], [class*="account" i], [class*="user" i], [class*="muse" i], [class*="card" i], div');
    if (container) {
      const candidates = container.querySelectorAll('h1, h2, h3, h4, strong, span, p, div');
      for (const node of candidates) {
        if (node.children.length > 0) continue;
        const text = CLEAN_TEXT(node.textContent);
        if (isValidName(text) && !text.includes('@')) {
          bestName = text;
          break;
        }
      }
    }
  }

  // Fallback: image alt text if meaningful
  if (!bestName && bestImgEl && isValidName(bestImgEl.alt)) {
    bestName = CLEAN_TEXT(bestImgEl.alt).replace(/('s)?\\s*(avatar|profile|portrait|头像)$/i, '').trim();
    if (!isValidName(bestName)) bestName = '';
  }

  return {
    name: bestName || undefined,
    avatarSrc: bestAvatar || undefined,
  };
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
    const jpeg = resized.toJPEG(86);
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
    if (!raw || (!raw.name && !raw.avatarSrc)) return null;

    const avatarUrl = raw.avatarSrc
      ? await imageUrlToDataUrl(raw.avatarSrc, ses)
      : undefined;

    if (!raw.name && !avatarUrl) return null;
    return {
      name: raw.name,
      avatarUrl,
    };
  } catch {
    return null;
  }
}
