import type { Command } from './core/command.js';
import { kick } from './modules/moderation/kick.js';
import { ban, unban } from './modules/moderation/ban.js';
import { timeout, untimeout } from './modules/moderation/timeout.js';
import { clear } from './modules/moderation/clear.js';

export const commands: Command[] = [kick, ban, unban, timeout, untimeout, clear];
