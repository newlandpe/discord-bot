import { mkdirSync } from 'node:fs';
import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';
import { WarningStore } from './warnings.js';

mkdirSync('data', { recursive: true });
const store = new WarningStore('data/bot.sqlite');

export const warn: Command = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Видати попередження')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('Учасник').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Причина').setRequired(true).setMaxLength(300)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason', true);
    if (!target || !canModerate(interaction.member, target)) {
      await interaction.editReply('Цьому учаснику неможливо видати попередження.');
      return;
    }
    store.add(target.id, interaction.user.id, reason);
    await logAction(interaction.guild, 'Warn', interaction.user, `${target.user}`, reason);
    await interaction.editReply(`${target.user.tag} отримує попередження.`);
  },
};

export const warnings: Command = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('Переглянути останні попередження')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('Користувач').setRequired(true)),
  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const lines = store
      .list(user.id)
      .map((w) => `#${w.id} <t:${Math.floor(w.createdAt / 1000)}:d> <@${w.moderatorId}>: ${w.reason}`);
    await interaction.reply({
      content: lines.join('\n').slice(0, 2000) || 'Попереджень немає.',
      flags: MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  },
};

export const unwarn: Command = {
  data: new SlashCommandBuilder()
    .setName('unwarn')
    .setDescription('Видалити попередження за номером')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addIntegerOption((o) => o.setName('id').setDescription('Номер із /warnings').setRequired(true)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const id = interaction.options.getInteger('id', true);
    const removed = store.remove(id);
    if (removed) await logAction(interaction.guild, 'Unwarn', interaction.user, `#${id}`);
    await interaction.editReply(removed ? `Попередження #${id} видалено.` : 'Такого попередження немає.');
  },
};
