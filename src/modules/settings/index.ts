import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  Client,
  Events,
  InteractionContextType,
  MessageFlags,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import type { Guild } from 'discord.js';
import type { Command } from '../../core/command.js';
import { config } from '../../config.js';
import { renderMessage, text } from '../../i18n/render.js';
import { settingsStore } from '../../settings/store.js';
import type { Locale } from '../../settings/store.js';

const homeId = 'settings:home';
const sectionId = 'settings:section';
const localeId = 'settings:locale';
const welcomeChannelId = 'settings:welcome:channel';
const welcomeToggleId = 'settings:welcome:toggle';
const welcomeTextId = 'settings:welcome:text';
const welcomePreviewId = 'settings:welcome:preview';

export const settingsCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('settings')
    .setDescription('Configure this server’s bot settings.')
    .setDescriptionLocalizations({ uk: 'Налаштувати бота для цього сервера.' })
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) {
    await interaction.reply({
      ...homePanel(interaction.guildId),
      flags: MessageFlags.Ephemeral,
    });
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
    );
  return {
    content: text(guildId, 'settings.home', {}, locale),
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)],
  };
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
  const back = new ButtonBuilder()
    .setCustomId(homeId)
    .setLabel(text(guildId, 'settings.back', {}, locale))
    .setStyle(ButtonStyle.Secondary);
  return {
    content: text(guildId, updated ? 'settings.language.updated' : 'settings.language.prompt', {}, locale),
    components: [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
      new ActionRowBuilder<ButtonBuilder>().addComponents(back),
    ],
  };
}

function welcomePanel(guildId: string, guild: Guild) {
  const locale = settingsStore.getLocale(guildId);
  const options = settingsStore.getMessageOptions(guildId, 'welcome');
  const channelId = options.channelId ?? config.welcomeChannelId;
  const channelName = channelId ? guild.channels.cache.get(channelId)?.name : undefined;
  const status = text(guildId, options.enabled ? 'settings.welcome.enabled' : 'settings.welcome.disabled', {}, locale);
  const channel = channelName ? `#${channelName}` : channelId ?? text(guildId, 'settings.channel.none', {}, locale);
  const channelMenu = new ChannelSelectMenuBuilder()
    .setCustomId(welcomeChannelId)
    .setPlaceholder(text(guildId, 'settings.channel.prompt', {}, locale))
    .setChannelTypes(ChannelType.GuildText);
  const toggle = new ButtonBuilder()
    .setCustomId(welcomeToggleId)
    .setLabel(text(guildId, options.enabled ? 'settings.welcome.toggle.disable' : 'settings.welcome.toggle.enable', {}, locale))
    .setStyle(options.enabled ? ButtonStyle.Danger : ButtonStyle.Success);
  const editText = new ButtonBuilder()
    .setCustomId(welcomeTextId)
    .setLabel(text(guildId, 'settings.welcome.edit-text', {}, locale))
    .setStyle(ButtonStyle.Primary);
  const preview = new ButtonBuilder()
    .setCustomId(welcomePreviewId)
    .setLabel(text(guildId, 'settings.welcome.preview', {}, locale))
    .setStyle(ButtonStyle.Secondary);
  const back = new ButtonBuilder()
    .setCustomId(homeId)
    .setLabel(text(guildId, 'settings.back', {}, locale))
    .setStyle(ButtonStyle.Secondary);

  return {
    content: text(guildId, 'settings.welcome.summary', { status, channel }, locale),
    components: [
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(channelMenu),
      new ActionRowBuilder<ButtonBuilder>().addComponents(editText, toggle, preview, back),
    ],
  };
}

export function registerSettings(client: Client): void {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.inCachedGuild() || !('customId' in interaction)) return;
    if (!interaction.customId.startsWith('settings:')) return;

    if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({
        content: text(guildIdFor(interaction), 'settings.permission-required'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const guildId = interaction.guildId;
    try {
      if (interaction.isStringSelectMenu()) {
        if (interaction.customId === sectionId) {
          await interaction.update(
            interaction.values[0] === 'language'
              ? languagePanel(guildId)
              : welcomePanel(guildId, interaction.guild),
          );
          return;
        }
        if (interaction.customId === localeId) {
          settingsStore.setLocale(guildId, interaction.values[0] as Locale);
          await interaction.update(languagePanel(guildId, true));
          return;
        }
      }

      if (interaction.isChannelSelectMenu() && interaction.customId === welcomeChannelId) {
        const options = settingsStore.getMessageOptions(guildId, 'welcome');
        settingsStore.setMessageOptions(guildId, 'welcome', { ...options, channelId: interaction.values[0] });
        await interaction.update(welcomePanel(guildId, interaction.guild));
        return;
      }

      if (interaction.isButton()) {
        if (interaction.customId === homeId) {
          await interaction.update(homePanel(guildId));
          return;
        }
        if (interaction.customId === welcomeToggleId) {
          const options = settingsStore.getMessageOptions(guildId, 'welcome');
          settingsStore.setMessageOptions(guildId, 'welcome', { ...options, enabled: !options.enabled });
          await interaction.update(welcomePanel(guildId, interaction.guild));
          return;
        }
        if (interaction.customId === welcomeTextId) {
          const locale = settingsStore.getLocale(guildId);
          const current = settingsStore.getTranslation(guildId, 'welcome.message', locale);
          const modal = new ModalBuilder()
            .setCustomId(welcomeTextId)
            .setTitle(text(guildId, 'settings.text-modal.title', {}, locale));
          const input = new TextInputBuilder()
            .setCustomId('content')
            .setLabel(text(guildId, 'settings.text-modal.label', {}, locale))
            .setPlaceholder(text(guildId, 'settings.text-modal.placeholder', {}, locale))
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(2000)
            .setRequired(false);
          const currentText = current?.content ?? text(guildId, 'welcome.message', {}, locale);
          if (currentText) input.setValue(currentText);
          modal.addComponents(new ActionRowBuilder<(typeof input)>().addComponents(input));
          await interaction.showModal(modal);
          return;
        }
        if (interaction.customId === welcomePreviewId) {
          await interaction.reply({
            ...renderMessage(guildId, 'welcome.message', {
              mention: `<@${interaction.user.id}>`,
              user: interaction.user.username,
              server: interaction.guild.name,
              member_count: interaction.guild.memberCount,
            }),
            flags: MessageFlags.Ephemeral,
          });
          return;
        }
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
      }
    } catch (error) {
      console.error(error);
      const reply = { content: text(guildId, 'common.command-error'), flags: MessageFlags.Ephemeral } as const;
      await (interaction.replied || interaction.deferred
        ? interaction.followUp(reply)
        : interaction.reply(reply)
      ).catch(console.error);
    }
  });
}

function guildIdFor(interaction: { guildId: string | null }): string {
  return interaction.guildId ?? config.guildId;
}
