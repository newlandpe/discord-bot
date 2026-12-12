import type { GuildMember } from 'discord.js';
import { outranks } from './hierarchy.js';

export function canModerate(actor: GuildMember, target: GuildMember): boolean {
  const rank = (member: GuildMember) => ({ id: member.id, position: member.roles.highest.position });
  return outranks(rank(actor), rank(target), actor.guild.ownerId);
}
