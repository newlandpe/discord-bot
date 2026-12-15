import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { parseDuration } from './duration.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';

export const timeout: Command = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Тимчасово заборонити писати й говорити')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('Учасник').setRequired(true))
    .addStringOption((o) => o.setName('duration').setDescription('10m, 2h, 7d (до 28d)').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Причина').setMaxLength(400)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    const duration = interaction.options.getString('duration', true);
    const reason = interaction.options.getString('reason') ?? undefined;
    const ms = parseDuration(duration);
    if (ms === null) {
      await interaction.editReply('Неправильна тривалість. Приклади: 10m, 2h, 7d.');
      return;
    }
    if (!target || !target.moderatable || !canModerate(interaction.member, target)) {
      await interaction.editReply('Цього учасника неможливо обмежити.');
      return;
    }
    await target.timeout(ms, reason);
    await logAction(interaction.guild, `Timeout (${duration})`, interaction.user, `${target.user}`, reason);
    await interaction.editReply(`${target.user.tag} обмежено на ${duration}.`);
  },
};

export const untimeout: Command = {
  data: new SlashCommandBuilder()
    .setName('untimeout')
    .setDescription('Зняти тимчасове обмеження')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user').setDescription('Учасник').setRequired(true)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    if (!target || !target.moderatable || !canModerate(interaction.member, target)) {
      await interaction.editReply('Зняти обмеження з цього учасника неможливо.');
      return;
    }
    await target.timeout(null);
    await logAction(interaction.guild, 'Untimeout', interaction.user, `${target.user}`);
    await interaction.editReply(`З ${target.user.tag} знято обмеження.`);
  },
};
