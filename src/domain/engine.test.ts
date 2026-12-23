import { describe, expect, it } from 'vitest';
import { evaluate, indicatorColor } from '../domain/engine';
import { Vessel } from '../domain/vessel';
import { allReactions } from '../domain/reactions';

const empty = new Set<string>();

function setOf(...ids: string[]): Set<string> {
  return new Set(ids);
}

describe('domain engine', () => {
  it('exposes exactly 11 reactions from the authoritative list', () => {
    expect(allReactions().length).toBe(11);
  });

  describe('reaction 1: HCl + NaOH -> NaCl + H2O (exothermic)', () => {
    it('fires when both reactants present', () => {
      const result = evaluate(setOf('hcl', 'naoh'), false);
      expect(result.kind).toBe('fired');
      expect((result as { reaction: { id: number } }).reaction.id).toBe(1);
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['nacl', 'h2o']),
      );
    });

    it('fires regardless of addition order', () => {
      const first = evaluate(setOf('hcl', 'naoh'), false);
      const second = evaluate(setOf('naoh', 'hcl'), false);
      expect(first.kind).toBe('fired');
      expect(second.kind).toBe('fired');
    });
  });

  describe('reaction 2: AgNO3 + NaCl -> AgCl(s) + NaNO3 (white precipitate)', () => {
    it('fires and replaces reactants with products', () => {
      const result = evaluate(setOf('agno3', 'nacl'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['agcl', 'nano3']),
      );
    });
  });

  describe('reaction 3: Zn + 2HCl -> ZnCl2 + H2(g) (bubbles)', () => {
    it('fires with both reactants', () => {
      const result = evaluate(setOf('zn', 'hcl'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['zncl2', 'h2']),
      );
    });
  });

  describe('reaction 4: CuSO4 + 2NaOH -> Cu(OH)2(s) + Na2SO4 (blue precipitate)', () => {
    it('fires with both reactants', () => {
      const result = evaluate(setOf('cuso4', 'naoh'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['cuoh2', 'na2so4']),
      );
    });
  });

  describe('reaction 5: Cu(OH)2 -> CuO + H2O (heat required, turns black)', () => {
    it('does not fire without heat', () => {
      const result = evaluate(setOf('cuoh2'), false);
      expect(result.kind).toBe('no-match');
    });

    it('fires with heat on', () => {
      const result = evaluate(setOf('cuoh2'), true);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['cuo', 'h2o']),
      );
    });
  });

  describe('reaction 6: CaCO3 + 2HCl -> CaCl2 + H2O + CO2(g) (bubbles)', () => {
    it('fires with both reactants', () => {
      const result = evaluate(setOf('caco3', 'hcl'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['cacl2', 'h2o', 'co2']),
      );
    });
  });

  describe('reaction 7: Pb(NO3)2 + 2KI -> PbI2(s) + 2KNO3 (yellow precipitate, toxic)', () => {
    it('fires with both reactants', () => {
      const result = evaluate(setOf('pbno32', 'ki'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['pbi2', 'kno3']),
      );
    });

    it('carries the toxic flag', () => {
      const result = evaluate(setOf('pbno32', 'ki'), false);
      expect(result.kind).toBe('fired');
      expect((result as { reaction: { toxic: boolean } }).reaction.toxic).toBe(
        true,
      );
    });
  });

  describe('reaction 8: BaCl2 + Na2SO4 -> BaSO4(s) + 2NaCl (white precipitate, toxic)', () => {
    it('fires with both reactants', () => {
      const result = evaluate(setOf('bacl2', 'na2so4'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['baso4', 'nacl']),
      );
    });

    it('carries the toxic flag', () => {
      const result = evaluate(setOf('bacl2', 'na2so4'), false);
      expect(result.kind).toBe('fired');
      expect((result as { reaction: { toxic: boolean } }).reaction.toxic).toBe(
        true,
      );
    });
  });

  describe('reaction 9: FeCl3 + 3NaOH -> Fe(OH)3(s) + 3NaCl (reddish-brown precipitate)', () => {
    it('fires with both reactants', () => {
      const result = evaluate(setOf('fecl3', 'naoh'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['feoh3', 'nacl']),
      );
    });
  });

  describe('reaction 10: NaHCO3 + HCl -> NaCl + H2O + CO2(g) (bubbles)', () => {
    it('fires with both reactants', () => {
      const result = evaluate(setOf('nahco3', 'hcl'), false);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['nacl', 'h2o', 'co2']),
      );
    });
  });

  describe('reaction 11: CuSO4.5H2O -> CuSO4 + 5H2O (heat required, blue solid turns white)', () => {
    it('does not fire without heat', () => {
      const result = evaluate(setOf('cuso4_5h2o'), false);
      expect(result.kind).toBe('no-match');
    });

    it('fires with heat on', () => {
      const result = evaluate(setOf('cuso4_5h2o'), true);
      expect(result.kind).toBe('fired');
      expect((result as { substances: Set<string> }).substances).toEqual(
        new Set(['cuso4_anhydrous', 'h2o']),
      );
    });
  });

  describe('heat gating', () => {
    it('heat-required reactions do not fire without heat regardless of reactants', () => {
      expect(evaluate(setOf('cuoh2'), false).kind).toBe('no-match');
      expect(evaluate(setOf('cuso4_5h2o'), false).kind).toBe('no-match');
    });

    it('non-heat reactions fire without heat', () => {
      expect(evaluate(setOf('hcl', 'naoh'), false).kind).toBe('fired');
    });
  });

  describe('unknown mix', () => {
    it('returns the no-match message', () => {
      const result = evaluate(setOf('zn', 'naoh'), false);
      expect(result.kind).toBe('no-match');
      if (result.kind === 'no-match') {
        expect(result.message).toBe('مفيش تفاعل ضمن تجارب المعمل');
      }
    });

    it('returns no-match for empty vessel', () => {
      expect(evaluate(empty, false).kind).toBe('no-match');
    });
  });

  describe('chains', () => {
    it('reaction 4 then reaction 5 produces CuO', () => {
      const first = evaluate(setOf('cuso4', 'naoh'), false);
      expect(first.kind).toBe('fired');
      if (first.kind !== 'fired') return;
      const second = evaluate(first.substances, true);
      expect(second.kind).toBe('fired');
      expect((second as { substances: Set<string> }).substances).toEqual(
        new Set(['cuo', 'h2o', 'na2so4']),
      );
    });
  });

  describe('phenolphthalein indicator', () => {
    it('is pink while NaOH is present', () => {
      expect(indicatorColor(setOf('naoh'))).toBe('pink');
      expect(indicatorColor(setOf('naoh', 'hcl'))).toBe('pink');
    });

    it('is colorless when NaOH is absent', () => {
      expect(indicatorColor(empty)).toBe('colorless');
      expect(indicatorColor(setOf('hcl'))).toBe('colorless');
    });

    it('turns colorless after neutralization removes NaOH', () => {
      const result = evaluate(setOf('naoh', 'hcl'), false);
      expect(result.kind).toBe('fired');
      if (result.kind !== 'fired') return;
      expect(indicatorColor(result.substances)).toBe('colorless');
    });
  });
});

describe('domain vessel', () => {
  it('starts empty', () => {
    const v = new Vessel();
    expect(v.size()).toBe(0);
    expect(v.has('hcl')).toBe(false);
  });

  it('adds and checks substances', () => {
    const v = new Vessel();
    v.add('hcl');
    expect(v.has('hcl')).toBe(true);
    expect(v.size()).toBe(1);
    v.add('naoh');
    expect(v.has('naoh')).toBe(true);
    expect(v.size()).toBe(2);
  });

  it('ignores duplicate adds', () => {
    const v = new Vessel();
    v.add('hcl');
    v.add('hcl');
    expect(v.size()).toBe(1);
  });

  it('removes substances', () => {
    const v = new Vessel();
    v.add('hcl');
    v.add('naoh');
    v.remove('hcl');
    expect(v.has('hcl')).toBe(false);
    expect(v.has('naoh')).toBe(true);
    expect(v.size()).toBe(1);
  });

  it('returns a copy of the substance set', () => {
    const v = new Vessel();
    v.add('hcl');
    const s1 = v.substances();
    const s2 = v.substances();
    expect(s1).not.toBe(s2);
    expect([...s1]).toEqual(['hcl']);
  });

  it('clears all substances', () => {
    const v = new Vessel();
    v.add('hcl');
    v.add('naoh');
    v.clear();
    expect(v.size()).toBe(0);
    expect(v.has('hcl')).toBe(false);
  });
});
