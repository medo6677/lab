# AGENTS.md — Virtual Chemistry Lab

Project: "Virtual Chemistry Lab" — an Arabic (RTL, Egyptian-friendly wording) markerless WebAR app for Android Chrome with ARCore. iOS is out of scope.

## Scope / constraints
- No backend, no database, no login. Persist with localStorage (try/catch).
- Version 1 limits: fixed list of reactions, qualitative only, no login/server.
- All user-facing text is Arabic. Code and comments are English.

## Stack (exact versions — do not add or swap libraries without asking)
vite@8.4.1 @vitejs/plugin-react@6.3.1 @vitejs/plugin-basic-ssl@2.3.0
typescript@5.9.3 react@19.3.1 react-dom@19.3.1 @types/react@19.3.3
@types/react-dom@19.3.0 three@0.187.0 @types/three@0.187.0
@react-three/fiber@9.8.2 @react-three/drei@10.7.9 @react-three/xr@6.6.32
zustand@5.1.0 zod@4.6.7 katex@0.19.1 tailwindcss@4.3.5
@tailwindcss/vite@4.3.5 @fontsource/cairo@5.3.1 vitest@5.1.2

## Architecture
- `src/domain/` — pure TypeScript: substances, reactions, engine. No React, no Three.
- `src/data/` — substances.json, reactions.json (validated with zod)
- `src/store/` — zustand store
- `src/scene/` — R3F components (bench, vessels, effects)
- `src/xr/` — AR session, hit test, placement
- `src/ui/` — Arabic HTML UI

## Rules
1. Work on ONE step only, the one I send. Do not start the next one.
2. Before coding, list the files you will create or change.
3. Do not guess library APIs: read the type definitions in node_modules.
4. No `any`, no placeholder code, no TODOs.
5. Never invent chemistry. Use only the reactions I give you.
6. After the step, run `tsc --noEmit`, `vitest run`, `vite build`. Fix errors.
7. End with: what was done, how I test it manually, then STOP and wait.

## Reaction list (authoritative — do not invent chemistry)
1. HCl + NaOH -> NaCl + H2O — exothermic
2. AgNO3 + NaCl -> AgCl(s) + NaNO3 — white precipitate
3. Zn + 2HCl -> ZnCl2 + H2(g) — bubbles
4. CuSO4 + 2NaOH -> Cu(OH)2(s) + Na2SO4 — blue precipitate
5. Cu(OH)2 -> CuO + H2O — heat required — turns black
6. CaCO3 + 2HCl -> CaCl2 + H2O + CO2(g) — bubbles
7. Pb(NO3)2 + 2KI -> PbI2(s) + 2KNO3 — yellow precipitate, toxic warning
8. BaCl2 + Na2SO4 -> BaSO4(s) + 2NaCl — white precipitate, toxic warning
9. FeCl3 + 3NaOH -> Fe(OH)3(s) + 3NaCl — reddish-brown precipitate
10. NaHCO3 + HCl -> NaCl + H2O + CO2(g) — bubbles
11. CuSO4.5H2O -> CuSO4 + 5H2O — heat required — blue solid turns white

Model: a vessel holds a set of substances. A reaction fires when all its
reactants (and heat if required) are present; reactants are replaced by
products, so chains work (4 then 5). Quantities are ignored (qualitative).
No match: message "مفيش تفاعل ضمن تجارب المعمل".
CuSO4.5H2O (solid) and CuSO4 (solution) are different substances; anhydrous
CuSO4 from reaction 11 is a third one. Phenolphthalein is an indicator, not a
reactant: pink while NaOH is present, colorless otherwise.
Each reaction has: equation in mhchem syntax, Arabic explanation, visual effects.

## Workflow
Send the setup prompt first, then one step at a time. Finish a step with the
required checks, a manual-test note, then stop and wait.
