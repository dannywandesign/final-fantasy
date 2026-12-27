/**
 * Crystal Echoes — Final Fantasy Web RPG Template
 * -----------------------------------------------
 * Entry point tying together the Title Screen, Overworld exploration,
 * ATB Wait-Mode battles, Camp Menu, Item Shop, Dialogue, and Save/Load.
 */

import { createParty, expForNextLevel } from './data/party.js';
import { SPELLS, SKILLS, LIMITS } from './data/spells.js';
import { ITEMS, createInitialInventory } from './data/items.js';
import { OverworldEngine } from './engine/overworld.js';
import { BattleEngine } from './engine/battle.js';
import { audio } from './engine/audio.js';

const SAVE_KEY = 'crystal_echoes_ff_template_v1';

// --- DOM References ---
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const elTitleOverlay = document.getElementById('title-overlay');
const elContinueBtn = document.getElementById('btn-continue');
const elHudTop = document.getElementById('hud-top');
const elZoneName = document.getElementById('zone-name');
const elGilDisplay = document.getElementById('gil-display');
const elDangerFill = document.getElementById('danger-fill');
const elDangerWrap = document.getElementById('danger-wrap');
const elWaitToggle = document.getElementById('btn-wait-mode');
const elSoundBtn = document.getElementById('btn-sound');

const elOverworldBar = document.getElementById('overworld-bar');
const elBattlePanel = document.getElementById('battle-panel');
const elBattleCommands = document.getElementById('battle-commands');
const elBattleSubmenu = document.getElementById('battle-submenu');
const elBattleParty = document.getElementById('battle-party');

const elModal = document.getElementById('modal-overlay');
const elModalTitle = document.getElementById('modal-title');
const elModalBody = document.getElementById('modal-body');
const elModalActions = document.getElementById('modal-actions');

const elDialogue = document.getElementById('dialogue-box');
const elDialogueText = document.getElementById('dialogue-text');

// --- Core Game State ---
const state = {
  mode: 'title', // 'title' | 'overworld' | 'battle'
  party: createParty(),
  inventory: createInitialInventory(),
  gil: 100,
  dialogueQueue: [],
  modalOpen: false,
  lastTime: performance.now(),
  quickDemo: false,
};

// --- Engines ---
const overworld = new OverworldEngine({
  onEncounter: (zone) => startBattle(zone),
  onDialogue: (lines) => openDialogue(lines),
  onInn: () => openInnModal(),
  onShop: () => openShopModal(),
  onBoss: (alreadyDefeated) => openBossPrompt(alreadyDefeated),
  onChest: (chest) => {
    const item = ITEMS[chest.itemId];
    state.inventory[chest.itemId] = (state.inventory[chest.itemId] || 0) + chest.qty;
    state.gil += chest.gil;
    updateTopHud();
    openDialogue([`Opened the chest! Found ${chest.qty}x ${item.name} and ${chest.gil} Gil!`]);
  },
  onZoneChange: (zoneName, danger) => {
    elZoneName.textContent = zoneName;
    elDangerFill.style.width = `${Math.min(100, danger)}%`;
    elDangerFill.style.background =
      danger > 70 ? '#ff4d6d' : danger > 40 ? '#ffd166' : '#52b788';
  },
});

const battle = new BattleEngine({
  onVictory: (summary) => handleBattleVictory(summary),
  onDefeat: () => handleBattleDefeat(),
  onFlee: () => {
    enterOverworld();
    openDialogue(['Got away safely!']);
  },
  onStateChange: () => renderBattleUI(),
});

// --- Mode Transitions ---

function updateTopHud() {
  elGilDisplay.textContent = `${state.gil} Gil`;
  elZoneName.textContent =
    state.mode === 'battle'
      ? `BATTLE — ${battle.zone.toUpperCase()}`
      : overworld.getCurrentZoneName();
  elDangerWrap.classList.toggle('hidden', state.mode !== 'overworld');
  elWaitToggle.classList.toggle('hidden', state.mode !== 'battle');
  elWaitToggle.textContent = battle.waitMode ? 'ATB: WAIT' : 'ATB: ACTIVE';
}

function enterOverworld() {
  state.mode = 'overworld';
  state.quickDemo = false;
  elTitleOverlay.classList.add('hidden');
  elHudTop.classList.remove('hidden');
  elOverworldBar.classList.remove('hidden');
  elBattlePanel.classList.add('hidden');
  updateTopHud();
}

function startNewGame() {
  audio.confirm();
  state.party = createParty();
  state.inventory = createInitialInventory();
  state.gil = 100;
  overworld.reset();
  enterOverworld();
  openDialogue([
    'Welcome to CRYSTAL ECHOES! Move with WASD / Arrow Keys (or the D-Pad below).',
    'Talk to Elder Cid & Scholar Tara in Alden Village, visit the Inn & Shop, then cross the Northern Bridge to face the Crystal Behemoth!',
  ]);
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    state.party = saved.party;
    state.inventory = saved.inventory;
    state.gil = saved.gil;
    overworld.reset(saved.overworld);
    audio.confirm();
    enterOverworld();
    openDialogue(['Save file loaded! Welcome back, warriors of the Crystal.']);
  } catch {
    audio.error();
  }
}

function saveGame() {
  const payload = {
    party: state.party,
    inventory: state.inventory,
    gil: state.gil,
    overworld: overworld.exportState(),
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  audio.confirm();
  refreshContinueButton();
  openDialogue(['Progress saved to browser storage!']);
}

function refreshContinueButton() {
  const hasSave = Boolean(localStorage.getItem(SAVE_KEY));
  elContinueBtn.classList.toggle('hidden', !hasSave);
}

function startBattle(zone = 'meadow', quickDemo = false) {
  state.mode = 'battle';
  state.quickDemo = quickDemo;
  overworld.clearInput();
  elTitleOverlay.classList.add('hidden');
  elHudTop.classList.remove('hidden');
  elOverworldBar.classList.add('hidden');
  elBattlePanel.classList.remove('hidden');
  battle.start(state.party, state.inventory, zone);
  updateTopHud();
  renderBattleUI();
}

// --- Dialogue System ---

function openDialogue(lines) {
  state.dialogueQueue = [...lines];
  elDialogue.classList.remove('hidden');
  elDialogueText.textContent = state.dialogueQueue.shift();
}

function advanceDialogue() {
  if (elDialogue.classList.contains('hidden')) return;
  audio.cursor();
  if (state.dialogueQueue.length > 0) {
    elDialogueText.textContent = state.dialogueQueue.shift();
  } else {
    elDialogue.classList.add('hidden');
  }
}

// --- Modal System (Inn, Shop, Party Menu, Victory, Game Over, Help) ---

function openModal(title, bodyHtml, buttons) {
  state.modalOpen = true;
  overworld.clearInput();
  elModalTitle.textContent = title;
  elModalBody.innerHTML = bodyHtml;
  elModalActions.innerHTML = '';
  buttons.forEach((btn) => {
    const b = document.createElement('button');
    b.className = `ff-btn ${btn.primary ? 'ff-btn-primary' : ''}`;
    b.textContent = btn.label;
    b.addEventListener('click', () => {
      audio.confirm();
      btn.onClick();
    });
    elModalActions.appendChild(b);
  });
  elModal.classList.remove('hidden');
}

function closeModal() {
  state.modalOpen = false;
  elModal.classList.add('hidden');
}

function openInnModal() {
  const cost = 15;
  const canAfford = state.gil >= cost;
  openModal(
    'Alden Inn',
    `<p>Welcome, weary travelers! Rest for the night to fully restore all party HP &amp; MP?</p>
     <p class="muted">Cost: <strong>${canAfford ? `${cost} Gil` : 'Free (on the house!)'}</strong> — Your Gil: ${state.gil}</p>`,
    [
      {
        label: 'Rest & Save',
        primary: true,
        onClick: () => {
          if (canAfford) state.gil -= cost;
          state.party.forEach((h) => {
            h.hp = h.maxHp;
            h.mp = h.maxMp;
          });
          audio.heal();
          updateTopHud();
          closeModal();
          saveGame();
        },
      },
      { label: 'Leave', onClick: closeModal },
    ]
  );
}

function openShopModal() {
  const renderShop = () => {
    const rows = Object.values(ITEMS)
      .map(
        (item) => `
        <div class="shop-row">
          <div>
            <strong>${item.name}</strong> <span class="badge">Owned: ${state.inventory[item.id] || 0}</span>
            <div class="muted small">${item.desc}</div>
          </div>
          <button class="ff-btn ff-btn-sm" data-buy="${item.id}" ${state.gil < item.price ? 'disabled' : ''}>
            Buy (${item.price}G)
          </button>
        </div>`
      )
      .join('');

    openModal(
      `Alden Item Shop — ${state.gil} Gil`,
      `<div class="shop-list">${rows}</div>`,
      [{ label: 'Done', primary: true, onClick: closeModal }]
    );

    elModalBody.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.buy;
        const item = ITEMS[id];
        if (state.gil >= item.price) {
          state.gil -= item.price;
          state.inventory[id] = (state.inventory[id] || 0) + 1;
          audio.confirm();
          updateTopHud();
          renderShop();
        } else {
          audio.error();
        }
      });
    });
  };
  renderShop();
}

function openPartyMenu() {
  if (state.mode !== 'overworld' || state.modalOpen) return;
  const renderCamp = () => {
    const cards = state.party
      .map(
        (h, idx) => `
        <div class="party-card">
          <div class="party-card-head">
            <strong>${h.name}</strong>
            <span class="badge">Lv.${h.level} ${h.job}</span>
          </div>
          <div class="stat-line">HP: ${h.hp}/${h.maxHp} &nbsp;|&nbsp; MP: ${h.mp}/${h.maxMp}</div>
          <div class="stat-line muted small">
            ATK ${h.atk} · DEF ${h.def} · MAG ${h.mag} · SPD ${h.speed} · EXP ${h.exp}/${expForNextLevel(h.level)}
          </div>
          <div class="party-card-actions">
            <button class="ff-btn ff-btn-sm" data-potion="${idx}" ${(state.inventory.potion || 0) <= 0 || h.hp <= 0 || h.hp >= h.maxHp ? 'disabled' : ''}>
              Potion (${state.inventory.potion || 0})
            </button>
            <button class="ff-btn ff-btn-sm" data-cure="${idx}" ${h.hp <= 0 || h.hp >= h.maxHp ? 'disabled' : ''}>
              Seraph Cure (4MP)
            </button>
          </div>
        </div>`
      )
      .join('');

    openModal(
      `Party & Camp — ${state.gil} Gil`,
      `<div class="party-grid">${cards}</div>`,
      [
        { label: 'Save Game', onClick: () => { closeModal(); saveGame(); } },
        { label: 'Close', primary: true, onClick: closeModal },
      ]
    );

    elModalBody.querySelectorAll('[data-potion]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hero = state.party[Number(btn.dataset.potion)];
        if ((state.inventory.potion || 0) > 0 && hero.hp > 0 && hero.hp < hero.maxHp) {
          state.inventory.potion -= 1;
          hero.hp = Math.min(hero.maxHp, hero.hp + ITEMS.potion.amount);
          audio.heal();
          renderCamp();
        }
      });
    });

    elModalBody.querySelectorAll('[data-cure]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hero = state.party[Number(btn.dataset.cure)];
        const healer = state.party.find((m) => m.id === 'aeris' && m.hp > 0 && m.mp >= 4);
        if (healer && hero.hp > 0 && hero.hp < hero.maxHp) {
          healer.mp -= 4;
          hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(healer.mag * 3.8));
          audio.heal();
          renderCamp();
        } else {
          audio.error();
        }
      });
    });
  };
  renderCamp();
}

function openBossPrompt(alreadyDefeated) {
  openModal(
    'Crystal Shrine',
    alreadyDefeated
      ? '<p>The Shrine glows calmly. Would you like to challenge the <strong>Crystal Behemoth</strong> again for practice?</p>'
      : '<p>A menacing roar echoes from the corrupted crystal! Challenge the <strong>Crystal Behemoth</strong>?</p><p class="muted small">Tip: Level 2–3 and a stock of Potions/Phoenix Downs are recommended!</p>',
    [
      {
        label: 'Fight Boss!',
        primary: true,
        onClick: () => {
          closeModal();
          startBattle('boss');
        },
      },
      { label: 'Step Back', onClick: closeModal },
    ]
  );
}

function handleBattleVictory({ exp, gil, drops, levelUps, isBoss }) {
  state.gil += gil;
  drops.forEach((id) => {
    state.inventory[id] = (state.inventory[id] || 0) + 1;
  });

  if (isBoss) overworld.bossDefeated = true;

  const dropText = drops.length
    ? `<p>Loot found: <strong>${drops.map((id) => ITEMS[id].name).join(', ')}</strong></p>`
    : '';
  const lvText = levelUps.length
    ? `<div class="levelup-box">${levelUps
        .map((l) => `★ ${l.heroName} reached Level ${l.newLevel}!`)
        .join('<br/>')}</div>`
    : '';
  const bossBanner = isBoss
    ? `<p class="gold-text"><strong>THE CRYSTAL IS RESTORED!</strong> You conquered the template boss — keep exploring or customize the code to build your own adventure!</p>`
    : '';

  openModal(
    isBoss ? 'BOSS VICTORY!' : 'VICTORY!',
    `${bossBanner}
     <p>Gained <strong>${exp} EXP</strong> and <strong>${gil} Gil</strong>!</p>
     ${dropText}
     ${lvText}`,
    [
      {
        label: state.quickDemo ? 'Another Battle' : 'Continue',
        primary: true,
        onClick: () => {
          closeModal();
          if (state.quickDemo) {
            startBattle('forest', true);
          } else {
            enterOverworld();
          }
        },
      },
      ...(state.quickDemo
        ? [{ label: 'Explore Overworld', onClick: () => { closeModal(); enterOverworld(); } }]
        : []),
    ]
  );
}

function handleBattleDefeat() {
  openModal(
    'PARTY FALLEN',
    '<p>Your party was overwhelmed in battle. Return to Alden Inn with full HP &amp; MP?</p>',
    [
      {
        label: 'Revive at Alden Inn',
        primary: true,
        onClick: () => {
          state.party.forEach((h) => {
            h.hp = h.maxHp;
            h.mp = h.maxMp;
            h.limitGauge = 0;
          });
          overworld.x = 6;
          overworld.y = 13;
          overworld.renderX = 6;
          overworld.renderY = 13;
          closeModal();
          enterOverworld();
        },
      },
    ]
  );
}

function openHelpModal() {
  openModal(
    'Controls & Template Guide',
    `<ul class="help-list">
       <li><strong>Move:</strong> WASD / Arrow Keys (or on-screen D-Pad)</li>
       <li><strong>Interact / Confirm:</strong> Enter, Space, or Z (or click!)</li>
       <li><strong>Party Menu:</strong> M &nbsp;|&nbsp; <strong>Cancel / Back:</strong> Esc or X</li>
       <li><strong>ATB Combat:</strong> When a hero's ATB bar fills, choose Attack, Magic, Skill, Item, Defend, or Limit Break! Toggle <em>WAIT / ACTIVE</em> in the top bar anytime.</li>
       <li><strong>Template Files:</strong> Edit <code>src/data/party.js</code>, <code>spells.js</code>, <code>enemies.js</code>, and <code>world.js</code> to build your own Final Fantasy adventure.</li>
     </ul>`,
    [{ label: 'Got It', primary: true, onClick: closeModal }]
  );
}

// --- Battle HUD Rendering ---

function renderBattleUI() {
  if (state.mode !== 'battle') return;
  const activeHero = battle.getActiveHero();

  // 1. Party Status Rows (Right side of battle HUD)
  elBattleParty.innerHTML = state.party
    .map((h, idx) => {
      const isActive = battle.activeHeroIndex === idx && h.hp > 0;
      const isKo = h.hp <= 0;
      const hpPct = Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100));
      const atbPct = Math.max(0, Math.min(100, h.atb));
      const limPct = Math.max(0, Math.min(100, h.limitGauge));
      return `
        <div class="battle-hero-row ${isActive ? 'active-turn' : ''} ${isKo ? 'ko' : ''}">
          <div class="hero-name-col">
            <span class="hero-name">${isActive ? '▶ ' : ''}${h.name}</span>
            <span class="hero-lv">Lv${h.level}</span>
          </div>
          <div class="hero-stat-col">
            <span class="hp-val ${hpPct < 25 ? 'low' : ''}">HP ${h.hp}/${h.maxHp}</span>
            <span class="mp-val">MP ${h.mp}/${h.maxMp}</span>
          </div>
          <div class="hero-bars-col">
            <div class="bar-track" title="ATB Gauge">
              <div class="bar-fill atb-fill ${atbPct >= 100 ? 'ready' : ''}" style="width:${atbPct}%"></div>
            </div>
            <div class="bar-track limit-track" title="Limit Break">
              <div class="bar-fill limit-fill ${limPct >= 100 ? 'ready' : ''}" style="width:${limPct}%"></div>
            </div>
          </div>
        </div>`;
    })
    .join('');

  // 2. Command Panel (Left side of battle HUD)
  if (!activeHero || battle.animating || battle.finished) {
    elBattleCommands.classList.remove('hidden');
    elBattleCommands.innerHTML = `<div class="waiting-msg">${
      battle.finished ? 'Battle concluding...' : 'Charging ATB gauges...'
    }</div>`;
    elBattleSubmenu.classList.add('hidden');
    return;
  }

  const limitReady = activeHero.limitGauge >= 100;
  const cmds = [
    { id: 'attack', label: 'Attack' },
    ...(limitReady ? [{ id: 'limit', label: `★ ${LIMITS[activeHero.limit].name}`, gold: true }] : []),
    { id: 'magic', label: 'Magic', disabled: !activeHero.spells.length },
    { id: 'skill', label: 'Skill' },
    { id: 'item', label: 'Item' },
    { id: 'defend', label: 'Defend' },
    { id: 'flee', label: 'Flee' },
  ];

  elBattleCommands.innerHTML = cmds
    .map(
      (c) => `
      <button class="cmd-btn ${c.gold ? 'cmd-limit' : ''}" data-cmd="${c.id}" ${c.disabled ? 'disabled' : ''}>
        ${c.label}
      </button>`
    )
    .join('');

  elBattleCommands.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => battle.chooseRootCommand(btn.dataset.cmd));
  });

  // 3. Submenu (Magic / Skill / Item / Target)
  if (battle.menuStage === 'root') {
    elBattleCommands.classList.remove('hidden');
    elBattleSubmenu.classList.add('hidden');
    return;
  }

  elBattleCommands.classList.add('hidden');
  elBattleSubmenu.classList.remove('hidden');

  if (battle.menuStage === 'magic') {
    const items = activeHero.spells.map((id) => SPELLS[id]);
    elBattleSubmenu.innerHTML = `
      <div class="submenu-head"><span>Magic — ${activeHero.mp} MP</span><button class="sub-back" id="sub-back">Back</button></div>
      <div class="submenu-list">
        ${items
          .map(
            (sp) => `
          <button class="sub-btn" data-spell="${sp.id}" ${activeHero.mp < sp.mp ? 'disabled' : ''}>
            <span>${sp.name}</span><span class="cost">${sp.mp} MP</span>
          </button>`
          )
          .join('')}
      </div>`;
    elBattleSubmenu.querySelectorAll('[data-spell]').forEach((b) => {
      b.addEventListener('click', () => battle.selectAbility(SPELLS[b.dataset.spell]));
    });
  } else if (battle.menuStage === 'skill') {
    const items = activeHero.skills.map((id) => SKILLS[id]);
    elBattleSubmenu.innerHTML = `
      <div class="submenu-head"><span>${activeHero.job} Skills</span><button class="sub-back" id="sub-back">Back</button></div>
      <div class="submenu-list">
        ${items
          .map(
            (sk) => `
          <button class="sub-btn" data-skill="${sk.id}" ${activeHero.mp < sk.mp ? 'disabled' : ''}>
            <span>${sk.name}</span><span class="cost">${sk.mp > 0 ? `${sk.mp} MP` : 'FREE'}</span>
          </button>`
          )
          .join('')}
      </div>`;
    elBattleSubmenu.querySelectorAll('[data-skill]').forEach((b) => {
      b.addEventListener('click', () => battle.selectAbility(SKILLS[b.dataset.skill]));
    });
  } else if (battle.menuStage === 'item') {
    const owned = Object.values(ITEMS).filter((it) => (state.inventory[it.id] || 0) > 0);
    elBattleSubmenu.innerHTML = `
      <div class="submenu-head"><span>Items</span><button class="sub-back" id="sub-back">Back</button></div>
      <div class="submenu-list">
        ${
          owned.length
            ? owned
                .map(
                  (it) => `
                <button class="sub-btn" data-item="${it.id}">
                  <span>${it.name}</span><span class="cost">x${state.inventory[it.id]}</span>
                </button>`
                )
                .join('')
            : '<div class="muted small">No items left!</div>'
        }
      </div>`;
    elBattleSubmenu.querySelectorAll('[data-item]').forEach((b) => {
      b.addEventListener('click', () => battle.selectItem(b.dataset.item));
    });
  } else if (battle.menuStage === 'target') {
    elBattleSubmenu.innerHTML = `
      <div class="submenu-head"><span>Choose Target (${battle.pendingAction.name})</span><button class="sub-back" id="sub-back">Back</button></div>
      <div class="submenu-list">
        ${battle.targetList
          .map(
            (t, i) => `
          <button class="sub-btn ${i === battle.targetIndex ? 'selected' : ''}" data-target="${i}">
            <span>${t.type === 'enemy' ? t.unit.displayName : t.unit.name}</span>
            <span class="cost">HP ${t.unit.hp}/${t.unit.maxHp}</span>
          </button>`
          )
          .join('')}
      </div>`;
    elBattleSubmenu.querySelectorAll('[data-target]').forEach((b) => {
      b.addEventListener('mouseenter', () => {
        battle.targetIndex = Number(b.dataset.target);
      });
      b.addEventListener('click', () => battle.confirmTarget(Number(b.dataset.target)));
    });
  }

  const backBtn = document.getElementById('sub-back');
  if (backBtn) backBtn.addEventListener('click', () => battle.cancelSubmenu());
}

// --- Input Bindings ---

const KEY_TO_DIR = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

window.addEventListener('keydown', (e) => {
  if (state.mode === 'title') {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startNewGame();
    }
    return;
  }

  if (!elDialogue.classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'z') {
      e.preventDefault();
      advanceDialogue();
    }
    return;
  }

  if (state.modalOpen) {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'x') {
      closeModal();
    }
    return;
  }

  if (state.mode === 'overworld') {
    const dir = KEY_TO_DIR[e.code];
    if (dir) {
      e.preventDefault();
      overworld.setDirHeld(dir, true);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'z') {
      e.preventDefault();
      overworld.interact();
    } else if (e.key.toLowerCase() === 'm') {
      openPartyMenu();
    }
  } else if (state.mode === 'battle') {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'x') {
      battle.cancelSubmenu();
    } else if (battle.menuStage === 'target') {
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        battle.targetIndex = (battle.targetIndex - 1 + battle.targetList.length) % battle.targetList.length;
        audio.cursor();
        renderBattleUI();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        battle.targetIndex = (battle.targetIndex + 1) % battle.targetList.length;
        audio.cursor();
        renderBattleUI();
      } else if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'z') {
        e.preventDefault();
        battle.confirmTarget();
      }
    }
  }
});

window.addEventListener('keyup', (e) => {
  const dir = KEY_TO_DIR[e.code];
  if (dir) overworld.setDirHeld(dir, false);
});

canvas.addEventListener('click', (e) => {
  if (state.mode !== 'battle') return;
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
  battle.handleCanvasClick(mx, my);
});

elDialogue.addEventListener('click', advanceDialogue);

// Title buttons
document.getElementById('btn-new-game').addEventListener('click', startNewGame);
elContinueBtn.addEventListener('click', loadSavedGame);
document.getElementById('btn-quick-battle').addEventListener('click', () => {
  audio.confirm();
  state.party = createParty();
  state.inventory = createInitialInventory();
  startBattle('meadow', true);
});

// Top HUD buttons
elSoundBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  elSoundBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
});

elWaitToggle.addEventListener('click', () => {
  const wait = battle.toggleWaitMode();
  elWaitToggle.textContent = wait ? 'ATB: WAIT' : 'ATB: ACTIVE';
  audio.cursor();
});

document.getElementById('btn-help').addEventListener('click', () => {
  audio.cursor();
  openHelpModal();
});

// Overworld bar & D-pad controls
document.getElementById('btn-party-menu').addEventListener('click', () => {
  audio.confirm();
  openPartyMenu();
});
document.getElementById('btn-interact').addEventListener('click', () => overworld.interact());
document.getElementById('btn-save').addEventListener('click', saveGame);

document.querySelectorAll('[data-dir]').forEach((btn) => {
  const dir = btn.dataset.dir;
  const start = (e) => {
    e.preventDefault();
    overworld.setDirHeld(dir, true);
  };
  const stop = () => overworld.setDirHeld(dir, false);
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
});

// --- Title Screen Background Animation ---

function renderTitleBackdrop(time) {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#14100d');
  grad.addColorStop(0.58, '#241d17');
  grad.addColorStop(1, '#0e0b09');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Drifting warm ember & starlight motes
  for (let i = 0; i < 44; i++) {
    const x = (i * 83 + time * 0.007 * ((i % 3) + 1)) % canvas.width;
    const y = (i * 47) % canvas.height;
    const alpha = 0.22 + 0.45 * Math.abs(Math.sin(time * 0.002 + i));
    ctx.fillStyle = `rgba(232, 206, 152, ${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Glowing Crystal emblem
  const cx = canvas.width / 2;
  const cy = canvas.height / 2 - 48 + Math.sin(time * 0.0025) * 5;
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 96);
  glow.addColorStop(0, 'rgba(216, 174, 98, 0.35)');
  glow.addColorStop(0.55, 'rgba(116, 198, 212, 0.16)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6db8c4';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34);
  ctx.lineTo(cx + 20, cy);
  ctx.lineTo(cx, cy + 34);
  ctx.lineTo(cx - 20, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dceef0';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34);
  ctx.lineTo(cx + 20, cy);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.fill();
}

// --- Main Loop ---
let uiThrottle = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - state.lastTime) / 1000);
  state.lastTime = now;

  if (state.mode === 'title') {
    renderTitleBackdrop(now);
  } else if (state.mode === 'overworld') {
    const paused = state.modalOpen || !elDialogue.classList.contains('hidden');
    overworld.update(dt, paused);
    overworld.render(ctx, canvas.width, canvas.height, now);
  } else if (state.mode === 'battle') {
    battle.update(dt);
    battle.render(ctx, canvas.width, canvas.height, now);
    // Smoothly refresh ATB bars at ~15fps without rebuilding command buttons
    uiThrottle += dt;
    if (uiThrottle >= 0.065) {
      uiThrottle = 0;
      const fills = elBattleParty.querySelectorAll('.atb-fill');
      state.party.forEach((h, i) => {
        if (fills[i]) {
          fills[i].style.width = `${Math.max(0, Math.min(100, h.atb))}%`;
          fills[i].classList.toggle('ready', h.atb >= 100);
        }
      });
    }
  }

  requestAnimationFrame(tick);
}

refreshContinueButton();
requestAnimationFrame(tick);
