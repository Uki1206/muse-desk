import type { AccentColorKey } from './types';

export interface AccentPalette {
  key: AccentColorKey;
  label: string;
  hex: string;
  gradient: string;
  softBg: string;
  ring: string;
}

export const ACCENT_PALETTES: Record<AccentColorKey, AccentPalette> = {
  iris: {
    key: 'iris',
    label: '暮紫蓝',
    hex: '#5B5CE6',
    gradient: 'linear-gradient(135deg, #6E72FA 0%, #4E4BD8 100%)',
    softBg: 'rgba(91, 92, 230, 0.12)',
    ring: 'rgba(91, 92, 230, 0.32)',
  },
  sage: {
    key: 'sage',
    label: '鼠尾草',
    hex: '#2F9E77',
    gradient: 'linear-gradient(135deg, #43B98E 0%, #248562 100%)',
    softBg: 'rgba(47, 158, 119, 0.12)',
    ring: 'rgba(47, 158, 119, 0.32)',
  },
  sky: {
    key: 'sky',
    label: '晴空蓝',
    hex: '#2E89E6',
    gradient: 'linear-gradient(135deg, #4BA3FA 0%, #2271C9 100%)',
    softBg: 'rgba(46, 137, 230, 0.12)',
    ring: 'rgba(46, 137, 230, 0.32)',
  },
  rose: {
    key: 'rose',
    label: '山茶粉',
    hex: '#DE587C',
    gradient: 'linear-gradient(135deg, #F27294 0%, #C63F64 100%)',
    softBg: 'rgba(222, 88, 124, 0.12)',
    ring: 'rgba(222, 88, 124, 0.32)',
  },
  amber: {
    key: 'amber',
    label: '琥珀金',
    hex: '#D9822B',
    gradient: 'linear-gradient(135deg, #F09C42 0%, #BF6B1B 100%)',
    softBg: 'rgba(217, 130, 43, 0.12)',
    ring: 'rgba(217, 130, 43, 0.32)',
  },
  plum: {
    key: 'plum',
    label: '烟霞紫',
    hex: '#8C5CE6',
    gradient: 'linear-gradient(135deg, #A376FA 0%, #7344CC 100%)',
    softBg: 'rgba(140, 92, 230, 0.12)',
    ring: 'rgba(140, 92, 230, 0.32)',
  },
  coral: {
    key: 'coral',
    label: '珊瑚橘',
    hex: '#E2694A',
    gradient: 'linear-gradient(135deg, #F58467 0%, #CA5032 100%)',
    softBg: 'rgba(226, 105, 74, 0.12)',
    ring: 'rgba(226, 105, 74, 0.32)',
  },
  slate: {
    key: 'slate',
    label: '星灰石',
    hex: '#596579',
    gradient: 'linear-gradient(135deg, #748299 0%, #465063 100%)',
    softBg: 'rgba(89, 101, 121, 0.12)',
    ring: 'rgba(89, 101, 121, 0.32)',
  },
};

export const ACCENT_LIST = Object.values(ACCENT_PALETTES);

export const URL_PRESETS = [
  { label: 'Muse AI', url: 'https://muse.ai', hint: 'muse.ai' },
  { label: 'MuseAI 国内版', url: 'https://www.museai.cc', hint: 'museai.cc' },
  { label: 'MuseDAM', url: 'https://www.musedam.cc', hint: 'musedam.cc' },
];
