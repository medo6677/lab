import type { Reaction } from '../data/schema';
import { allReactions } from './reactions';

const NO_MATCH_MESSAGE = 'مفيش تفاعل ضمن تجارب المعمل';

export type FiredResult = {
  kind: 'fired';
  reaction: Reaction;
  substances: Set<string>;
};

export type NoMatchResult = {
  kind: 'no-match';
  message: string;
};

export type EngineResult = FiredResult | NoMatchResult;

export function evaluate(
  substances: Set<string>,
  heatOn: boolean,
): EngineResult {
  const candidates = allReactions().filter(
    (r) =>
      r.reactants.every((id) => substances.has(id)) &&
      (!r.heatRequired || heatOn),
  );

  if (candidates.length === 0) {
    return { kind: 'no-match', message: NO_MATCH_MESSAGE };
  }

  candidates.sort((a, b) => a.id - b.id);
  const reaction = candidates[0];

  const next = new Set(substances);
  for (const reactant of reaction.reactants) {
    next.delete(reactant);
  }
  for (const product of reaction.products) {
    next.add(product);
  }

  return { kind: 'fired', reaction, substances: next };
}

export function indicatorColor(substances: Set<string>): 'pink' | 'colorless' {
  return substances.has('naoh') ? 'pink' : 'colorless';
}
