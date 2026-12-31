import { EmbedBuilder } from 'discord.js';
import { messageCatalogs } from './catalog.js';
import { settingsStore } from '../settings/store.js';
import type { EmbedTemplate, Locale } from '../settings/store.js';
import { getGuildTheme } from '../settings/theme.js';

export type MessageVariables = Record<string, string | number>;

export interface RenderedMessage {
  content?: string;
  embeds?: EmbedBuilder[];
  allowedMentions: { parse: [] };
}

export function localizedDescription(guildId: string, key: string) {
  return {
    value: text(guildId, key),
    localizations: {
      'en-US': text(guildId, key, {}, 'en'),
      uk: text(guildId, key, {}, 'uk'),
    },
  };
}

function interpolate(value: string, variables: MessageVariables): string {
  return value.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) =>
    Object.hasOwn(variables, key) ? String(variables[key]) : match,
  );
}

function renderEmbed(template: EmbedTemplate, variables: MessageVariables, guildId: string): EmbedBuilder {
  const theme = getGuildTheme(guildId);
  const embed = new EmbedBuilder();
  if (template.title !== undefined) embed.setTitle(interpolate(template.title, variables));
  if (template.description !== undefined) embed.setDescription(interpolate(template.description, variables));
  embed.setColor(template.color ?? theme.accentColor);
  if (template.url !== undefined) embed.setURL(interpolate(template.url, variables));
  if (template.author?.name) {
    embed.setAuthor({
      name: interpolate(template.author.name, variables),
      ...(template.author.url ? { url: interpolate(template.author.url, variables) } : {}),
      ...(template.author.iconUrl ? { iconURL: interpolate(template.author.iconUrl, variables) } : {}),
    });
  }
  if (template.footer?.text) {
    embed.setFooter({
      text: interpolate(template.footer.text, variables),
      ...(template.footer.iconUrl ? { iconURL: interpolate(template.footer.iconUrl, variables) } : {}),
    });
  } else if (theme.footerText) {
    embed.setFooter({
      text: interpolate(theme.footerText, variables),
      ...(theme.footerIconUrl ? { iconURL: interpolate(theme.footerIconUrl, variables) } : {}),
    });
  }
  if (template.thumbnailUrl) embed.setThumbnail(interpolate(template.thumbnailUrl, variables));
  if (template.imageUrl) embed.setImage(interpolate(template.imageUrl, variables));
  if (template.fields?.length) {
    embed.addFields(
      template.fields.map((field) => ({
        name: interpolate(field.name, variables),
        value: interpolate(field.value, variables),
        ...(field.inline === undefined ? {} : { inline: field.inline }),
      })),
    );
  }
  return embed;
}

function hasEmbedContent(template: EmbedTemplate): boolean {
  return Boolean(
    template.title || template.description || template.url || template.thumbnailUrl || template.imageUrl ||
    template.author?.name || template.footer?.text || template.fields?.length,
  );
}

export function text(
  guildId: string,
  key: string,
  variables: MessageVariables = {},
  locale: Locale = settingsStore.getLocale(guildId),
): string {
  const override = settingsStore.getTranslation(guildId, key, locale);
  const definition = messageCatalogs[locale][key] ?? messageCatalogs.en[key];
  const source = override?.content ?? definition?.content ?? (definition ? '' : key);
  return interpolate(source, variables);
}

export function renderMessage(
  guildId: string,
  key: string,
  variables: MessageVariables = {},
  locale: Locale = settingsStore.getLocale(guildId),
): RenderedMessage {
  const override = settingsStore.getTranslation(guildId, key, locale);
  const definition = messageCatalogs[locale][key] ?? messageCatalogs.en[key];
  const content = override?.content ?? definition?.content;
  const embedTemplate = override?.embedConfigured ? override.embed : definition?.embed;
  return {
    ...(content === undefined ? {} : { content: interpolate(content, variables) }),
    ...(embedTemplate && hasEmbedContent(embedTemplate)
      ? { embeds: [renderEmbed(embedTemplate, variables, guildId)] }
      : {}),
    allowedMentions: { parse: [] },
  };
}
