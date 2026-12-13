import type { Command } from './core/command.js';
import { kick } from './modules/moderation/kick.js';
import { ban, unban } from './modules/moderation/ban.js';

export const commands: Command[] = [kick, ban, unban];
