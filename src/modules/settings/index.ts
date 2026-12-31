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
import type { EmbedTemplate, Locale } from '../../settings/store.js';

const homeId = 'settings:home';
const sectionId = 'settings:section';
const localeId = 'settings:locale';
const welcomeChannelId = 'settings:welcome:channel';
const welcomeToggleId = 'settings:welcome:toggle';
const welcomeTextId = 'settings:welcome:text';
const welcomePreviewId = 'settings:welcome:preview';
const welcomeEmbedMainId = 'settings:welcome:embed:main';
const welcomeEmbedDetailsId = 'settings:welcome:embed:details';
const welcomeEmbedFieldsId = 'settings:welcome:embed:fields';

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
  const editEmbed = new ButtonBuilder()
    .setCustomId(welcomeEmbedMainId)
    .setLabel(text(guildId, 'settings.welcome.edit-embed', {}, locale))
    .setStyle(ButtonStyle.Primary);
  const editDetails = new ButtonBuilder()
    .setCustomId(welcomeEmbedDetailsId)
    .setLabel(text(guildId, 'settings.welcome.edit-details', {}, locale))
    .setStyle(ButtonStyle.Secondary);
  const editFields = new ButtonBuilder()
    .setCustomId(welcomeEmbedFieldsId)
    .setLabel(text(guildId, 'settings.welcome.edit-fields', {}, locale))
    .setStyle(ButtonStyle.Secondary);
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
      new ActionRowBuilder<ButtonBuilder>().addComponents(editText, editEmbed, editDetails, editFields),
      new ActionRowBuilder<ButtonBuilder>().addComponents(toggle, preview, back),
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
        if (interaction.customId === welcomeEmbedMainId) {
          await interaction.showModal(embedMainModal(guildId));
          return;
        }
        if (interaction.customId === welcomeEmbedDetailsId) {
          await interaction.showModal(embedDetailsModal(guildId));
          return;
        }
        if (interaction.customId === welcomeEmbedFieldsId) {
          await interaction.showModal(embedFieldsModal(guildId));
          return;
        }
        if (interaction.customId === welcomePreviewId) {
          const preview = renderMessage(guildId, 'welcome.message', {
            mention: `<@${interaction.user.id}>`,
            user: interaction.user.username,
            server: interaction.guild.name,
            member_count: interaction.guild.memberCount,
          });
          await interaction.reply({
            ...(preview.content?.trim() || preview.embeds?.length
              ? preview
              : { content: text(guildId, 'settings.preview-empty') }),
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
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId === `${welcomeEmbedMainId}:modal`) {
        const locale = settingsStore.getLocale(guildId);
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
        const embed = currentWelcomeEmbed(guildId, locale);
        setOptional(embed, 'title', title);
        setOptional(embed, 'description', description);
        setOptional(embed, 'url', url);
        setOptional(embed, 'imageUrl', imageUrl);
        if (colorValue) embed.color = Number.parseInt(colorValue.slice(1), 16);
        else delete embed.color;
        saveWelcomeEmbed(guildId, locale, embed);
        await interaction.reply({ content: text(guildId, 'settings.saved', {}, locale), flags: MessageFlags.Ephemeral });
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId === `${welcomeEmbedDetailsId}:modal`) {
        const locale = settingsStore.getLocale(guildId);
        const authorName = optionalValue(interaction.fields.getTextInputValue('author'));
        const authorUrl = optionalValue(interaction.fields.getTextInputValue('author-url'));
        const authorIconUrl = optionalValue(interaction.fields.getTextInputValue('author-icon'));
        const footerText = optionalValue(interaction.fields.getTextInputValue('footer'));
        const footerIconUrl = optionalValue(interaction.fields.getTextInputValue('footer-icon'));
        if (![authorUrl, authorIconUrl, footerIconUrl].every(isHttpUrlOrEmpty)) {
          await interaction.reply({ content: text(guildId, 'settings.invalid-url', {}, locale), flags: MessageFlags.Ephemeral });
          return;
        }
        const embed = currentWelcomeEmbed(guildId, locale);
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
        saveWelcomeEmbed(guildId, locale, embed);
        await interaction.reply({ content: text(guildId, 'settings.saved', {}, locale), flags: MessageFlags.Ephemeral });
        return;
      }

      if (interaction.isModalSubmit() && interaction.customId === `${welcomeEmbedFieldsId}:modal`) {
        const locale = settingsStore.getLocale(guildId);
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
        const embed = currentWelcomeEmbed(guildId, locale);
        if (fields.length) embed.fields = fields;
        else delete embed.fields;
        setOptional(embed, 'thumbnailUrl', thumbnailUrl);
        saveWelcomeEmbed(guildId, locale, embed);
        await interaction.reply({ content: text(guildId, 'settings.saved', {}, locale), flags: MessageFlags.Ephemeral });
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

function embedMainModal(guildId: string): ModalBuilder {
  const locale = settingsStore.getLocale(guildId);
  const embed = currentWelcomeEmbed(guildId, locale);
  return new ModalBuilder()
    .setCustomId(`${welcomeEmbedMainId}:modal`)
    .setTitle(text(guildId, 'settings.embed-main-modal.title', {}, locale))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('title', text(guildId, 'settings.embed-main.title', {}, locale), embed.title, 256)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('description', text(guildId, 'settings.embed-main.description', {}, locale), embed.description, 4000, TextInputStyle.Paragraph)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('color', text(guildId, 'settings.embed-main.color', {}, locale), embed.color === undefined ? undefined : `#${embed.color.toString(16).padStart(6, '0')}`, 7)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('url', text(guildId, 'settings.embed-main.url', {}, locale), embed.url, 512)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('image', text(guildId, 'settings.embed-main.image', {}, locale), embed.imageUrl, 512)),
    );
}

function embedDetailsModal(guildId: string): ModalBuilder {
  const locale = settingsStore.getLocale(guildId);
  const embed = currentWelcomeEmbed(guildId, locale);
  return new ModalBuilder()
    .setCustomId(`${welcomeEmbedDetailsId}:modal`)
    .setTitle(text(guildId, 'settings.embed-details-modal.title', {}, locale))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('author', text(guildId, 'settings.embed-details.author', {}, locale), embed.author?.name, 256)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('author-url', text(guildId, 'settings.embed-details.author-url', {}, locale), embed.author?.url, 512)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('author-icon', text(guildId, 'settings.embed-details.author-icon', {}, locale), embed.author?.iconUrl, 512)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('footer', text(guildId, 'settings.embed-details.footer', {}, locale), embed.footer?.text, 2048)),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('footer-icon', text(guildId, 'settings.embed-details.footer-icon', {}, locale), embed.footer?.iconUrl, 512)),
    );
}

function embedFieldsModal(guildId: string): ModalBuilder {
  const locale = settingsStore.getLocale(guildId);
  const embed = currentWelcomeEmbed(guildId, locale);
  const fields = JSON.stringify(embed.fields ?? []);
  const fieldsInput = modalInput('fields', text(guildId, 'settings.embed-fields.label', {}, locale), fields, 4000, TextInputStyle.Paragraph)
    .setPlaceholder(text(guildId, 'settings.embed-fields.placeholder', {}, locale));
  return new ModalBuilder()
    .setCustomId(`${welcomeEmbedFieldsId}:modal`)
    .setTitle(text(guildId, 'settings.embed-fields-modal.title', {}, locale))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(fieldsInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(modalInput('thumbnail', text(guildId, 'settings.embed-fields.thumbnail', {}, locale), embed.thumbnailUrl, 512)),
    );
}

function currentWelcomeEmbed(guildId: string, locale: Locale): EmbedTemplate {
  const translation = settingsStore.getTranslation(guildId, 'welcome.message', locale);
  return translation?.embedConfigured ? { ...translation.embed } : {};
}

function saveWelcomeEmbed(guildId: string, locale: Locale, embed: EmbedTemplate): void {
  const translation = settingsStore.getTranslation(guildId, 'welcome.message', locale);
  settingsStore.setTranslation(guildId, 'welcome.message', locale, {
    content: translation?.content ?? text(guildId, 'welcome.message', {}, locale),
    embed,
  });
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

function guildIdFor(interaction: { guildId: string | null }): string {
  return interaction.guildId ?? config.guildId;
}
