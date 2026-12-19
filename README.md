# Recycle Protocol: Help Roboldo

*Recycle Protocol: Ajude o Roboldo*

Roboldo, a kind recycling robot, is sad and short-circuited after an illegal dump. Help him recover by sorting recyclables. First-person 3D (Three.js + Vite + Capacitor). Story and design: `STORY_AND_GDD.md`.

**Play / Jogar:** https://misians.github.io/ajude-o-roboldo/

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production files in dist/
```

### Samsung tablet over USB

With USB debugging on and `npm run dev` running:

```bash
adb reverse tcp:5173 tcp:5173
```

Open `http://localhost:5173` in Chrome on the tablet.

### Android app (APK)

The Android project is not generated yet. It needs Android Studio / the Android SDK:

```bash
npm install @capacitor/android
npx cap add android
npm run cap:sync
npx cap open android
```

## Code

| File | Role |
|---|---|
| `src/main.js` | Scene, game state, acts, grab/throw/sort, main loop |
| `src/world.js` | Hall, bins, lights, collisions, line of sight |
| `src/robot.js` | Roboldo: model, moods, drifting, overload surges |
| `src/player.js` | Lia: movement, camera, Eco-Gauntlet |
| `src/items.js` | Recyclables and CONAMA colors |
| `src/face.js` | Robot expressions (3D head) and story portraits |
| `src/controls.js` | Touch, keyboard and mouse |
| `src/story.js` | Dialogue and all text, EN / PT-BR |
| `src/ui.js`, `src/style.css` | HUD and screens |
| `src/audio.js`, `src/effects.js` | Synthesized sound, particles |
