# 🎲 LUCK BOX — RNG Card Clicker

A fast, addictive browser RNG card-pulling clicker game hosted directly on **GitHub Pages**.

Press the mystery box in the center of the screen to pull random cards ranging from **1 in 2** all the way up to **1 in 10,000,000,000**, earn Cash on every pull, evolve your box, drink Luck Potions, and trigger dramatic rare-pull cutscenes!

---

## 🎮 Play in Your Browser

### 👉 [**PLAY LUCK BOX NOW**](https://dannywandesign.github.io/luck-box/)

> Direct link: `https://dannywandesign.github.io/luck-box/`

---

## ✨ Features

- **28 Collectible Cards (`1 in 2` → `1 in 10,000,000,000`)** across 9 escalating tiers:
  - *Common · Uncommon · Rare · Epic · Legendary · Mythic · Celestial · Cosmic · Singularity*
- **Dopamine-Packed Rare Pulls**:
  - Scaling particle explosions, shockwave rings, screen flashes, synthesized Web Audio fanfares, holographic card shine, and full-screen **Lucky Cutscenes** on big hits.
- **10th-Pull Lucky Surge**:
  - Every 10th pull charges the box with a guaranteed **5x → 100,000x+ Luck Surge**.
- **Upgrades, Box Evolutions & Luck Potions**:
  - Upgrade **Clover Charm** (Luck), **Midas Touch** (Cash), **Auto-Opener**, **Multi-Pull**, and **Lucky Surge**.
  - Evolve the central container through **6 Box Tiers** (*Mystery Box → Oak Relic Chest → Gilded Vault → Obsidian Reliquary → Astral Prism → Singularity Cube*).
  - Drink timed **Clover Brew / Starlight Elixir** or arm one-shot **Heavenly Potion (5,000x)** & **Singularity Vial (250,000x)** boosters.
- **Auto-Saving Collection Log**:
  - Tracks discovered cards, pull counts, best pull, and recent pull history automatically in `localStorage`.

---

## 🧩 Project Structure

Zero build tools required — edit any file and push to `main` to update GitHub Pages live:

```text
luck-box/
├── index.html          # Main layout, central box, card spotlight, shop & cutscene overlay
├── styles.css          # Dark-arcade styling, card foil effects & cutscene animations
├── README.md           # Play link & overview
└── src/
    ├── main.js         # Core clicker loop, RNG rolls, upgrades, potions & auto-save
    ├── data/
    │   ├── cards.js    # 28 cards (1 in 2 to 1 in 10,000,000,000) & exact inverse-CDF RNG
    │   └── shop.js     # Upgrades, 6 visual Box Evolutions, and Luck Potions
    └── engine/
        ├── audio.js    # Synthesized Web Audio sound effects & rare-pull fanfares
        └── vfx.js      # Full-viewport canvas particles, shockwaves & floating +$ popups
```
