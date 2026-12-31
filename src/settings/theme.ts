import { settingsStore } from './store.js';

export interface GuildTheme {
  accentColor: number;
  footerText: string | null;
  footerIconUrl: string | null;
}

const defaultAccentColor = 0x5865f2;

export function getGuildTheme(guildId: string): GuildTheme {
  const rawColor = settingsStore.getValue(guildId, 'theme.accent-color');
  const normalizedColor = rawColor?.replace(/^#/, '');
  const accentColor = normalizedColor && /^[\da-f]{6}$/i.test(normalizedColor)
    ? Number.parseInt(normalizedColor, 16)
    : defaultAccentColor;
  return {
    accentColor,
    footerText: settingsStore.getValue(guildId, 'theme.footer-text') ?? null,
    footerIconUrl: settingsStore.getValue(guildId, 'theme.footer-icon-url') ?? null,
  };
}
