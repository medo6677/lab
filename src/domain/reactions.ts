import { reactionSchema, type Reaction } from '../data/schema';
import reactionsJson from '../data/reactions.json';

const reactions: Reaction[] = reactionSchema.array().parse(reactionsJson);

reactions.sort((a, b) => a.id - b.id);

const byId = new Map<number, Reaction>();
for (const r of reactions) {
  byId.set(r.id, r);
}

export function allReactions(): Reaction[] {
  return [...byId.values()];
}

export function getReaction(id: number): Reaction | undefined {
  return byId.get(id);
}

export function reactionCount(): number {
  return byId.size;
}
