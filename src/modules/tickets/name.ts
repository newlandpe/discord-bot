export function ticketName(username: string, userId: string): string {
  return `${username.slice(0, 70)}-${userId}`;
}

export function isTicketOf(threadName: string, userId: string): boolean {
  return threadName.endsWith(`-${userId}`);
}
