import { substanceSchema, type Substance } from '../data/schema';
import substancesJson from '../data/substances.json';

const substances: Substance[] = substanceSchema.array().parse(substancesJson);

const byId = new Map<string, Substance>();
for (const s of substances) {
  byId.set(s.id, s);
}

export function getSubstance(id: string): Substance | undefined {
  return byId.get(id);
}

export function allSubstances(): Substance[] {
  return [...byId.values()];
}

export function substanceIds(): string[] {
  return [...byId.keys()];
}
