import type { Command } from './core/command.js';
import { kick } from './modules/moderation/kick.js';
import { ban, unban } from './modules/moderation/ban.js';
import { timeout, untimeout } from './modules/moderation/timeout.js';
import { clear } from './modules/moderation/clear.js';
import { warn, warnings, unwarn } from './modules/moderation/warn.js';
import { ticketPanel } from './modules/tickets/panel.js';
import { settingsCommand } from './modules/settings/index.js';

export const commands: Command[] = [kick, ban, unban, timeout, untimeout, clear, warn, warnings, unwarn, ticketPanel, settingsCommand];
