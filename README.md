# Crystal Echoes — Final Fantasy Web RPG Template

A zero-build, modular **Final Fantasy-inspired browser RPG template** powered by HTML5 Canvas, vanilla ES Modules, and **GitHub Pages**.

---

## 🎮 Play in Your Browser

### 👉 [**PLAY CRYSTAL ECHOES NOW**](https://dannywandesign.github.io/final-fantasy/)

> Direct link: `https://dannywandesign.github.io/final-fantasy/`
>
> Hosted automatically via **GitHub Pages** directly from this repository's `main` branch.

---

## ✨ What's Included in This Template

- **Overworld Exploration (`src/engine/overworld.js`)**
  - Walkable tilemap featuring **Alden Village**, an **Inn** (heal & save), an **Item Shop** (buy Potions, Hi-Potions, Ethers, and Phoenix Downs), **NPCs** with dialogue, **3 Treasure Chests**, **Wild Encounter Zones** (Meadow, Whispering Woods, Crystal Ruins), and a **Boss Shrine** guarding the **Crystal Behemoth**.
- **Active Time Battle / ATB System (`src/engine/battle.js`)**
  - Classic Final Fantasy IV–IX side-view combat with real-time ATB gauges and a **Wait Mode / Active Mode** toggle (defaults to **WAIT**, pausing ATB while choosing commands).
  - Full command set: **Attack**, **Magic** (Fire, Blizzard, Thunder, Dia, Flare, Cure, Cura, Haste with elemental weaknesses/resistances), **Job Skills**, **Limit Breaks**, **Items**, **Defend**, and **Flee**.
  - EXP, Gil, item drops, and automatic **Level-Up** stat progression.
- **Zero-Build & Self-Contained**
  - Procedural pixel-art sprites (`src/engine/sprites.js`) and Web Audio retro SFX (`src/engine/audio.js`) — no external assets or bundler required. Edit any file, push to `main`, and GitHub Pages updates live.
- **Save / Load**
  - Saves party progress, inventory, Gil, opened chests, and map position to `localStorage`.

---

## 🕹️ Controls

| Action | Keyboard | Mouse / Touch |
| --- | --- | --- |
| Move on Overworld | `WASD` or `Arrow Keys` | On-screen D-Pad |
| Interact / Confirm | `Enter`, `Space`, or `Z` | Click buttons or battle targets |
| Cancel / Back | `Esc` or `X` | Click `Back` |
| Party / Camp Menu | `M` | Click `Party / Heal` |

---

## 🧩 Project Structure & How to Customize

Everything game-design related lives in `src/data/` so you can expand the game without touching engine internals:

```text
final-fantasy/
├── index.html             # Game layout, HUD panels, and modals
├── styles.css             # Classic FF blue-gradient windows & responsive UI
├── README.md              # You are here
└── src/
    ├── main.js            # State machine (Title / Overworld / Battle), modals & Save/Load
    ├── data/
    │   ├── party.js       # Playable heroes, starting stats, growth curves & Limit Breaks
    │   ├── spells.js      # Magic spells, Job Skills, and Limit Break definitions
    │   ├── items.js       # Consumables and Item Shop prices
    │   ├── enemies.js     # Monster stats, AI move weights, weaknesses & encounter tables
    │   └── world.js       # ASCII tilemap grid, NPCs, treasure chests & zone encounter rates
    └── engine/
        ├── audio.js       # Web Audio retro SFX synthesizer
        ├── sprites.js     # Pixel-art sprite matrices & tile renderer (swap for PNGs anytime)
        ├── overworld.js   # Movement, collision, camera, NPCs & encounter meter
        └── battle.js      # ATB Wait-Mode combat engine, animations & damage formulas
```

### Quick Ideas to Build Off This Template
1. **Add a new hero or job:** Duplicate an entry in `src/data/party.js` and give them a pixel palette in `src/engine/sprites.js`.
2. **Design new spells or bosses:** Add entries to `src/data/spells.js` and `src/data/enemies.js`.
3. **Expand the world map:** Edit `MAP_GRID` in `src/data/world.js` or add multi-map portals (e.g., entering a Town or Dungeon interior).
4. **Add equipment & weapons:** Extend hero objects in `src/data/party.js` with `weapon` / `armor` slots that add to `atk` / `def` / `mag`.
5. **Swap in custom sprite sheets:** Replace `drawSprite()` in `src/engine/sprites.js` with `ctx.drawImage()` using your own PNG art.

---

## 💻 Running Locally

Because the game uses ES Modules (`<script type="module">`), serve the folder with any static HTTP server:

```bash
# Using Python
python -m http.server 8080

# Or using Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.
