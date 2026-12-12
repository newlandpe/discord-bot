export interface Rank {
  id: string;
  position: number;
}

/** Модератор може діяти лише на тих, хто нижче за нього в ієрархії ролей. */
export function outranks(actor: Rank, target: Rank, ownerId: string): boolean {
  if (actor.id === target.id || target.id === ownerId) return false;
  return actor.id === ownerId || actor.position > target.position;
}
