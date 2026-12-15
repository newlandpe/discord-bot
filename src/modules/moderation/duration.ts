const units: Record<string, number> = { m: 60_000, h: 3_600_000, d: 86_400_000 };
const maxTimeout = 28 * units.d;

/** Розбирає «10m», «2h», «7d»; повертає мілісекунди або null. */
export function parseDuration(input: string): number | null {
  const match = /^(\d+)([mhd])$/.exec(input.trim().toLowerCase());
  if (!match) return null;
  const ms = Number(match[1]) * units[match[2]];
  return ms > 0 && ms <= maxTimeout ? ms : null;
}
