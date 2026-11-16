# Shadowplay

**Make shadow puppets with your bare hands.** A seated, controller-free VR game for Meta Quest and Meta VR devices, built for the Meta VR Start Developer Competition 2026 (Gaming track, New Experience).

**Play it:** https://shadowplayvr.netlify.app

## The idea

Everyone has made a shadow puppet on a wall. Shadowplay turns that into a VR game where your hands are the whole interface. A lamp glows in front of you and casts the shadow of your real, tracked hands onto a paper wall. Make a bird, a rabbit or a wolf with your fingers, and the shadow story responds.

## What's in the game

- **Story mode:** three short wordless scenes, about 30 seconds each.
  1. Make a **bird** to wake a sleeping child.
  2. Make a **wolf** to scare a crow off a fence.
  3. Make a **rabbit** to help it hop home to its burrow.
- **Shadow Theater:** a free-play mode that opens after the story. Each pose you hold calls a living animal onto the wall where your shadow falls. Birds flap and fly, rabbits hop, and wolves prowl. The animals react to each other: the wolf chases rabbits, and birds and rabbits flee from it, so no two shows are the same.
- **Pinch controls:** pinch (thumb and index finger) to start the game, and pinch the lamp to drag it, which changes how your shadow falls.

## Hand poses

| Pose | How to make it |
|---|---|
| Bird | Open hand, all four fingers straight |
| Rabbit | Index and middle fingers up, ring and pinky curled |
| Wolf | Index, middle and ring fingers up, pinky curled |

Poses must be held for half a second to count. They work with either hand.

## Design goals

- **Hands-first:** the whole experience can be completed without a controller.
- **Seated:** everything happens within about two feet in front of your chest.
- **Short sessions:** a full story run fits inside a short break.
- **Original:** no third-party assets or services. Scenes are drawn procedurally on a canvas, and sound effects are generated with the Web Audio API.

## How it works

- **Pose recognition:** WebXR provides 25 joints per hand. For each finger, the game compares the distance from the wrist to the fingertip against the distance from the wrist to the finger's base. A finger counts as extended above a set ratio, and the combination of extended fingers decides the pose. There is no machine learning, so there is no model to download and no latency.
- **Shadow projection:** every hand joint is projected along a ray from the lamp's position onto the wall plane. Moving the lamp or your hand changes the shadow naturally. The shadow is drawn with instanced circles for speed.
- **Game logic:** a small state machine handles the title screen, the three levels, the ending and Shadow Theater. Theater animals are simple agents with their own behavior (flying, hopping, chasing and fleeing).

## Controls on desktop (for testing without a headset)

| Key | Action |
|---|---|
| `Space` | Start the game |
| `1` / `2` / `3` | Force the bird / rabbit / wolf pose |
| `0` | Clear the forced pose |
| `N` | Skip to the next level |
| `T` | Open Shadow Theater or return to the title |
| `R` | Clear the animals in Shadow Theater |

## Run it locally

Requires Node.js 20.19 or newer.

```
npm install
npm run dev
```

Open the printed `https://localhost` address in a browser. The Immersive Web SDK dev server includes an XR emulator. Click **Enter XR** to start a session. On a Quest, open the hosted link in the Meta Quest Browser and tap **Enter XR**.

## Build

```
npm run build
```

The static site is written to `dist/`. The Vite `base` is `./`, so it works from any hosting path (Netlify, GitHub Pages, Vercel).

## Project structure

| File | Purpose |
|---|---|
| `src/index.ts` | Creates the world and registers the system |
| `src/shadowplay.ts` | Wall, lamp, hand tracking, pose detection, shadow projection |
| `src/game.ts` | Story levels, Shadow Theater, title and ending screens |
| `src/sound.ts` | Sound effects generated with the Web Audio API |

Pose thresholds are at the top of `src/shadowplay.ts` (`EXTEND_RATIO`, `HOLD_MS`, `PINCH_DIST`).

## Testing status

Developed and tested in the Immersive Web SDK XR simulator, which provides controllers rather than finger tracking. Because of this, keyboard shortcuts force the poses during testing. The finger-extension thresholds are designed to be forgiving, but they have not yet been tuned on real hands on a headset.

## Built with

Immersive Web SDK (WebXR), TypeScript, Three.js, Vite and the Web Audio API.

## What's next

- Mixed-reality passthrough so the lamp lights your real room
- More animals and poses
- Shareable player-made puzzles
- A daily challenge
- A shared two-player wall

## Credits

Starter template by Meta (Immersive Web SDK, MIT license). All game code, art and sound in this repository were created for this competition.