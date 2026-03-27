# Pixel Invaders

A Space Invaders-style arcade game embedded in a compact, Figma-designed card UI. Built with React, TypeScript, and Tailwind CSS.

<img width="869" height="549" alt="Cover" src="https://github.com/user-attachments/assets/c1ab3777-1c29-4287-a475-d68440fa2a8b" />

## Overview

Pixel Invaders lives entirely inside a 340×210px card. Enemies spawn from the right and march left — your job is to dodge them using a vertical slider on the right side of the card. Survive as long as you can; each enemy that passes behind your ship scores a point.

## Controls

| Input | Action |
|---|---|
| Drag slider up/down | Move spaceship up/down |
| Click / tap START | Begin a new game |
| Click / tap RETRY | Restart after game over |

## Features

- **Slider control** — a custom draggable handle (resting + pressed states) drives the ship's vertical position via smooth exponential easing
- **Progressive difficulty** — enemy spawn rate and speed increase as your score climbs
- **3-life system** — dots in the HUD represent remaining lives; a collision costs one life
- **Hi-score tracking** — best score is preserved across retries within the session
- **Start screen** — frosted-glass overlay with the PIXEL INVADERS title and a faint decorative enemy; all game elements are hidden until play begins
- **Game-over screen** — frosted-glass overlay showing your score, best score, and a RETRY button
- **Progressive blur effect** — a layered `backdrop-filter` gradient on the left edge of the card adds depth
- **Pixel typography** — title rendered in [Bitcount Prop Single](https://fonts.google.com/specimen/Bitcount+Prop+Single) (variable font); UI labels in Inter Medium

## Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Styling | Tailwind CSS v4 |
| Animation | `requestAnimationFrame` game loop (no physics library) |
| Font | Bitcount Prop Single via Google Fonts |
| Icons / SVGs | Inline SVGs (spaceship & enemy sprites) |

## Project Structure

```
src/
├── app/
│   ├── App.tsx                    # Root component
│   └── components/
│       └── SpaceGame.tsx          # Entire game — card, loop, overlays, slider
├── imports/
│   └── HandleRound.tsx            # Figma-imported slider handle component
└── styles/
    ├── fonts.css                  # Google Fonts import (Bitcount Prop Single, Inter)
    └── theme.css                  # Design tokens
```

## Key Constants

| Constant | Value | Purpose |
|---|---|---|
| `CARD_W / CARD_H` | 340 × 210 px | Card dimensions |
| `SHIP_MIN_Y / SHIP_MAX_Y` | 45 / 165 px | Vertical travel bounds (24 px margins) |
| `HIT_SHRINK` | 5 px | Hitbox inset for forgiving collisions |
| Easing base | `0.88` | `~12%` of distance covered per frame @ 60 fps |

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) and hit **START**.
