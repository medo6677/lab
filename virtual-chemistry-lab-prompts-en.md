# Virtual Chemistry Lab - Agent Prompts

Send the setup prompt first, then one step at a time.

## Setup prompt

```text
You are building "Virtual Chemistry Lab", an Arabic (RTL, Egyptian-friendly
wording) markerless WebAR app for Android Chrome with ARCore. iOS is out of scope.

PRODUCT BRIEF
A student opens a link in Chrome on an Android phone, points the camera at a
table, taps the surface, and a chemistry lab appears: substance shelf, beaker,
burner and indicator dropper.
Flow: choose free experiment or challenge; place the lab; add substances by
dragging and dropping onto the beaker OR tapping the bottle then the beaker;
optionally predict the result; see the reaction instantly (color, precipitate,
gas, heat); toggle the burner to heat; read the balanced equation and a short
Arabic explanation; the experiment is saved in a local lab notebook; empty the
beaker to start again.
Version 1 limits: fixed list of reactions, qualitative only, no login/server.
All user-facing text is Arabic. Code and comments are English.

STACK (exact versions, do not add or swap libraries without asking):
vite@8.4.1 @vitejs/plugin-react@6.3.1 @vitejs/plugin-basic-ssl@2.3.0
typescript@5.9.3 react@19.3.1 react-dom@19.3.1 @types/react@19.3.3
@types/react-dom@19.3.0 three@0.187.0 @types/three@0.187.0
@react-three/fiber@9.8.2 @react-three/drei@10.7.9 @react-three/xr@6.6.32
zustand@5.1.0 zod@4.6.7 katex@0.19.1 tailwindcss@4.3.5
@tailwindcss/vite@4.3.5 @fontsource/cairo@5.3.1 vitest@5.1.2

No backend, no database, no login. Persist with localStorage (try/catch).

ARCHITECTURE
src/domain/  pure TypeScript: substances, reactions, engine. No React, no Three.
src/data/    substances.json, reactions.json (validated with zod)
src/store/   zustand store
src/scene/   R3F components (bench, vessels, effects)
src/xr/      AR session, hit test, placement
src/ui/      Arabic HTML UI

RULES
1. Work on ONE step only, the one I send. Do not start the next one.
2. Before coding, list the files you will create or change.
3. Do not guess library APIs: read the type definitions in node_modules.
4. No "any", no placeholder code, no TODOs.
5. Never invent chemistry. Use only the reactions I give you.
6. After the step, run `tsc --noEmit`, `vitest run`, `vite build`. Fix errors.
7. End with: what was done, how I test it manually, then STOP and wait.

Save these rules in AGENTS.md. Do not write app code yet.
```

## Step 1

```text
STEP 1 - Scaffold.
Create the Vite + React + TS project with the exact versions, Tailwind v4,
Cairo font, <html lang="ar" dir="rtl">, the folder structure, strict TS,
and scripts: dev, build, test, typecheck.
Done when: an Arabic start screen renders and all checks pass.
```

## Step 2

```text
STEP 2 - Domain engine and data, with unit tests. No 3D.
Reactions (heat = requires heating):
1  HCl + NaOH -> NaCl + H2O                      exothermic
2  AgNO3 + NaCl -> AgCl(s) + NaNO3               white precipitate
3  Zn + 2HCl -> ZnCl2 + H2(g)                    bubbles
4  CuSO4 + 2NaOH -> Cu(OH)2(s) + Na2SO4          blue precipitate
5  Cu(OH)2 -> CuO + H2O              heat        turns black
6  CaCO3 + 2HCl -> CaCl2 + H2O + CO2(g)          bubbles
7  Pb(NO3)2 + 2KI -> PbI2(s) + 2KNO3             yellow precipitate, toxic warning
8  BaCl2 + Na2SO4 -> BaSO4(s) + 2NaCl            white precipitate, toxic warning
9  FeCl3 + 3NaOH -> Fe(OH)3(s) + 3NaCl           reddish-brown precipitate
10 NaHCO3 + HCl -> NaCl + H2O + CO2(g)           bubbles
11 CuSO4.5H2O -> CuSO4 + 5H2O        heat        blue solid turns white
CuSO4.5H2O (solid) and CuSO4 (solution) are different substances; anhydrous
CuSO4 from reaction 11 is a third one.
Phenolphthalein is an indicator, not a reactant: pink while NaOH is present,
colorless otherwise.
Model: a vessel holds a set of substances. A reaction fires when all its
reactants (and heat if required) are present; reactants are replaced by
products, so chains work (4 then 5). Quantities are ignored (qualitative).
No match: message "مفيش تفاعل ضمن تجارب المعمل".
Each reaction has: equation in mhchem syntax, Arabic explanation, visual effects.
Done when: tests cover every reaction, both orders of adding, heat and no-heat,
and an unknown mix.
```

## Step 3

```text
STEP 3 - 3D bench in a normal (non-AR) preview mode, used for development.
Low-poly bottles with Arabic name + formula labels, a transparent beaker,
a burner, phenolphthalein dropper. Real-world scale (bench about 60 cm wide).
Done when: everything is visible and readable on a phone-sized viewport.
```

## Step 4

```text
STEP 4 - Interaction. Support BOTH at all times:
(a) drag: pointer down on a bottle, move it on the bench plane, release over
the beaker to pour; released elsewhere it returns home.
(b) tap bottle (highlight) then tap beaker to pour.
Use R3F pointer events with pointer capture; a small movement threshold
separates tap from drag. Hit areas larger than the meshes.
Add an "empty beaker" button.
Done when: both methods work with mouse and touch.
```

## Step 5

```text
STEP 5 - Effects: pour animation, liquid color transition, settling
precipitate, gas bubbles, steam, burner flame toggle with a heating progress
of 3 seconds before heat reactions fire. Short sounds with Web Audio API.
Cap particles for mid-range Android.
Done when: all 11 reactions look distinct.
```

## Step 6

```text
STEP 6 - AR mode with @react-three/xr.
createXRStore with hitTest and domOverlay; enter immersive-ar from a button.
Show a reticle from a viewer hit test; tap places the bench; a button allows
re-placing. Reuse the same scene and interactions from steps 3-5 and drag on
the placed bench plane. UI goes inside XRDomOverlay; call preventDefault on
"beforexrselect" for UI elements so taps do not reach the 3D scene.
If immersive-ar is unsupported, show an Arabic message and offer preview mode.
Test with the built-in emulator on localhost, then give me steps to test on a
real Android phone (Chrome port forwarding, or HTTPS on the local network).
Done when: placement, drag, tap, heat and reset all work inside AR.
```

## Step 7

```text
STEP 7 - Arabic UI: equation card rendered with KaTeX + mhchem (dir="ltr"),
explanation, safety warnings, optional "what will happen?" prediction before a
reaction, lab notebook saved locally, and 5 challenges
(e.g. "make a blue precipitate", "produce CO2").
Done when: all of it works in both preview and AR without covering the bench.
```

## Step 8

```text
STEP 8 - Review only, no new features. Check performance on Android, session
exit and re-entry, fast repeated taps, lazy loading of the 3D code, and write
README.md in Arabic with run, test and deploy (static HTTPS hosting) steps.
Report every problem found and fix them one by one.
```
