import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    background: '#F8FAFC',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EFF6FF',
    textSecondary: '#64748B',
    primary: '#0B5ED7',
    primaryDark: '#094BB0',
    primaryLight: '#DBEAFE',
    border: '#E2E8F0',
    success: '#059669',
    successBg: '#ECFDF5',
    warning: '#D97706',
    warningBg: '#FFFBEB',
    danger: '#DC2626',
    dangerBg: '#FEF2F2',
    dealerAccent: '#6D28D9',
    dealerBg: '#F5F3FF',
    tint: '#0B5ED7',
  },
  dark: {
    text: '#F8FAFC',
    background: '#020617',
    backgroundElement: '#0F172A',
    backgroundSelected: '#1E293B',
    textSecondary: '#94A3B8',
    primary: '#3B82F6',
    primaryDark: '#2563EB',
    primaryLight: '#1E3A8A',
    border: '#1E293B',
    success: '#10B981',
    successBg: '#064E3B',
    warning: '#F59E0B',
    warningBg: '#451A03',
    danger: '#EF4444',
    dangerBg: '#450A0A',
    dealerAccent: '#A78BFA',
    dealerBg: '#2E1065',
    tint: '#3B82F6',
  },
} as const;

export type ThemePalette = typeof Colors.light | typeof Colors.dark;
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 16 }) ?? 0;
export const MaxContentWidth = 860;
