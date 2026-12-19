# Recycle Protocol: Help Roboldo — Story & Game Design Document

## 1. High Concept
**Recycle Protocol: Help Roboldo** (*Ajude o Roboldo*) is a heartwarming **3D First-Person Android recycling adventure** built for tablets and phones (Three.js + Vite + Capacitor). You play as **Lia Verde**, a caring young eco-technician who arrives at the **UERN-9 Eco-Sorting Complex** to find **Roboldo**—the kind, gentle blue recycling robot (modeled directly on the UERN `AnimRobo` robot)—heartbroken and overloaded after an illegal mountain of unsorted garbage flooded his facility and short-circuited his systems.

---

## 2. Characters

### Protagonist (Player): Lia Verde
- **Role**: Junior Eco-Technician and Roboldo's best friend at the UERN-9 Eco-Sorting Complex.
- **Visual Design**: Emerald-green & recycled-denim utility jacket with neon lime safety stripes, compact solar-powered backpack, clear goggles on her curly dark hair, rugged boots, and her **First-Person Magnetic Eco-Gauntlet** (right hand) that scans materials in CONAMA colors (**Blue = Paper, Red = Plastic, Green = Glass, Yellow = Metal**) and emits a soothing **Stabilizer Eco-Pulse** to calm overloaded circuits.

### Ally in Need: Roboldo (Good Robot!)
- **Visual Reference**: Faithfully adapted from `caduce3/jogo-da-memoria-UERN/Assets/AnimRobo`:
  - Rounded rectangular **sky-blue riveted head** (`#78a9ff`) with side ear-caps and **twin curved black antennae** topped with sky-blue ovoid bulbs.
  - Expressive animated face starting in **`triste`** (sad eyes, drooping antennae, slumped arms), flashing **`alegre`** (big beaming smile!) whenever Lia sorts recyclables correctly or stabilizes his circuits, and celebrating in full **`alegre`** at the end!
  - **Trapezoidal light-blue riveted chassis** with a large glossy **royal-blue chest display screen** (`#2025e8`), two royal-blue lower buttons, thin black rod arms, spherical blue elbows, and **U-shaped pincer claws**.
- **Personality & Story Arc**:
  - Roboldo loves nature and spent years keeping the coastal city clean.
  - One rainy night, a massive illegal dumping overflowed the sorting hall with mixed garbage, jamming the bins and short-circuiting Roboldo's core.
  - He starts **sad and overwhelmed**, blaming himself for letting the recyclables pile up toward the landfill.
  - With Lia's kindness, recycling teamwork, and Stabilizer Eco-Pulses, Roboldo recovers his circuits and celebrates saving 100% of the bay!

---

## 3. Story Campaign (3 Acts)

### Act 1 — Roboldo Alone in the Mess (*O Começo Triste*)
- **Opening (Sad)**: The sorting hall is dim and cluttered with mixed trash. Roboldo sits slumped in the center (`triste.png`), antennae drooping:
  - *"Lia... they dumped mountains of unsorted trash overnight. My sorting core short-circuited and I couldn't stop it. I'm sorry... I let everyone down."*
  - **Lia**: *"Hey, Roboldo—don't be sad! You're not alone. Let's sort this together, one piece at a time!"*
- **Objective**: Sort **6 recyclables** into the right CONAMA bins (**Blue Paper**, **Red Plastic**, **Green Glass**, **Yellow Metal**). Every correct sort makes Roboldo briefly smile (`alegre`) and restores warm light to the hall!

### Act 2 — Overload Surges (*Ajudando nos Curto-Circuitos*)
- **Story Beat**: Clean energy starts flowing back into Roboldo, and he eagerly hovers up to help—but his damaged stabilizers trigger involuntary electric **Overload Surges** (`talk.png` / `triste.png`):
  - *"Wait, Lia! My battery is coming back, but the short-circuit is making me drift and spark! I don't want to bump into you—use your Eco-Pulse to calm my circuits while you sort!"*
- **Objective**: Sort **8 recyclables** while dodging Roboldo's accidental overload rings and using Lia's **Eco-Pulse (Repair Pulse)** to gently stabilize him (5 seconds of calm blue-emerald recovery with a grateful smile!).

### Act 3 — Together for the Planet (*Juntos pela Reciclagem*)
- **Story Beat**: The conveyor belt clears the final rush of mixed waste. Roboldo's core flickers fast as it nears 100% repair:
  - *"Just 10 more recyclables, Lia! My circuits are almost completely healed—I know we can save every single piece!"*
- **Objective**: Sort the final **10 recyclables** to fill the Clean Energy Core to **100%**.
- **Ending (Joyful)**: The facility bursts into bright emerald light! Roboldo's face transforms to **`alegre.png`** (huge smile, both U-claws raised!):
  - *"WE DID IT, LIA!! My circuits are 100% healed and nothing went to the landfill! Thank you for helping me—you're the best partner a robot could ever ask for!"*

---

## 4. Controls (Android Tablet & Desktop)
- **Move**: Left Virtual Joystick (Touch) / `W A S D` or Arrows (Desktop)
- **Look Around**: Drag right side of screen (Touch) / Mouse (Desktop)
- **Grab / Throw Recyclable**: **PEGAR / JOGAR** button (Touch) / `E` or Left Click (Desktop)
- **Eco-Pulse (Calm & Stabilize Roboldo)**: **ECO-PULSO** button (Touch) / `Q`, `Space`, or Right Click (Desktop)
