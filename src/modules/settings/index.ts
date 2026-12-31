import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  Client,
  DiscordAPIError,
  Events,
  InteractionContextType,
  MessageFlags,
  ModalBuilder,
  PermissionFlagsBits,
  RoleSelectMenuBuilder,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import type {
  Guild,
  InteractionEditReplyOptions,
  MessageActionRowComponentBuilder,
  MessageComponentInteraction,
} from 'discord.js';
import type { Command } from '../../core/command.js';
import { messageCatalogs } from '../../i18n/catalog.js';
import { localizedDescription, renderMessage, text } from '../../i18n/render.js';
import { settingsStore } from '../../settings/store.js';
import type { EmbedTemplate, Locale } from '../../settings/store.js';
import { getGuildTheme } from '../../settings/theme.js';

const sectionId = 'settings:section';
const languageActionId = 'settings:language:action';
const themeActionId = 'settings:theme:action';
const localeId = 'settings:locale';
const themeEditId = 'settings:theme:edit';
const welcomeChannelId = 'settings:welcome:channel';
const welcomeTextId = 'settings:welcome:text';
const welcomeActionId = 'settings:welcome:action';
const welcomeEmbedActionId = 'settings:welcome:embed-action';
const ticketRoleId = 'settings:tickets:role';
const ticketActionId = 'settings:tickets:action';
const moderationChannelId = 'settings:moderation:channel';
const moderationActionId = 'settings:moderation:action';
const translationLocalePrefix = 'settings:translations:locale:';
const translationCategoryPrefix = 'settings:translations:category:';
const translationMessagePrefix = 'settings:translations:message:';
const translationModalPrefix = 'settings:translations:modal:';
const translationNavigationPrefix = 'settings:translations:navigation:';
const translationEntryActionPrefix = 'settings:translations:entry-action:';
const embedMainModalPrefix = 'settings:message-embed:main:';
const embedDetailsModalPrefix = 'settings:message-embed:details:';
const embedFieldsModalPrefix = 'settings:message-embed:fields:';
const translationCategories = ['common', 'welcome', 'ticket', 'moderation', 'settings'] as const;
type TranslationCategory = (typeof translationCategories)[number];

export const settingsCommand: Command = {
  dataFor(guildId: string) {
    return new SlashCommandBuilder()
    .setName('settings')
    .setDescription(localizedDescription(guildId, 'settings.command-description').value)
    .setDescriptionLocalizations(localizedDescription(guildId, 'settings.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await interaction.editReply(homePanel(interaction.guildId));
  },
};

function homePanel(guildId: string) {
  const locale = settingsStore.getLocale(guildId);
  const menu = new StringSelectMenuBuilder()
    .setCustomId(sectionId)
    .setPlaceholder(text(guildId, 'settings.home', {}, locale))
    .addOptions(
      { label: text(guildId, 'settings.section.language', {}, locale), value: 'language' },
      { label: text(guildId, 'settings.section.welcome', {}, locale), value: 'welcome' },
      { label: text(guildId, 'settings.section.tickets', {}, locale), value: 'tickets' },
      { label: text(guildId, 'settings.section.moderation', {}, locale), value: 'moderation' },
      { label: text(guildId, 'settings.section.translations', {}, locale), value: 'translations' },
    );
  return {
    content: text(guildId, 'settings.home', {}, locale),
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)],
  };
}

function actionMenu(guildId: string, customId: string, options: Array<{ label: string; value: string }>) {
  return new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(text(guildId, 'settings.action.prompt'))
    .addOptions(options);
}

async function updatePanel(
  interaction: MessageComponentInteraction<'cached'>,
  build: () => InteractionEditReplyOptions,
): Promise<void> {
  await interaction.deferUpdate();
  await interaction.editReply(build());
}

function languagePanel(guildId: string, updated = false) {
  const locale = settingsStore.getLocale(guildId);
  const menu = new StringSelectMenuBuilder()
    .setCustomId(localeId)
    .setPlaceholder(text(guildId, 'settings.language.prompt', {}, locale))
    .addOptions(
      { label: 'Українська', value: 'uk', default: locale === 'uk' },
      { label: 'English', value: 'en', default: locale === 'en' },
    );
  const actions = actionMenu(guildId, languageActionId, [
    { label: text(guildId, 'settings.section.theme', {}, locale), value: 'theme' },
    { label: text(guildId, 'settings.back', {}, locale), value: 'back' },
  ]);
  return {
    content: text(guildId, updated ? 'settings.language.updated' : 'settings.language.prompt', {}, locale),
    components: [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(actions),
    ],
  };
}

function themePanel(guildId: string, resetDone = false) {
  const locale = settingsStore.getLocale(guildId);
  const theme = getGuildTheme(guildId);
  const color = `#${theme.accentColor.toString(16).padStart(6, '0').toUpperCase()}`;
  const footer = theme.footerText ?? text(guildId, 'settings.channel.none', {}, locale);
  const actions = actionMenu(guildId, themeActionId, [
    { label: text(guildId, 'settings.theme.edit', {}, locale), value: 'edit' },
    { label: text(guildId, 'settings.theme.reset', {}, locale), value: 'reset' },
    { label: text(guildId, 'settings.back', {}, locale), value: 'back' },
  ]);
  return {
    content: resetDone
      ? text(guildId, 'settings.theme.reset-done', {}, locale)
      : text(guildId, 'settings.theme.summary', { color, footer }, locale),
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(actions)],
    allowedMentions: { parse: [] as const },
  };
}

function welcomePanel(guildId: string, guild: Guild) {
  const locale = settingsStore.getLocale(guildId);
  const options = settingsStore.getMessageOptions(guildId, 'welcome');
  const channelId = options.channelId;
  const status = text(guildId, options.enabled ? 'settings.welcome.enabled' : 'settings.welcome.disabled', {}, locale);
  const channel = channelId ? `<#${channelId}>` : text(guildId, 'settings.channel.none', {}, locale);
  const channelMenu = new ChannelSelectMenuBuilder()
    .setCustomId(welcomeChannelId)
    .setPlaceholder(text(guildId, 'settings.channel.prompt', {}, locale))
    .setChannelTypes(ChannelType.GuildText);
  const actions = actionMenu(guildId, welcomeActionId, [
    { label: text(guildId, 'settings.welcome.edit-text', {}, locale), value: 'text' },
    { label: text(guildId, 'settings.welcome.embed-settings', {}, locale), value: 'embed' },
    { label: text(guildId, 'settings.welcome.preview', {}, locale), value: 'preview' },
    {
      label: text(guildId, options.enabled ? 'settings.welcome.toggle.disable' : 'settings.welcome.toggle.enable', {}, locale),
      value: 'toggle',
    },
    { label: text(guildId, 'settings.back', {}, locale), value: 'back' },
  ]);

  return {
    content: text(guildId, 'settings.welcome.summary', { status, channel }, locale),
    components: [
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(channelMenu),
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(actions),
    ],
    allowedMentions: { parse: [] as const },
  };
}

function welcomeEmbedPanel(guildId: string) {
  const locale = settingsStore.getLocale(guildId);
  const actions = actionMenu(guildId, welcomeEmbedActionId, [
    { label: text(guildId, 'settings.welcome.edit-embed', {}, locale), value: 'main' },
    { label: text(guildId, 'settings.welcome.edit-details', {}, locale), value: 'details' },
    { label: text(guildId, 'settings.welcome.edit-fields', {}, locale), value: 'fields' },
    { label: text(guildId, 'settings.back', {}, locale), value: 'back' },
  ]);
  return {
    content: text(guildId, 'settings.welcome.embed-summary', {}, locale),
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(actions)],
  };
}

function translationPanel(
  guildId: string,
  targetLocale: Locale,
  category?: TranslationCategory,
  page = 0,
) {
  const uiLocale = settingsStore.getLocale(guildId);
  const localeMenu = new StringSelectMenuBuilder()
    .setCustomId(`${translationLocalePrefix}${category ?? 'none'}:${page}`)
    .setPlaceholder(text(guildId, 'settings.translation.locale-prompt', {}, uiLocale))
    .addOptions(
      { label: 'Українська', value: 'uk', default: targetLocale === 'uk' },
      { label: 'English', value: 'en', default: targetLocale === 'en' },
    );
  const categoryMenu = new StringSelectMenuBuilder()
    .setCustomId(`${translationCategoryPrefix}${targetLocale}`)
    .setPlaceholder(text(guildId, 'settings.translation.category-prompt', {}, uiLocale))
    .addOptions(translationCategories.map((value) => ({
      label: text(guildId, `settings.translation.category.${value}`, {}, uiLocale),
      value,
      default: value === category,
    })));
  const components: ActionRowBuilder<MessageActionRowComponentBuilder>[] = [
    new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(localeMenu),
    new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(categoryMenu),
  ];

  if (category) {
    const keys = Object.keys(messageCatalogs.en).filter((key) => key.startsWith(`${category}.`));
    const pageCount = Math.max(1, Math.ceil(keys.length / 25));
    const selectedPage = Math.min(Math.max(page, 0), pageCount - 1);
    const messageMenu = new StringSelectMenuBuilder()
      .setCustomId(`${translationMessagePrefix}${targetLocale}:${category}:${selectedPage}`)
      .setPlaceholder(text(guildId, 'settings.translation.message-prompt', {}, uiLocale))
      .addOptions(keys.slice(selectedPage * 25, selectedPage * 25 + 25).map((key) => ({
        label: shorten(text(guildId, key, {}, targetLocale)) || key,
        description: key,
        value: key,
      })));
    components.push(new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(messageMenu));

    const navigationOptions: Array<{ label: string; value: string }> = [];
    if (selectedPage > 0) {
      navigationOptions.push({
        label: text(guildId, 'settings.translation.previous', {}, uiLocale),
        value: 'previous',
      });
    }
    if (selectedPage < pageCount - 1) {
      navigationOptions.push({
        label: text(guildId, 'settings.translation.next', {}, uiLocale),
        value: 'next',
      });
    }
    navigationOptions.push({ label: text(guildId, 'settings.back', {}, uiLocale), value: 'back' });
    components.push(new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      actionMenu(
        guildId,
        `${translationNavigationPrefix}${targetLocale}:${category}:${selectedPage}`,
        navigationOptions,
      ),
    ));
  } else {
    components.push(new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
      actionMenu(guildId, 'settings:translations:back', [
        { label: text(guildId, 'settings.back', {}, uiLocale), value: 'back' },
      ]),
    ));
  }

  return {
    content: text(guildId, 'settings.translation.prompt', {}, uiLocale),
    components,
    allowedMentions: { parse: [] as const },
  };
}

function ticketSettingsPanel(guildId: string, guild: Guild) {
  const locale = settingsStore.getLocale(guildId);
  const roleId = settingsStore.getValue(guildId, 'tickets.support-role-id') ?? null;
  const roleName = roleId ? guild.roles.cache.get(roleId)?.name ?? `<@&${roleId}>` : text(guildId, 'settings.channel.none', {}, locale);
  const roleMenu = new RoleSelectMenuBuilder()
    .setCustomId(ticketRoleId)
    .setPlaceholder(text(guildId, 'settings.tickets.role.prompt', {}, locale));
  const actions = actionMenu(guildId, ticketActionId, [
    { label: text(guildId, 'settings.tickets.role.clear', {}, locale), value: 'clear' },
    { label: text(guildId, 'settings.back', {}, locale), value: 'back' },
  ]);
  return {
    content: text(guildId, 'settings.tickets.summary', { role: roleName }, locale),
    components: [
      new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(roleMenu),
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(actions),
    ],
    allowedMentions: { parse: [] as const },
  };
}

function moderationSettingsPanel(guildId: string, guild: Guild) {
  const locale = settingsStore.getLocale(guildId);
  const channelId = settingsStore.getValue(guildId, 'moderation.log-channel-id') ?? null;
  const channel = channelId ? `<#${channelId}>` : text(guildId, 'settings.channel.none', {}, locale);
  const channelMenu = new ChannelSelectMenuBuilder()
    .setCustomId(moderationChannelId)
    .setPlaceholder(text(guildId, 'settings.moderation.channel.prompt', {}, locale))
    .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement);
  const actions = actionMenu(guildId, moderationActionId, [
    { label: text(guildId, 'settings.moderation.channel.clear', {}, locale), value: 'clear' },
    { label: text(guildId, 'settings.back', {}, locale), value: 'back' },
  ]);
  return {
    content: text(guildId, 'settings.moderation.summary', { channel }, locale),
    components: [
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(channelMenu),
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(actions),
    ],
    allowedMentions: { parse: [] as const },
  };
}

function translationEntryPanel(
  guildId: string,
  targetLocale: Locale,
  category: TranslationCategory,
  page: number,
  key: string,
) {
  const uiLocale = settingsStore.getLocale(guildId);
  const override = settingsStore.getTranslation(guildId, key, targetLocale);
  const current = text(guildId, key, {}, targetLocale);
  const status = override?.content !== null && override?.content !== undefined
    ? text(guildId, 'settings.translation.custom', {}, uiLocale)
    : text(guildId, 'settings.translation.default', {}, uiLocale);
  const actions: Array<{ label: string; value: string }> = [
    { label: text(guildId, 'settings.translation.edit', {}, uiLocale), value: 'edit' },
  ];
  if (isEmbeddableMessage(key)) {
    actions.push(
      { label: text(guildId, 'settings.translation.edit-embed', {}, uiLocale), value: 'embed' },
      { label: text(guildId, 'settings.translation.edit-embed-details', {}, uiLocale), value: 'embed-details' },
      { label: text(guildId, 'settings.translation.edit-embed-fields', {}, uiLocale), value: 'embed-fields' },
    );
  }
  actions.push({ label: text(guildId, 'settings.translation.reset', {}, uiLocale), value: 'reset' });
  actions.push({ label: text(guildId, 'settings.translation.preview', {}, uiLocale), value: 'preview' });
  if (isEmbeddableMessage(key)) {
    actions.push({ label: text(guildId, 'settings.translation.reset-embed', {}, uiLocale), value: 'reset-embed' });
  }
  actions.push({ label: text(guildId, 'settings.back', {}, uiLocale), value: 'back' });
  return {
    content: `**${key}**\n${status}\n\n${current.slice(0, 1600)}`,
    components: [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        actionMenu(guildId, `${translationEntryActionPrefix}${targetLocale}:${category}:${page}:${key}`, actions),
      ),
    ],
    allowedMentions: { parse: [] as const },
  };
}

function isEmbeddableMessage(key: string): boolean {
  return new Set([
    'common.command-error', 'common.ticket-error', 'welcome.message',
    'ticket.panel.text-channel-only', 'ticket.panel.message', 'ticket.panel.published',
    'ticket.unconfigured', 'ticket.already-creating', 'ticket.already-open',
    'ticket.close.denied', 'ticket.close.announcement', 'ticket.thread.prompt', 'ticket.created',
    'moderation.kick.unable', 'moderation.kick.success', 'moderation.ban.unable',
    'moderation.ban.success', 'moderation.unban.success', 'moderation.timeout.invalid-duration',
    'moderation.timeout.unable', 'moderation.timeout.success', 'moderation.untimeout.unable',
    'moderation.untimeout.success', 'moderation.clear.unavailable', 'moderation.clear.success',
    'moderation.warn.unable', 'moderation.warn.success', 'moderation.warnings.empty',
    'moderation.unwarn.removed', 'moderation.unwarn.missing', 'moderation.log.entry',
  ]).has(key);
}

function shorten(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, 100);
}

function parseCategory(value: string | undefined): TranslationCategory | undefined {
  return translationCategories.find((category) => category === value);
}

function translationTextLimit(key: string): number {
  return key.endsWith('.command-description') || key.startsWith('moderation.option.') ? 100 : 2000;
}

export function registerSettings(client: Client, refreshCommands: (guildId: string) => Promise<void>): void {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.inCachedGuild() || !('customId' in interaction)) return;
    if (!interaction.customId.startsWith('settings:')) return;

    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({
        content: text(interaction.guildId, 'settings.permission-required'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const guildId = interaction.guildId;
    try {
      if (interaction.isStringSelectMenu()) {
        if (interaction.customId === sectionId) {
          const section = interaction.values[0];
          const panel = section === 'language'
            ? languagePanel(guildId)
            : section === 'welcome'
              ? welcomePanel(guildId, interaction.guild)
              : section === 'tickets'
                ? ticketSettingsPanel(guildId, interaction.guild)
                : section === 'moderation'
                  ? moderationSettingsPanel(guildId, interaction.guild)
              : translationPanel(guildId, settingsStore.getLocale(guildId));
          await updatePanel(interaction, () => panel);
          return;
        }
        if (interaction.customId === localeId) {
          settingsStore.setLocale(guildId, interaction.values[0] as Locale);
          await interaction.deferUpdate();
          await refreshCommands(guildId);
          await interaction.editReply(languagePanel(guildId, true));
          return;
        }
        if (interaction.customId.startsWith(translationLocalePrefix)) {
          const [categoryValue, pageValue] = interaction.customId.slice(translationLocalePrefix.length).split(':');
          await updatePanel(interaction, () => translationPanel(
            guildId,
            interaction.values[0] as Locale,
            parseCategory(categoryValue),
            Number(pageValue),
          ));
          return;
        }
        if (interaction.customId.startsWith(translationCategoryPrefix)) {
          const targetLocale = interaction.customId.slice(translationCategoryPrefix.length) as Locale;
          await updatePanel(interaction, () => translationPanel(guildId, targetLocale, parseCategory(interaction.values[0]), 0));
          return;
        }
        if (interaction.customId.startsWith(translationMessagePrefix)) {
          const [localeValue, categoryValue, pageValue] = interaction.customId.slice(translationMessagePrefix.length).split(':');
          const category = parseCategory(categoryValue);
          if (!category) return;
          await updatePanel(interaction, () => translationEntryPanel(
            guildId,
            localeValue as Locale,
            category,
            Number(pageValue),
            interaction.values[0],
          ));
          return;
        }
        if (interaction.customId === languageActionId) {
          await updatePanel(interaction, () => interaction.values[0] === 'theme' ? themePanel(guildId) : homePanel(guildId));
          return;
        }
        if (interaction.customId === themeActionId) {
          const action = interaction.values[0];
          if (action === 'edit') {
            await interaction.showModal(themeModal(guildId));
          } else if (action === 'reset') {
            settingsStore.setValue(guildId, 'theme.accent-color', null);
            settingsStore.setValue(guildId, 'theme.footer-text', null);
            settingsStore.setValue(guildId, 'theme.footer-icon-url', null);
            await updatePanel(interaction, () => themePanel(guildId, true));
          } else {
            await updatePanel(interaction, () => homePanel(guildId));
          }
          return;
        }
        if (interaction.customId === welcomeActionId) {
          const action = interaction.values[0];
          if (action === 'text') {
            await interaction.showModal(welcomeTextModal(guildId));
          } else if (action === 'embed') {
            await updatePanel(interaction, () => welcomeEmbedPanel(guildId));
          } else if (action === 'preview') {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });
            const preview = welcomePreview(guildId, interaction.guild, interaction.user.id, interaction.user.username);
            await interaction.editReply({
              ...(preview.content?.trim() || preview.embeds?.length
                ? preview
                : { content: text(guildId, 'settings.preview-empty') }),
            });
          } else if (action === 'toggle') {
            const options = settingsStore.getMessageOptions(guildId, 'welcome');
            settingsStore.setMessageOptions(guildId, 'welcome', { ...options, enabled: !options.enabled });
            await updatePanel(interaction, () => welcomePanel(guildId, interaction.guild));
          } else {
            await updatePanel(interaction, () => homePanel(guildId));
          }
          return;
        }
        if (interaction.customId === welcomeEmbedActionId) {
          const action = interaction.values[0];
          const locale = settingsStore.getLocale(guildId);
          if (action === 'main') {
            await interaction.showModal(embedMainModal(guildId, locale, 'welcome.message'));
          } else if (action === 'details') {
            await interaction.showModal(embedDetailsModal(guildId, locale, 'welcome.message'));
          } else if (action === 'fields') {
            await interaction.showModal(embedFieldsModal(guildId, locale, 'welcome.message'));
          } else {
            await updatePanel(interaction, () => welcomePanel(guildId, interaction.guild));
          }
          return;
        }
        if (interaction.customId === ticketActionId) {
          if (interaction.values[0] === 'clear') {
            settingsStore.setValue(guildId, 'tickets.support-role-id', null);
            await updatePanel(interaction, () => ticketSettingsPanel(guildId, interaction.guild));
          } else {
            await updatePanel(interaction, () => homePanel(guildId));
          }
          return;
        }
        if (interaction.customId === moderationActionId) {
          if (interaction.values[0] === 'clear') {
            settingsStore.setValue(guildId, 'moderation.log-channel-id', null);
            await updatePanel(interaction, () => moderationSettingsPanel(guildId, interaction.guild));
          } else {
            await updatePanel(interaction, () => homePanel(guildId));
          }
          return;
        }
        if (interaction.customId === 'settings:translations:back') {
          await updatePanel(interaction, () => homePanel(guildId));
          return;
        }
        if (interaction.customId.startsWith(translationNavigationPrefix)) {
          const [localeValue, categoryValue, pageValue] = interaction.customId.slice(translationNavigationPrefix.length).split(':');
          const category = parseCategory(categoryValue);
          const page = Number(pageValue);
          const action = interaction.values[0];
          if (action === 'back') {
            await updatePanel(interaction, () => homePanel(guildId));
          } else if (category) {
            await updatePanel(interaction, () => translationPanel(
              guildId,
              localeValue as Locale,
              category,
              page + (action === 'next' ? 1 : -1),
            ));
          }
          return;
        }
        if (interaction.customId.startsWith(translationEntryActionPrefix)) {
          const [localeValue, categoryValue, pageValue, ...keyParts] = interaction.customId
            .slice(translationEntryActionPrefix.length)
            .split(':');
          const category = parseCategory(categoryValue);
          const key = keyParts.join(':');
          if (!category || !key) return;
          const targetLocale = localeValue as Locale;
          const page = Number(pageValue);
          const action = interaction.values[0];
          if (action === 'back') {
            await updatePanel(interaction, () => translationPanel(guildId, targetLocale, category, page));
          } else if (action === 'edit') {
            const limit = translationTextLimit(key);
            const currentText = text(guildId, key, {}, targetLocale);
            if (currentText.length > limit) {
              await interaction.reply({
                content: text(guildId, 'settings.translation.too-long', { limit }),
                flags: MessageFlags.Ephemeral,
              });
            } else {
              await interaction.showModal(translationTextModal(guildId, targetLocale, key, currentText, limit));
            }
          } else if (action === 'embed') {
            await interaction.showModal(embedMainModal(guildId, targetLocale, key));
          } else if (action === 'embed-details') {
            await interaction.showModal(embedDetailsModal(guildId, targetLocale, key));
          } else if (action === 'embed-fields') {
            await interaction.showModal(embedFieldsModal(guildId, targetLocale, key));
          } else if (action === 'reset') {
            const current = settingsStore.getTranslation(guildId, key, targetLocale);
            settingsStore.setTranslation(guildId, key, targetLocale, {
              content: null,
              ...(current?.embedConfigured ? { embed: current.embed } : {}),
            });
            await interaction.deferUpdate();
            await refreshCommands(guildId);
            await interaction.editReply(translationEntryPanel(guildId, targetLocale, category, page, key));
          } else if (action === 'reset-embed') {
            const current = settingsStore.getTranslation(guildId, key, targetLocale);
            const definition = messageCatalogs[targetLocale][key] ?? messageCatalogs.en[key];
            settingsStore.setTranslation(guildId, key, targetLocale, {
              content: current?.content ?? null,
              embed: definition?.embed ?? null,
            });
            await interaction.deferUpdate();
            await interaction.editReply(translationEntryPanel(guildId, targetLocale, category, page, key));
          } else {
            await interaction.deferReply({ flags: MessageFlags.Ephemeral });
            const preview = renderMessage(guildId, key, {
              user: 'SampleUser',
              mention: `<@${interaction.user.id}>`,
              server: interaction.guild.name,
              member_count: interaction.guild.memberCount,
              thread: '#sample-ticket',
              supportRole: '123456789012345678',
              reason: 'Example reason',
              duration: '1h',
              count: 12,
              id: 1,
              date: 'today',
              moderator: interaction.user.toString(),
              target: 'SampleUser',
              action: 'Sample action',
            }, targetLocale);
            await interaction.editReply({
              ...(preview.content?.trim() || preview.embeds?.length
                ? preview
                : { content: text(guildId, 'settings.preview-empty') }),
            });
          }
          return;
        }
      }

      if (interaction.isChannelSelectMenu()) {
        if (interaction.customId === welcomeChannelId) {
          const options = settingsStore.getMessageOptions(guildId, 'welcome');
          settingsStore.setMessageOptions(guildId, 'welcome', { ...options, channelId: interaction.values[0] });
          await updatePanel(interaction, () => welcomePanel(guildId, interaction.guild));
          return;
        }
        if (interaction.customId === moderationChannelId) {
          settingsStore.setValue(guildId, 'moderation.log-channel-id', interaction.values[0]);
          await updatePanel(interaction, () => moderationSettingsPanel(guildId, interaction.guild));
          return;
        }
      }

      if (interaction.isRoleSelectMenu() && interaction.customId === ticketRoleId) {
        settingsStore.setValue(guildId, 'tickets.support-role-id', interaction.values[0]);
        await updatePanel(interaction, () => ticketSettingsPanel(guildId, interaction.guild));
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId === welcomeTextId) {
        const locale = settingsStore.getLocale(guildId);
        const current = settingsStore.getTranslation(guildId, 'welcome.message', locale);
        settingsStore.setTranslation(guildId, 'welcome.message', locale, {
          content: interaction.fields.getTextInputValue('content'),
          ...(current?.embedConfigured ? { embed: current.embed } : {}),
        });
        await interaction.reply({
          content: text(guildId, 'settings.saved', {}, locale),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId === `${themeEditId}:modal`) {
        const locale = settingsStore.getLocale(guildId);
        const color = optionalValue(interaction.fields.getTextInputValue('color'));
        const footer = optionalValue(interaction.fields.getTextInputValue('footer'));
        const footerIcon = optionalValue(interaction.fields.getTextInputValue('footer-icon'));
        if (color && !/^#[0-9a-f]{6}$/i.test(color)) {
          await interaction.reply({ content: text(guildId, 'settings.invalid-color', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        if (!isHttpUrlOrEmpty(footerIcon)) {
          await interaction.reply({ content: text(guildId, 'settings.invalid-url', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        settingsStore.setValue(guildId, 'theme.accent-color', color ?? null);
        settingsStore.setValue(guildId, 'theme.footer-text', footer ?? null);
        settingsStore.setValue(guildId, 'theme.footer-icon-url', footerIcon ?? null);
        await interaction.reply({ content: text(guildId, 'settings.saved', {}, locale), flags: MessageFlags.Ephemeral });
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId.startsWith(embedMainModalPrefix)) {
        const target = parseEmbedModalId(interaction.customId, embedMainModalPrefix);
        if (!target) return;
        const { locale, key } = target;
        const title = optionalValue(interaction.fields.getTextInputValue('title'));
        const description = optionalValue(interaction.fields.getTextInputValue('description'));
        const colorValue = optionalValue(interaction.fields.getTextInputValue('color'));
        const url = optionalValue(interaction.fields.getTextInputValue('url'));
        const imageUrl = optionalValue(interaction.fields.getTextInputValue('image'));
        if (colorValue && !/^#[0-9a-f]{6}$/i.test(colorValue)) {
          await interaction.reply({ content: text(guildId, 'settings.invalid-color', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        if (![url, imageUrl].every(isHttpUrlOrEmpty)) {
          await interaction.reply({ content: text(guildId, 'settings.invalid-url', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        const embed = currentMessageEmbed(guildId, key, locale);
        setOptional(embed, 'title', title);
        setOptional(embed, 'description', description);
        setOptional(embed, 'url', url);
        setOptional(embed, 'imageUrl', imageUrl);
        if (colorValue) embed.color = Number.parseInt(colorValue.slice(1), 16);
        else delete embed.color;
        if (!isValidEmbed(embed)) {
          await interaction.reply({ content: text(guildId, 'settings.embed-too-long', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        saveMessageEmbed(guildId, key, locale, embed);
        await interaction.reply({ content: text(guildId, 'settings.saved', {}, locale), flags: MessageFlags.Ephemeral });
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId.startsWith(embedDetailsModalPrefix)) {
        const target = parseEmbedModalId(interaction.customId, embedDetailsModalPrefix);
        if (!target) return;
        const { locale, key } = target;
        const authorName = optionalValue(interaction.fields.getTextInputValue('author'));
        const authorUrl = optionalValue(interaction.fields.getTextInputValue('author-url'));
        const authorIconUrl = optionalValue(interaction.fields.getTextInputValue('author-icon'));
        const footerText = optionalValue(interaction.fields.getTextInputValue('footer'));
        const footerIconUrl = optionalValue(interaction.fields.getTextInputValue('footer-icon'));
        if (![authorUrl, authorIconUrl, footerIconUrl].every(isHttpUrlOrEmpty)) {
          await interaction.reply({ content: text(guildId, 'settings.invalid-url', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        const embed = currentMessageEmbed(guildId, key, locale);
        const author = { ...embed.author };
        setOptional(author, 'name', authorName);
        setOptional(author, 'url', authorUrl);
        setOptional(author, 'iconUrl', authorIconUrl);
        if (Object.values(author).some(Boolean)) embed.author = author;
        else delete embed.author;
        const footer = { ...embed.footer };
        setOptional(footer, 'text', footerText);
        setOptional(footer, 'iconUrl', footerIconUrl);
        if (Object.values(footer).some(Boolean)) embed.footer = footer;
        else delete embed.footer;
        if (!isValidEmbed(embed)) {
          await interaction.reply({ content: text(guildId, 'settings.embed-too-long', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        saveMessageEmbed(guildId, key, locale, embed);
        await interaction.reply({ content: text(guildId, 'settings.saved', {}, locale), flags: MessageFlags.Ephemeral });
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId.startsWith(embedFieldsModalPrefix)) {
        const target = parseEmbedModalId(interaction.customId, embedFieldsModalPrefix);
        if (!target) return;
        const { locale, key } = target;
        const rawFields = interaction.fields.getTextInputValue('fields').trim();
        const thumbnailUrl = optionalValue(interaction.fields.getTextInputValue('thumbnail'));
        if (!isHttpUrlOrEmpty(thumbnailUrl)) {
          await interaction.reply({ content: text(guildId, 'settings.invalid-url', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        let fields: EmbedTemplate['fields'];
        try {
          const parsed: unknown = rawFields ? JSON.parse(rawFields) : [];
          if (!isEmbedFields(parsed)) throw new Error('Invalid embed fields');
          fields = parsed;
        } catch {
          await interaction.reply({ content: text(guildId, 'settings.invalid-fields', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        const embed = currentMessageEmbed(guildId, key, locale);
        if (fields.length) embed.fields = fields;
        else delete embed.fields;
        setOptional(embed, 'thumbnailUrl', thumbnailUrl);
        if (!isValidEmbed(embed)) {
          await interaction.reply({ content: text(guildId, 'settings.embed-too-long', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        saveMessageEmbed(guildId, key, locale, embed);
        await interaction.reply({ content: text(guildId, 'settings.saved', {}, locale), flags: MessageFlags.Ephemeral });
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId.startsWith(translationModalPrefix)) {
        const [localeValue, ...keyParts] = interaction.customId.slice(translationModalPrefix.length).split(':');
        const key = keyParts.join(':');
        const targetLocale = localeValue as Locale;
        const current = settingsStore.getTranslation(guildId, key, targetLocale);
        const content = interaction.fields.getTextInputValue('content');
        if (translationTextLimit(key) === 100 && !content.trim()) {
          await interaction.reply({
            content: text(guildId, 'settings.translation.empty-command-description'),
            flags: MessageFlags.Ephemeral,
          });
          return;
        }
        settingsStore.setTranslation(guildId, key, targetLocale, {
          content,
          ...(current?.embedConfigured ? { embed: current.embed } : {}),
        });
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await refreshCommands(guildId);
        await interaction.editReply(text(guildId, 'settings.saved'));
      }
    } catch (error) {
      if (error instanceof DiscordAPIError && error.code === 10062) {
        console.error(`Settings interaction ${interaction.customId} expired after ${Date.now() - interaction.createdTimestamp} ms`);
        return;
      }
      console.error(error);
      const reply = { content: text(guildId, 'common.command-error'), flags: MessageFlags.Ephemeral } as const;
      await (interaction.replied || interaction.deferred
        ? interaction.followUp(reply)
        : interaction.reply(reply)
      ).catch(console.error);
    }
  });
}

function modalInput(id: string, label: string, value: string | undefined, maxLength: number, style = TextInputStyle.Short) {
  const input = new TextInputBuilder()
    .setCustomId(id)
    .setLabel(label)
    .setStyle(style)
    .setMaxLength(maxLength)
    .setRequired(false);
  if (value) input.setValue(value);
  return input;
}

function welcomeTextModal(guildId: string): ModalBuilder {
  const locale = settingsStore.getLocale(guildId);
  const current = settingsStore.getTranslation(guildId, 'welcome.message', locale);
  const currentText = current?.content ?? text(guildId, 'welcome.message', {}, locale);
  const input = new TextInputBuilder()
    .setCustomId('content')
    .setLabel(text(guildId, 'settings.text-modal.label', {}, locale))
    .setPlaceholder(text(guildId, 'settings.text-modal.placeholder', {}, locale))
    .setStyle(TextInputStyle.Paragraph)
    .setMaxLength(2000)
    .setRequired(false);
  if (currentText) input.setValue(currentText);
  return new ModalBuilder()
    .setCustomId(welcomeTextId)
    .setTitle(text(guildId, 'settings.text-modal.title', {}, locale))
    .addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
}

function welcomePreview(guildId: string, guild: Guild, userId: string, username: string) {
  return renderMessage(guildId, 'welcome.message', {
    mention: `<@${userId}>`,
    user: username,
    server: guild.name,
    member_count: guild.memberCount,
  });
}

function translationTextModal(
  guildId: string,
  locale: Locale,
  key: string,
  currentText: string,
  limit: number,
): ModalBuilder {
  const modal = new ModalBuilder()
    .setCustomId(`${translationModalPrefix}${locale}:${key}`)
    .setTitle(text(guildId, 'settings.translation.modal-title'));
  const input = modalInput(
    'content',
    text(guildId, 'settings.translation.modal-label'),
    currentText,
    limit,
    TextInputStyle.Paragraph,
  ).setPlaceholder(text(guildId, 'settings.translation.modal-placeholder'));
  return modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
}

function embedMainModal(guildId: string, locale: Locale, key: string): ModalBuilder {
  const embed = currentMessageEmbed(guildId, key, locale);
  return new ModalBuilder()
    .setCustomId(`${embedMainModalPrefix}${locale}:${key}`)
    .setTitle(text(guildId, 'settings.embed-main-modal.title', {}, locale))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('title', text(guildId, 'settings.embed-main.title', {}, locale), embed.title, 256)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('description', text(guildId, 'settings.embed-main.description', {}, locale), embed.description, 4000, TextInputStyle.Paragraph)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('color', text(guildId, 'settings.embed-main.color', {}, locale), embed.color === undefined ? undefined : `#${embed.color.toString(16).padStart(6, '0')}`, 7)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('url', text(guildId, 'settings.embed-main.url', {}, locale), embed.url, 512)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('image', text(guildId, 'settings.embed-main.image', {}, locale), embed.imageUrl, 512)),
    );
}

function themeModal(guildId: string): ModalBuilder {
  const locale = settingsStore.getLocale(guildId);
  const theme = getGuildTheme(guildId);
  return new ModalBuilder()
    .setCustomId(`${themeEditId}:modal`)
    .setTitle(text(guildId, 'settings.theme.modal-title', {}, locale))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput(
        'color',
        text(guildId, 'settings.theme.color', {}, locale),
        `#${theme.accentColor.toString(16).padStart(6, '0').toUpperCase()}`,
        7,
      )),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput(
        'footer',
        text(guildId, 'settings.theme.footer', {}, locale),
        theme.footerText ?? undefined,
        2048,
      )),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput(
        'footer-icon',
        text(guildId, 'settings.theme.footer-icon', {}, locale),
        theme.footerIconUrl ?? undefined,
        512,
      )),
    );
}

function embedDetailsModal(guildId: string, locale: Locale, key: string): ModalBuilder {
  const embed = currentMessageEmbed(guildId, key, locale);
  return new ModalBuilder()
    .setCustomId(`${embedDetailsModalPrefix}${locale}:${key}`)
    .setTitle(text(guildId, 'settings.embed-details-modal.title', {}, locale))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('author', text(guildId, 'settings.embed-details.author', {}, locale), embed.author?.name, 256)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('author-url', text(guildId, 'settings.embed-details.author-url', {}, locale), embed.author?.url, 512)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('author-icon', text(guildId, 'settings.embed-details.author-icon', {}, locale), embed.author?.iconUrl, 512)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('footer', text(guildId, 'settings.embed-details.footer', {}, locale), embed.footer?.text, 2048)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('footer-icon', text(guildId, 'settings.embed-details.footer-icon', {}, locale), embed.footer?.iconUrl, 512)),
    );
}

function embedFieldsModal(guildId: string, locale: Locale, key: string): ModalBuilder {
  const embed = currentMessageEmbed(guildId, key, locale);
  const fields = JSON.stringify(embed.fields ?? []);
  const fieldsInput = modalInput('fields', text(guildId, 'settings.embed-fields.label', {}, locale), fields, 4000, TextInputStyle.Paragraph)
    .setPlaceholder(text(guildId, 'settings.embed-fields.placeholder', {}, locale));
  return new ModalBuilder()
    .setCustomId(`${embedFieldsModalPrefix}${locale}:${key}`)
    .setTitle(text(guildId, 'settings.embed-fields-modal.title', {}, locale))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(fieldsInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('thumbnail', text(guildId, 'settings.embed-fields.thumbnail', {}, locale), embed.thumbnailUrl, 512)),
    );
}

function currentMessageEmbed(guildId: string, key: string, locale: Locale): EmbedTemplate {
  const translation = settingsStore.getTranslation(guildId, key, locale);
  if (translation?.embedConfigured) return { ...translation.embed };
  const definition = messageCatalogs[locale][key] ?? messageCatalogs.en[key];
  return { ...definition?.embed };
}

function saveMessageEmbed(guildId: string, key: string, locale: Locale, embed: EmbedTemplate): void {
  const translation = settingsStore.getTranslation(guildId, key, locale);
  const definition = messageCatalogs[locale][key] ?? messageCatalogs.en[key];
  settingsStore.setTranslation(guildId, key, locale, {
    content: translation?.content ?? definition?.content ?? null,
    embed,
  });
}

function parseEmbedModalId(customId: string, prefix: string): { locale: Locale; key: string } | null {
  const [locale, ...keyParts] = customId.slice(prefix.length).split(':');
  const key = keyParts.join(':');
  if ((locale !== 'en' && locale !== 'uk') || !key) return null;
  return { locale, key };
}

function optionalValue(value: string): string | undefined {
  const normalized = value.trim();
  return normalized || undefined;
}

function isHttpUrlOrEmpty(value: string | undefined): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function setOptional<T extends object, K extends keyof T>(target: T, key: K, value: T[K] | undefined): void {
  if (value === undefined) delete target[key];
  else target[key] = value;
}

function isEmbedFields(value: unknown): value is NonNullable<EmbedTemplate['fields']> {
  return Array.isArray(value) && value.length <= 25 && value.every((field) =>
    typeof field === 'object' && field !== null &&
    'name' in field && typeof field.name === 'string' && field.name.length > 0 && field.name.length <= 256 &&
    'value' in field && typeof field.value === 'string' && field.value.length > 0 && field.value.length <= 1024 &&
    (!('inline' in field) || typeof field.inline === 'boolean'),
  );
}

function isValidEmbed(embed: EmbedTemplate): boolean {
  const textLength = (embed.title?.length ?? 0) +
    (embed.description?.length ?? 0) +
    (embed.author?.name?.length ?? 0) +
    (embed.footer?.text?.length ?? 0) +
    (embed.fields?.reduce((sum, field) => sum + field.name.length + field.value.length, 0) ?? 0);
  return textLength <= 6000;
}
