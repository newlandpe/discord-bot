import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';

export const kick: Command = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Вигнати учасника')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((o) => o.setName('user').setDescription('Учасник').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Причина').setMaxLength(400)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason') ?? undefined;
    if (!target || !target.kickable || !canModerate(interaction.member, target)) {
      await interaction.editReply('Цього учасника неможливо вигнати.');
      return;
    }
    await target.kick(reason);
    await logAction(interaction.guild, 'Kick', interaction.user, `${target.user}`, reason);
    await interaction.editReply(`${target.user.tag} вигнано.`);
  },
};
