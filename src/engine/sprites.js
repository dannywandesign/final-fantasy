/**
 * Procedural Pixel-Art Sprite & Rustic Tile Renderer
 * --------------------------------------------------
 * Renders crisp 16-bit style sprites and organic, neighbor-aware rustic tiles
 * (auto-tiled shorelines, timber bridges, weathered cobblestone paths,
 * swaying tall grass, layered pine groves, and medieval cottages).
 *
 * Want to use custom PNG sprite sheets later? Replace `drawSprite()` with `ctx.drawImage(...)`.
 */

const spriteCache = new Map();

/** Deterministic pseudo-random [0, 1) from tile coordinates so every tile has subtle organic variety. */
function tileHash(col, row, seed = 0) {
  let n = Math.imul(col * 374761393 + row * 668265263 + seed * 1442695041, 1274126177);
  n = (n ^ (n >>> 16)) >>> 0;
  return n / 4294967296;
}

const SPRITE_DEFS = {
  knight: {
    palette: {
      '.': null,
      'k': '#1f1a17',
      'a': '#455a75', // burnished steel-blue armor
      'l': '#8ea2b8', // steel highlight
      's': '#e8be98', // skin
      'h': '#8f5d38', // chestnut hair
      'c': '#9e3332', // rustic crimson cloak
      'w': '#e2e6eb', // sword blade
      'g': '#d4a657', // antique brass trim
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
      'k': '#17141c',
      'p': '#39325c', // indigo wool robe
      'b': '#5b528c', // weave highlight
      'g': '#e8be5a', // warm amber eyes & clasp
      's': '#7a4e2a', // gnarled wood staff
      'o': '#e87a3e', // ember crystal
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
      'k': '#261e1a',
      'w': '#efe6d5', // warm linen robe
      'r': '#a83c3a', // woven crimson trim
      's': '#ebc29e', // skin
      'h': '#c27b48', // auburn hair
      't': '#9e7438', // oak staff
      'c': '#88d4cc', // pale sea-crystal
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
      'k': '#1c1915',
      'g': '#3b6e56', // forest cloak
      'l': '#609678', // highlight
      's': '#e8be98', // skin
      'h': '#d4a657', // tousled straw hair
      'b': '#7a4b26', // leather belt
      'w': '#d8dfe6', // daggers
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
      'w': '#e8dfd1',
      'b': '#4f5d75',
      's': '#e6bc98',
      'g': '#c7bfb2',
      'k': '#241e1a',
      't': '#82572c',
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
      'p': '#6b4970',
      'l': '#a682ab',
      's': '#e6bc98',
      'h': '#3d281f',
      'k': '#211924',
      'g': '#d9b15f',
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
      'g': '#608c3a',
      'd': '#3f6327',
      'e': '#e8b948',
      'b': '#734b28',
      'w': '#c2c8cc',
      'k': '#1e2418',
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
      'b': '#2b7a94',
      'l': '#5ca8bf',
      'w': '#cde8ef',
      'd': '#1a4f63',
      'e': '#f0cf65',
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
      'f': '#f2b84b',
      'o': '#d9622b',
      'r': '#a82a2a',
      'd': '#591818',
      'w': '#f7efe1',
      'k': '#1f100e',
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
      's': '#7c858f',
      'l': '#bcc4cc',
      'd': '#464d54',
      'r': '#a83238',
      'k': '#191c20',
      'g': '#d4a657',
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
      'p': '#58347a',
      'v': '#874c94',
      'c': '#69c2d4',
      'w': '#e3f4f7',
      'd': '#341d52',
      'e': '#f0c056',
      'k': '#170d26',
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

/** Helper to draw seamless organic sage-green village turf base */
function drawMeadowBase(ctx, px, py, size, col, row, darker = false) {
  const h1 = tileHash(col, row, 1);
  const h2 = tileHash(col, row, 2);
  ctx.fillStyle = darker ? '#49683c' : '#577544';
  ctx.fillRect(px, py, size, size);

  // Subtle organic dither wisps so grass blends seamlessly without tile borders
  ctx.fillStyle = darker ? '#517342' : '#61804c';
  const bx = Math.floor(h1 * 20) + 3;
  const by = Math.floor(h2 * 20) + 3;
  ctx.fillRect(px + bx, py + by, 5, 2);

  ctx.fillStyle = darker ? '#3f5c33' : '#4e6b3c';
  ctx.fillRect(px + ((bx + 13) % 24), py + ((by + 11) % 24), 4, 2);

  // Occasional tiny wildflowers on safe meadow tiles
  if (!darker && tileHash(col, row, 7) > 0.78) {
    const fx = px + 6 + Math.floor(tileHash(col, row, 8) * 18);
    const fy = py + 6 + Math.floor(tileHash(col, row, 9) * 18);
    ctx.fillStyle = tileHash(col, row, 10) > 0.5 ? '#f2dfa8' : '#e6c67c';
    ctx.fillRect(fx, fy, 2, 2);
  }
}

/** Draws a rustic medieval cottage for the Inn or Shop. */
function drawCottage(ctx, px, py, size, variant, time) {
  // Soft ground shadow
  ctx.fillStyle = 'rgba(20, 16, 12, 0.34)';
  ctx.fillRect(px + 3, py + size - 5, size - 4, 5);

  // Stone foundation & warm plaster walls
  ctx.fillStyle = '#ddd1ba';
  ctx.fillRect(px + 4, py + 14, size - 8, 15);
  ctx.fillStyle = '#8b8378';
  ctx.fillRect(px + 4, py + 26, size - 8, 3);

  // Timber framing beams
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(px + 4, py + 14, 2, 15);
  ctx.fillRect(px + size - 6, py + 14, 2, 15);
  ctx.fillRect(px + 4, py + 14, size - 8, 2);

  // Pitched shingled roof
  const roofMain = variant === 'inn' ? '#8f392d' : '#3d5873';
  const roofShade = variant === 'inn' ? '#6b271e' : '#2a3f54';
  const roofLight = variant === 'inn' ? '#ab4d3e' : '#537494';

  ctx.fillStyle = roofShade;
  ctx.fillRect(px + 2, py + 12, size - 4, 4);
  ctx.fillStyle = roofMain;
  ctx.beginPath();
  ctx.moveTo(px + 1, py + 14);
  ctx.lineTo(px + size / 2, py + 2);
  ctx.lineTo(px + size - 1, py + 14);
  ctx.closePath();
  ctx.fill();

  // Roof ridge highlight
  ctx.fillStyle = roofLight;
  ctx.fillRect(px + 9, py + 7, size - 18, 2);
  ctx.fillStyle = '#472c19';
  ctx.fillRect(px + size / 2 - 2, py + 1, 4, 2);

  // Chimney + gentle smoke wisp for Inn
  if (variant === 'inn') {
    ctx.fillStyle = '#6e655c';
    ctx.fillRect(px + size - 9, py + 3, 4, 7);
    const puff = Math.sin(time * 0.004) * 1.5;
    ctx.fillStyle = 'rgba(235, 228, 215, 0.45)';
    ctx.fillRect(px + size - 8 + puff, py - 2, 3, 3);
  }

  // Arched wooden door
  ctx.fillStyle = '#52341e';
  ctx.fillRect(px + 13, py + 20, 6, 9);
  ctx.fillStyle = '#d4a657';
  ctx.fillRect(px + 17, py + 24, 1, 1);

  // Warm candlelit windows
  const glow = 0.85 + 0.15 * Math.sin(time * 0.006 + px);
  ctx.fillStyle = `rgba(245, 206, 118, ${glow})`;
  ctx.fillRect(px + 7, py + 19, 4, 4);
  ctx.fillRect(px + size - 11, py + 19, 4, 4);
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(px + 9, py + 19, 1, 4);
  ctx.fillRect(px + size - 9, py + 19, 1, 4);

  // Crisp rustic nameplate banner just below the roof
  const label = variant === 'inn' ? 'INN' : 'SHOP';
  ctx.fillStyle = 'rgba(28, 21, 16, 0.86)';
  ctx.fillRect(px + 4, py - 10, size - 8, 10);
  ctx.strokeStyle = '#c49f5e';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 4.5, py - 9.5, size - 9, 9);
  ctx.fillStyle = '#f2e3c2';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, px + size / 2, py - 2.5);
  ctx.textAlign = 'left';
}

/** Draws an individual rustic overworld tile with neighbor-aware shorelines & bridges. */
export function drawTile(ctx, tileChar, px, py, size, time, col = 0, row = 0, neighbors = {}) {
  const { n, s, e, w } = neighbors;

  switch (tileChar) {
    case '~': {
      // Deep muted rustic teal water
      ctx.fillStyle = '#244b5e';
      ctx.fillRect(px, py, size, size);

      // Subtle depth gradient near banks
      const landN = n && n !== '~';
      const landS = s && s !== '~';
      const landE = e && e !== '~';
      const landW = w && w !== '~';

      // Gentle animated water glint
      const drift = Math.sin(time * 0.0022 + col * 0.9 + row * 0.6) * 2.5;
      ctx.fillStyle = 'rgba(130, 185, 204, 0.28)';
      ctx.fillRect(px + 6 + drift, py + 9, 9, 2);
      ctx.fillRect(px + 15 - drift, py + 22, 8, 2);

      // Soft sandy/earthy banks & foam edge wherever water meets land
      const bank = '#8c7a5b';
      const foam = 'rgba(214, 229, 232, 0.35)';
      if (landN) {
        ctx.fillStyle = bank;
        ctx.fillRect(px, py, size, 4);
        ctx.fillStyle = foam;
        ctx.fillRect(px, py + 4, size, 2);
      }
      if (landS) {
        ctx.fillStyle = bank;
        ctx.fillRect(px, py + size - 4, size, 4);
        ctx.fillStyle = foam;
        ctx.fillRect(px, py + size - 6, size, 2);
      }
      if (landW) {
        ctx.fillStyle = bank;
        ctx.fillRect(px, py, 4, size);
        ctx.fillStyle = foam;
        ctx.fillRect(px + 4, py, 2, size);
      }
      if (landE) {
        ctx.fillStyle = bank;
        ctx.fillRect(px + size - 4, py, 4, size);
        ctx.fillStyle = foam;
        ctx.fillRect(px + size - 6, py, 2, size);
      }
      break;
    }

    case '^': {
      // Rugged slate & earth mountain peaks
      ctx.fillStyle = '#3c4a38';
      ctx.fillRect(px, py, size, size);

      // Back ridge shadow
      ctx.fillStyle = '#4f4a45';
      ctx.beginPath();
      ctx.moveTo(px - 2, py + size);
      ctx.lineTo(px + 10, py + 9);
      ctx.lineTo(px + 24, py + size);
      ctx.closePath();
      ctx.fill();

      // Main craggy peak
      ctx.fillStyle = '#6b635b';
      ctx.beginPath();
      ctx.moveTo(px + 3, py + size - 1);
      ctx.lineTo(px + size / 2 + 1, py + 4);
      ctx.lineTo(px + size - 1, py + size - 1);
      ctx.closePath();
      ctx.fill();

      // Sunlit left face
      ctx.fillStyle = '#877d72';
      ctx.beginPath();
      ctx.moveTo(px + 3, py + size - 1);
      ctx.lineTo(px + size / 2 + 1, py + 4);
      ctx.lineTo(px + size / 2 - 2, py + size - 1);
      ctx.closePath();
      ctx.fill();

      // Soft warm snowcap
      ctx.fillStyle = '#e6dfd3';
      ctx.beginPath();
      ctx.moveTo(px + size / 2 - 4, py + 11);
      ctx.lineTo(px + size / 2 + 1, py + 4);
      ctx.lineTo(px + size / 2 + 5, py + 11);
      ctx.lineTo(px + size / 2 + 1, py + 9);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case '.': {
      drawMeadowBase(ctx, px, py, size, col, row, false);
      break;
    }

    case ',': {
      // Rustic wild meadow with swaying golden-green grass tufts
      drawMeadowBase(ctx, px, py, size, col, row, true);
      const sway = Math.sin(time * 0.0028 + col * 0.7 + row * 0.5) * 1.2;
      const tufts = [
        [5, 8],
        [18, 6],
        [11, 19],
        [23, 21],
      ];
      for (let i = 0; i < tufts.length; i++) {
        const [ox, oy] = tufts[i];
        const jx = Math.floor((tileHash(col, row, 20 + i) - 0.5) * 4);
        const jy = Math.floor((tileHash(col, row, 30 + i) - 0.5) * 4);
        const tx = px + ox + jx;
        const ty = py + oy + jy;
        ctx.fillStyle = '#2d4724';
        ctx.fillRect(tx, ty + 3, 5, 3);
        ctx.fillStyle = '#6c8c4c';
        ctx.fillRect(tx + sway * 0.6, ty, 2, 5);
        ctx.fillRect(tx + 3 + sway, ty + 1, 2, 4);
      }
      break;
    }

    case 'f': {
      // Layered rustic woodland pines with mossy floor
      drawMeadowBase(ctx, px, py, size, col, row, true);
      ctx.fillStyle = 'rgba(20, 26, 16, 0.35)';
      ctx.beginPath();
      ctx.ellipse(px + 16, py + 26, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk
      ctx.fillStyle = '#5c3f28';
      ctx.fillRect(px + 14, py + 20, 4, 7);

      // Layered evergreen foliage
      const shift = Math.floor((tileHash(col, row, 40) - 0.5) * 3);
      ctx.fillStyle = '#24452b';
      ctx.beginPath();
      ctx.moveTo(px + 5 + shift, py + 22);
      ctx.lineTo(px + 16 + shift, py + 8);
      ctx.lineTo(px + 27 + shift, py + 22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#335e3a';
      ctx.beginPath();
      ctx.moveTo(px + 7 + shift, py + 16);
      ctx.lineTo(px + 16 + shift, py + 4);
      ctx.lineTo(px + 25 + shift, py + 16);
      ctx.closePath();
      ctx.fill();

      // Warm sunlit pine tip
      ctx.fillStyle = '#4e7d4f';
      ctx.fillRect(px + 14 + shift, py + 6, 3, 4);
      break;
    }

    case '=': {
      // Auto-detect timber bridge over water!
      const isVerticalBridge = w === '~' && e === '~';
      const isHorizontalBridge = n === '~' && s === '~';

      if (isVerticalBridge || isHorizontalBridge) {
        // Draw water underneath
        ctx.fillStyle = '#244b5e';
        ctx.fillRect(px, py, size, size);

        // Bridge shadow on water
        ctx.fillStyle = 'rgba(12, 24, 34, 0.45)';
        ctx.fillRect(px + 3, py, size - 4, size);

        // Weathered oak planks
        ctx.fillStyle = '#8c6239';
        ctx.fillRect(px + 3, py, size - 6, size);
        ctx.fillStyle = '#6b4726';
        for (let y = 0; y < size; y += 6) {
          ctx.fillRect(px + 3, py + y, size - 6, 1);
        }
        ctx.fillStyle = '#a37548';
        for (let y = 2; y < size; y += 6) {
          ctx.fillRect(px + 5, py + y, size - 10, 2);
        }

        // Side wooden railings & corner posts
        ctx.fillStyle = '#4d3119';
        ctx.fillRect(px + 2, py, 3, size);
        ctx.fillRect(px + size - 5, py, 3, size);
        ctx.fillStyle = '#b88b58';
        ctx.fillRect(px + 2, py + 2, 3, 5);
        ctx.fillRect(px + size - 5, py + 2, 3, 5);
        ctx.fillRect(px + 2, py + size - 7, 3, 5);
        ctx.fillRect(px + size - 5, py + size - 7, 3, 5);
        break;
      }

      // Rustic packed-earth & worn flagstone village road (no harsh checkerboard!)
      ctx.fillStyle = '#9c8665';
      ctx.fillRect(px, py, size, size);

      // Soft warm earth edges where path meets grass/forest
      const grassEdge = '#6c7c4e';
      if (n && n !== '=' && n !== '~') {
        ctx.fillStyle = grassEdge;
        ctx.fillRect(px, py, size, 3);
      }
      if (s && s !== '=' && s !== '~') {
        ctx.fillStyle = grassEdge;
        ctx.fillRect(px, py + size - 3, size, 3);
      }
      if (w && w !== '=' && w !== '~') {
        ctx.fillStyle = grassEdge;
        ctx.fillRect(px, py, 3, size);
      }
      if (e && e !== '=' && e !== '~') {
        ctx.fillStyle = grassEdge;
        ctx.fillRect(px + size - 3, py, 3, size);
      }

      // Organic weathered flagstones & pebbles (deterministic per tile)
      const stones = [
        [4, 4, 10, 8],
        [17, 5, 11, 7],
        [5, 16, 12, 9],
        [19, 17, 9, 10],
      ];
      for (let i = 0; i < stones.length; i++) {
        const [sx, sy, sw, sh] = stones[i];
        const h = tileHash(col, row, 50 + i);
        if (h < 0.22) continue; // leave natural dirt gaps
        const jx = Math.floor((tileHash(col, row, 60 + i) - 0.5) * 3);
        const jy = Math.floor((tileHash(col, row, 70 + i) - 0.5) * 3);
        ctx.fillStyle = h > 0.65 ? '#b39e7d' : '#a89270';
        ctx.fillRect(px + sx + jx, py + sy + jy, sw - 1, sh - 1);
        ctx.fillStyle = '#7d694c';
        ctx.fillRect(px + sx + jx, py + sy + jy + sh - 1, sw - 1, 1);
      }
      break;
    }

    case 'r': {
      // Weathered moss-touched ancient temple stone
      ctx.fillStyle = '#474352';
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = '#575263';
      ctx.fillRect(px + 2, py + 2, 13, 13);
      ctx.fillRect(px + 17, py + 17, 13, 13);
      ctx.fillStyle = '#383442';
      ctx.fillRect(px + 15, py, 2, size);
      ctx.fillRect(px, py + 15, size, 2);
      if (tileHash(col, row, 80) > 0.55) {
        ctx.fillStyle = '#4f6b47'; // creeping moss
        ctx.fillRect(px + 4, py + 13, 6, 3);
      }
      break;
    }

    case 'I': {
      drawMeadowBase(ctx, px, py, size, col, row, false);
      drawCottage(ctx, px, py, size, 'inn', time);
      break;
    }

    case 'S': {
      drawMeadowBase(ctx, px, py, size, col, row, false);
      drawCottage(ctx, px, py, size, 'shop', time);
      break;
    }

    case 'B': {
      // Ancient Crystal Altar
      ctx.fillStyle = '#383247';
      ctx.fillRect(px, py, size, size);
      ctx.strokeStyle = '#6b607d';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 3, py + 3, size - 6, size - 6);

      const pulse = 0.65 + 0.35 * Math.sin(time * 0.005);
      const glow = ctx.createRadialGradient(px + 16, py + 16, 2, px + 16, py + 16, 15);
      glow.addColorStop(0, `rgba(116, 209, 224, ${0.65 * pulse})`);
      glow.addColorStop(1, 'rgba(116, 209, 224, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px, py, size, size);

      ctx.fillStyle = `rgba(116, 209, 224, ${pulse})`;
      ctx.beginPath();
      ctx.moveTo(px + 16, py + 4);
      ctx.lineTo(px + 25, py + 16);
      ctx.lineTo(px + 16, py + 28);
      ctx.lineTo(px + 7, py + 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8f5f7';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      break;
    }

    default: {
      ctx.fillStyle = '#1f1b18';
      ctx.fillRect(px, py, size, size);
    }
  }
}

/** Draws a rustic iron-banded wooden treasure chest. */
export function drawChest(ctx, px, py, opened) {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(18, 14, 10, 0.36)';
  ctx.fillRect(px + 6, py + 23, 20, 4);

  // Oak chest body
  ctx.fillStyle = opened ? '#4f3a29' : '#855329';
  ctx.fillRect(px + 7, py + 11, 18, 13);
  ctx.fillStyle = opened ? '#36261a' : '#a16938';
  ctx.fillRect(px + 7, py + 11, 18, 5);

  // Brass straps & clasp
  ctx.fillStyle = opened ? '#5e503f' : '#d4a657';
  ctx.fillRect(px + 7, py + 16, 18, 2);
  ctx.fillRect(px + 10, py + 11, 2, 13);
  ctx.fillRect(px + 20, py + 11, 2, 13);
  if (!opened) {
    ctx.fillStyle = '#f5dfb0';
    ctx.fillRect(px + 14, py + 15, 4, 4);
  }

  ctx.strokeStyle = '#261a12';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(px + 7, py + 11, 18, 13);
  ctx.restore();
}
