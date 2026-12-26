/**
 * Procedural Pixel-Art Sprite Renderer
 * ------------------------------------
 * Renders crisp 16-bit style sprites onto offscreen canvases using ASCII art grids.
 * Want to use custom PNG sprite sheets later? Replace `drawSprite()` with `ctx.drawImage(...)`.
 */

const spriteCache = new Map();

const SPRITE_DEFS = {
  knight: {
    palette: {
      '.': null,
      'k': '#1b1f3b',
      'a': '#3b6ef5', // cobalt armor
      'l': '#7fa8ff', // armor highlight
      's': '#f4c7a1', // skin
      'h': '#e0a96d', // hair
      'c': '#d93848', // crimson cape
      'w': '#e6eef8', // sword blade
      'g': '#ffd166', // gold trim
    },
    grid: [
      '....hhhh....',
      '...hllllh...',
      '...hssssk...',
      '..c.gggg....',
      '.ccaaaaaww..',
      '.ccaallawww.',
      '.ccaaaaagw..',
      '..caaaaak...',
      '...ak..ak...',
      '...ak..ak...',
      '..kkk..kkk..',
      '............',
    ],
  },
  black_mage: {
    palette: {
      '.': null,
      'k': '#121226',
      'p': '#2e2b85', // mage hat/robe
      'b': '#4e54c8', // highlight
      'g': '#ffd166', // glowing eyes & gold band
      's': '#8d5524', // staff
      'o': '#ff6b35', // staff orb
    },
    grid: [
      '.....pp.....',
      '....ppbp....',
      '...ppbbpp...',
      '..pppppppp..',
      '..kggggggk..',
      '...kkgkkg...',
      '..ppbbbbpp.o',
      '..ppbbbbpps.',
      '..pppppppps.',
      '...pp..pp.s.',
      '...kk..kk.s.',
      '............',
    ],
  },
  white_mage: {
    palette: {
      '.': null,
      'k': '#1e2749',
      'w': '#f4f7ff', // white robe
      'r': '#e63946', // classic red trim
      's': '#f6cfb0', // skin
      'h': '#f4a261', // hair
      't': '#c9a227', // staff
      'c': '#90e0ef', // crystal
    },
    grid: [
      '....wwww....',
      '...wrwwrw...',
      '...hssssk...',
      '...wwwwww...',
      '..wwrwwrww.c',
      '..wwwwwwwwt.',
      '..wwrwwrwwt.',
      '..wwwwwwwwt.',
      '...ww..ww.t.',
      '...rr..rr.t.',
      '...kk..kk...',
      '............',
    ],
  },
  rogue: {
    palette: {
      '.': null,
      'k': '#16202a',
      'g': '#2a9d8f', // emerald tunic
      'l': '#52b788', // highlight
      's': '#f3c6a5', // skin
      'h': '#ffd166', // spiky blond hair
      'b': '#8d5524', // scarf/belt
      'w': '#dce8f5', // daggers
    },
    grid: [
      '...h.hh.h...',
      '...hhhhhh...',
      '...hssssk...',
      '..bbgggg....',
      '.wwggllggw..',
      '..wggllggww.',
      '...ggbbgg...',
      '...gg..gg...',
      '...gk..gk...',
      '..kkk..kkk..',
      '............',
      '............',
    ],
  },
  elder: {
    palette: {
      '.': null,
      'w': '#eef4ff',
      'b': '#4865b8',
      's': '#f2c5a0',
      'g': '#cbd5e1',
      'k': '#1e293b',
      't': '#9a6b32',
    },
    grid: [
      '....gggg....',
      '...gssssg...',
      '...gwwwwg...',
      '...bbbbbb.t.',
      '..bbwbbwbbt.',
      '..bbbbbbbbt.',
      '...bb..bb.t.',
      '...kk..kk...',
    ],
  },
  scholar: {
    palette: {
      '.': null,
      'p': '#7c3aed',
      'l': '#c4b5fd',
      's': '#f2c5a0',
      'h': '#3b2820',
      'k': '#1e1b4b',
      'g': '#ffd166',
    },
    grid: [
      '....hhhh....',
      '...hssssk...',
      '...ppggpp...',
      '..ppllllpp..',
      '..pppppppp..',
      '...pp..pp...',
      '...kk..kk...',
      '............',
    ],
  },
  goblin: {
    palette: {
      '.': null,
      'g': '#55a630',
      'd': '#2b9348',
      'e': '#ffbe0b',
      'b': '#7f4f24',
      'w': '#cbd5e1',
      'k': '#1b261b',
    },
    grid: [
      '..g......g..',
      '..ggddddgg..',
      '...ggeeeg...',
      '...gddddg...',
      '..bbbbbbbb..',
      '.wbbddddbb..',
      '..bbddddbb..',
      '...dd..dd...',
      '..kkk..kkk..',
      '............',
    ],
  },
  flan: {
    palette: {
      '.': null,
      'b': '#0096c7',
      'l': '#48cae4',
      'w': '#caf0f8',
      'd': '#023e8a',
      'e': '#ffe45e',
    },
    grid: [
      '....bbbb....',
      '...bllllb...',
      '..blwwlllb..',
      '..bllllllb..',
      '.bbelbbelbb.',
      '.bbbbbbbbbb.',
      '.bbddddddbb.',
      '.dddddddddd.',
      '............',
    ],
  },
  bomb: {
    palette: {
      '.': null,
      'f': '#ffbe0b',
      'o': '#fb5607',
      'r': '#d90429',
      'd': '#6a040f',
      'w': '#ffffff',
      'k': '#1a0a0a',
    },
    grid: [
      '....f..f....',
      '...foffof...',
      '..foooooof..',
      '..orrrrrro..',
      '.orwkrwkrro.',
      '.orrrrrrrro.',
      '.orrrkkrrro.',
      '..drddddrd..',
      '...dddddd...',
    ],
  },
  iron_knight: {
    palette: {
      '.': null,
      's': '#94a3b8',
      'l': '#e2e8f0',
      'd': '#475569',
      'r': '#ef233c',
      'k': '#0f172a',
      'g': '#ffd166',
    },
    grid: [
      '.....rr.....',
      '....rrrr....',
      '...slllls...',
      '...skrrks...',
      '..ssddddss..',
      '.lssgddgssw.',
      '.lssddddss..',
      '..ssddddss..',
      '...sd..ds...',
      '...dd..dd...',
      '..kkk..kkk..',
    ],
  },
  behemoth: {
    palette: {
      '.': null,
      'p': '#7209b7',
      'v': '#b5179e',
      'c': '#4cc9f0',
      'w': '#e0fbfc',
      'd': '#3a0ca3',
      'e': '#ffbe0b',
      'k': '#10002b',
    },
    grid: [
      '..c....c..cc....',
      '.ccw..cwwc..c...',
      '..ppccppppcc....',
      '.ppvvvppvvvpp...',
      '.pvvvepvvevvp...',
      'ppvvvvvvvvvvpp..',
      'pvvwwvvvvwwvvp..',
      'ppvvddddddvvpp..',
      '.ppddddddddpp...',
      '.ppdd.pp.ddpp...',
      '.kkd..kk..dkk...',
      '................',
    ],
  },
};

function getSpriteCanvas(name, flipX = false) {
  const key = `${name}_${flipX ? 'f' : 'n'}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const def = SPRITE_DEFS[name];
  if (!def) return null;

  const h = def.grid.length;
  const w = def.grid[0].length;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = def.grid[y][x];
      const color = def.palette[ch];
      if (!color) continue;
      octx.fillStyle = color;
      const drawX = flipX ? w - 1 - x : x;
      octx.fillRect(drawX, y, 1, 1);
    }
  }

  spriteCache.set(key, off);
  return off;
}

/** Draws a cached pixel sprite scaled cleanly with nearest-neighbor pixels. */
export function drawSprite(ctx, name, x, y, scale = 3, opts = {}) {
  const { flipX = false, alpha = 1, tint = null, ko = false } = opts;
  const img = getSpriteCanvas(name, flipX);
  if (!img) return;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;

  const drawW = img.width * scale;
  const drawH = img.height * scale;

  if (ko) {
    ctx.translate(x + drawW / 2, y + drawH * 0.78);
    ctx.rotate(Math.PI / 2);
    ctx.globalAlpha = 0.55;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  } else {
    ctx.drawImage(img, Math.round(x), Math.round(y), drawW, drawH);
    if (tint) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = tint;
      ctx.fillRect(Math.round(x), Math.round(y), drawW, drawH);
    }
  }

  ctx.restore();
}

/** Draws an individual overworld tile cleanly at pixel coordinates (px, py). */
export function drawTile(ctx, tileChar, px, py, size, time) {
  switch (tileChar) {
    case '~': {
      ctx.fillStyle = '#154c79';
      ctx.fillRect(px, py, size, size);
      const wave = Math.sin(time * 0.003 + px * 0.08 + py * 0.05) * 3;
      ctx.fillStyle = '#2576b0';
      ctx.fillRect(px + 4 + wave, py + 8, 10, 3);
      ctx.fillRect(px + 14 - wave, py + 20, 11, 3);
      break;
    }
    case '^': {
      ctx.fillStyle = '#2d4739';
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = '#5c677d';
      ctx.beginPath();
      ctx.moveTo(px + 2, py + size - 2);
      ctx.lineTo(px + size / 2, py + 4);
      ctx.lineTo(px + size - 2, py + size - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(px + size / 2 - 5, py + 12);
      ctx.lineTo(px + size / 2, py + 4);
      ctx.lineTo(px + size / 2 + 5, py + 12);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case '.': {
      ctx.fillStyle = '#4f9d5a';
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = '#5fb06a';
      ctx.fillRect(px + 6, py + 6, 4, 4);
      ctx.fillRect(px + 20, py + 22, 4, 4);
      break;
    }
    case ',': {
      ctx.fillStyle = '#3d8b47';
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = '#256b2e';
      ctx.fillRect(px + 5, py + 10, 3, 9);
      ctx.fillRect(px + 10, py + 12, 3, 7);
      ctx.fillRect(px + 20, py + 6, 3, 9);
      ctx.fillRect(px + 24, py + 18, 3, 8);
      break;
    }
    case 'f': {
      ctx.fillStyle = '#245834';
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = '#183f24';
      ctx.beginPath();
      ctx.arc(px + 16, py + 13, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e7d45';
      ctx.beginPath();
      ctx.arc(px + 15, py + 11, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6c492c';
      ctx.fillRect(px + 13, py + 21, 6, 8);
      break;
    }
    case '=': {
      ctx.fillStyle = '#c8b28d';
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = '#a8926e';
      ctx.fillRect(px + 2, py + 2, 12, 12);
      ctx.fillRect(px + 16, py + 16, 14, 12);
      ctx.fillStyle = '#dfd0b3';
      ctx.fillRect(px + 16, py + 3, 12, 10);
      break;
    }
    case 'r': {
      ctx.fillStyle = '#3b3754';
      ctx.fillRect(px, py, size, size);
      ctx.strokeStyle = '#534e75';
      ctx.strokeRect(px + 2, py + 2, size - 4, size - 4);
      ctx.fillStyle = '#4a4569';
      ctx.fillRect(px + 6, py + 6, 8, 8);
      break;
    }
    case 'I': {
      ctx.fillStyle = '#4f9d5a';
      ctx.fillRect(px, py, size, size);
      // Inn roof & walls
      ctx.fillStyle = '#b23a48';
      ctx.fillRect(px + 3, py + 4, size - 6, 12);
      ctx.fillStyle = '#f3e5ab';
      ctx.fillRect(px + 5, py + 16, size - 10, 13);
      ctx.fillStyle = '#6c492c';
      ctx.fillRect(px + 12, py + 20, 8, 9);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('INN', px + 8, py + 13);
      break;
    }
    case 'S': {
      ctx.fillStyle = '#4f9d5a';
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = '#2b59c3';
      ctx.fillRect(px + 3, py + 4, size - 6, 12);
      ctx.fillStyle = '#e8eef5';
      ctx.fillRect(px + 5, py + 16, size - 10, 13);
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(px + 12, py + 20, 8, 9);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('SHOP', px + 5, py + 13);
      break;
    }
    case 'B': {
      ctx.fillStyle = '#31234e';
      ctx.fillRect(px, py, size, size);
      const pulse = 0.65 + 0.35 * Math.sin(time * 0.006);
      ctx.fillStyle = `rgba(76, 201, 240, ${pulse})`;
      ctx.beginPath();
      ctx.moveTo(px + 16, py + 3);
      ctx.lineTo(px + 26, py + 16);
      ctx.lineTo(px + 16, py + 29);
      ctx.lineTo(px + 6, py + 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }
    default: {
      ctx.fillStyle = '#222';
      ctx.fillRect(px, py, size, size);
    }
  }
}

/** Draws a treasure chest on the overworld. */
export function drawChest(ctx, px, py, opened) {
  ctx.save();
  ctx.fillStyle = opened ? '#5c4033' : '#a46422';
  ctx.fillRect(px + 6, py + 10, 20, 14);
  ctx.fillStyle = opened ? '#2b1d16' : '#ffd166';
  ctx.fillRect(px + 6, py + 15, 20, 3);
  if (!opened) {
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(px + 14, py + 14, 4, 5);
  }
  ctx.strokeStyle = '#1e1b2e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 6, py + 10, 20, 14);
  ctx.restore();
}
