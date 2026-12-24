import { piece } from './art.js';
import { techniques, duration } from '../game/sparring.js';
import { reduce } from './dom.js';

const ink = '#161d22',
  cream = '#fff9e8',
  gold = '#ffdc4c',
  red = '#ff593f',
  blue = '#51b8ff';
const team = [red, blue];
const clamp = (x) => Math.max(0, Math.min(1, x));

export function arenaScenery(game) {
  const crowd = game.board.filter((p, i) => p && !game.bout.squares.includes(i));
  const half = Math.ceil(crowd.length / 2);
  const people = crowd
    .map((p, i) => {
      const row = i >= half ? 1 : 0;
      const n = row ? crowd.length - half : half;
      const x = (((i % half) + 0.5) * 640) / n;
      return (
        '<g transform="translate(' +
        (x - 36) +
        ' ' +
        (184 + row * 40) +
        ')"><g class="fan" style="animation-delay:-' +
        ((i * 137) % 600) +
        'ms">' +
        piece(p.kind, p.color).replace('<svg ', '<svg width="72" height="72" ') +
        '</g></g>'
      );
    })
    .join('');
  const lights = Array.from(
    { length: 14 },
    (_, i) => '<circle cx="' + (23 + i * 46) + '" cy="96" r="6" fill="' + cream + '"/>',
  ).join('');
  const tiles = Array.from(
    { length: 8 },
    (_, i) => '<path d="M' + 80 * i + ' 559h40v40h-40z M' + (80 * i + 40) + ' 599h40v40h-40z"/>',
  ).join('');
  return `<svg viewBox="0 0 640 640" class="scenery" aria-hidden="true">
 <rect width="640" height="640" fill="#222b37"/>
 <path fill="#414b61" d="M0 113H640V313H0Z"/>
 <path fill="#69748c" d="M44 97h45l156 211H0V187zM596 97h-45L395 308h245V187z" opacity=".6"/>
 <path fill="#fff" opacity=".12" d="M122 95h42l226 215H220z M520 95h-42L250 310h170z"/>
 ${lights}
 <g transform="rotate(-4 320 152)">
 <path d="M157 133H248L240 114H390L382 133H480L452 154L483 176H394L408 192H220L240 174H148L178 152Z" fill="${gold}" stroke="${ink}" stroke-width="6"/>
 <text x="320" y="169" font-family="Arial,sans-serif" font-size="44" font-weight="1000" font-style="italic" fill="${ink}" text-anchor="middle">Crazy Chezz</text></g>
 <path d="M0 252H640V384H0Z" fill="#717887"/>
 ${people}
 <path d="M0 303H640V399H0Z" fill="#313a46"/>
 <path d="M0 399H640V559H0Z" fill="#efe9d2"/>
 <path d="M0 400L95 400 0 530Z M640 400L545 400 640 530Z" fill="#d2cdbd"/>
 <ellipse cx="320" cy="484" rx="217" ry="51" fill="none" stroke="#d7ccb2" stroke-width="10"/>
 <path d="M0 305H640 M0 346H640 M0 387H640" stroke="${ink}" stroke-width="15"/>
 <path d="M0 305H640" stroke="${red}" stroke-width="8"/>
 <path d="M0 346H640" stroke="${cream}" stroke-width="8"/>
 <path d="M0 387H640" stroke="${blue}" stroke-width="8"/>
 <rect x="-9" y="283" width="38" height="154" rx="12" fill="${red}" stroke="${ink}" stroke-width="6"/>
 <rect x="611" y="283" width="38" height="154" rx="12" fill="${blue}" stroke="${ink}" stroke-width="6"/>
 <path d="M0 552H640V640H0Z" fill="${ink}"/>
 <g fill="#313b40">${tiles}</g>
 <path d="M0 550H640" stroke="${ink}" stroke-width="16"/>
 <path d="M0 550H640" stroke="${gold}" stroke-width="7"/>
 </svg>`;
}

export function paintRing(canvas, b, mode, outro = mode === 'done' ? 1 : 0) {
  const c = canvas.getContext('2d');
  c.setTransform(canvas.width / 640, 0, 0, canvas.height / 640, 0, 0);
  c.clearRect(0, 0, 640, 640);
  c.lineJoin = c.lineCap = 'round';
  function finish(fill, stroke = ink, w = 5) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = w;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function oval(x, y, rx, ry, fill, stroke = ink, w = 5) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    finish(fill, stroke, w);
  }
  function path(d, fill, stroke = ink, w = 5) {
    const shape = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(shape);
    }
    if (stroke) {
      c.lineWidth = w;
      c.strokeStyle = stroke;
      c.stroke(shape);
    }
  }
  function line(x, y, a, z, color = ink, w = 5) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, z);
    finish(null, color, w);
  }
  function text(s, x, y, size, color = cream, align = 'center', outline = 0) {
    c.font = '900 ' + size + 'px Arial,sans-serif';
    c.textAlign = align;
    if (outline) {
      c.strokeStyle = ink;
      c.lineWidth = outline;
      c.strokeText(s, x, y);
    }
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  function limb(x, y, k, m, u, v, color) {
    for (const [w, col] of [
      [22, ink],
      [12, color],
    ]) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(k, m);
      c.lineTo(u, v);
      finish(null, col, w);
    }
  }
  function glove(x, y, r, color) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    path('M-16 4L11 0 12 23 -16 23Z', cream);
    path('M-20 1Q-27 -25 -6 -27Q17 -33 21 -10Q23 3 12 9L-10 10Q-23 9 -20 1Z', color);
    path('M8 -3Q20 -11 22 0Q23 11 8 11', color, ink, 4);
    line(-12, -13, -5, -17, '#ffffffaa', 5);
    line(-8, 16, 3, 16, ink, 3);
    c.restore();
  }
  function shoe(x, y, angle, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    path('M-12 5V-17H9L15 -9Q31 -8 29 6L28 10H-12Z', color);
    line(-10, 5, 26, 5, cream, 4);
    line(9, -9, 4, -5, cream, 3);
    c.restore();
  }
  function boxer(p, i) {
    const fill = i ? '#39404a' : cream,
      face = i ? cream : ink,
      color = team[i];
    const bob = reduce ? 0 : Math.sin(b.tick * 0.14 + i * 2) * 3;
    const stride = p.walking && !reduce ? Math.sin(p.step) : 0;
    let ext = 0;
    if (p.attack) {
      const t = techniques[p.attack];
      ext = clamp(Math.min(p.frame / t.startup, (t.startup + 10 - p.frame) / 9));
      ext = ext * ext * (3 - 2 * ext);
    }
    ext *= 1 - outro;
    const punch = p.attack === 'jab' ? ext : 0,
      kick = p.attack === 'kick' ? ext : 0,
      grab = p.attack === 'throw' ? ext : 0;
    const hurt = p.stun > 0,
      guard = p.guard,
      down = p.hp === 0;
    const x = p.x + ((i ? 462 : 178) - p.x) * outro;
    oval(x, 488, 75 + outro * (down ? 32 : 0), 12, '#272e3929', null);
    c.save();
    c.translate(x, 480);
    c.scale(i ? -1 : 1, 1);
    if (down) {
      c.translate(91 * outro, -50 * outro);
      c.rotate((-Math.PI * outro) / 2);
    } else if (p.thrown && !reduce) {
      const f = 1 - p.stun / 26;
      c.translate(0, -95 - 85 * Math.sin(f * Math.PI));
      c.rotate(-Math.PI * 2 * f);
      c.translate(0, 95);
    }
    const lean = 12 * punch - 13 * kick + 15 * grab + (hurt ? -12 : 0);
    const y = bob + (guard ? 11 : 0) + (hurt ? 6 : 0);
    // Опорная стопа остаётся на настиле. Ударная нога разгибается от колена.
    const back = -34 - 15 * stride,
      front = 34 + 15 * stride + 104 * kick;
    limb(-13, -54 + y, -28, -35, back, -5, fill);
    shoe(back, -4, 0, color);
    limb(15, -54 + y, 37 + 40 * kick, -39 - 60 * kick, front, -5 - 112 * kick, fill);
    shoe(front, -5 - 112 * kick, -kick * 1.17, color);
    c.translate(lean, y);
    const fx = 51 + 47 * grab + 55 * punch,
      fy = -103 - 30 * punch - 30 * guard + 8 * grab;
    limb(17, -92, 42 + 25 * punch, -72 - 41 * punch, fx, fy, fill);
    glove(fx, fy, 0.28 + 1.1 * (punch + grab), color);
    c.rotate(hurt ? -0.19 : guard ? 0.12 : 0.03 + punch * 0.1);
    path('M-44 -52Q-21 -81 -22 -117L22 -117Q20 -80 45 -52Z', fill);
    path('M-43 -66H43Q52 -58 51 -43H-51Q-52 -59 -43 -66Z', fill);
    path('M-47 -61H47V-50H-47Z', color, ink, 3);
    oval(0, -145, 43, 43, fill);
    path('M-43 -159Q0 -171 42 -159L44 -149Q0 -158 -44 -149Z', color, ink, 4);
    path('M-28 -108H26Q34 -106 29 -96H-29Q-34 -107 -28 -108Z', fill, ink, 4);
    for (const x of [3, 27]) {
      if (hurt || down) {
        line(x - 4, -144, x + 4, -136, face, 4);
        line(x - 4, -136, x + 4, -144, face, 4);
      } else {
        line(x, -142, x, -135, face, 6);
        line(x - 7, -151 + (x > 10 ? 5 : 0), x + 6, -151 + (x > 10 ? 0 : 5), face, 4);
      }
    }
    if (hurt) oval(14, -122, 5, 5, face, null);
    else line(10, -122, 21, -122, face, 3);
    const nx = guard ? 18 : -6 + 90 * grab,
      ny = guard ? -130 : -99 + 5 * grab;
    limb(-25, -89, -43 + 32 * grab, -69 - 20 * grab, nx, ny, fill);
    glove(nx, ny, -0.22 + grab * 1.6, color);
    c.restore();
  }
  const fresh = b.impacts[b.impacts.length - 1];
  c.save();
  if (outro === 0 && fresh && !fresh.block && !reduce && b.tick - fresh.time < 5)
    c.translate((b.tick % 2 ? 1 : -1) * 4, 2);
  for (const [i, p] of b.players.entries()) boxer(p, i);
  for (const h of b.impacts) {
    const age = b.tick - h.time + outro * 24;
    if (age > 16) continue;
    c.save();
    c.translate(h.x, 346);
    c.globalAlpha = clamp((17 - age) / 7);
    if (!reduce) {
      for (let i = 0; i < 9; i++) {
        c.rotate((Math.PI * 2) / 9);
        line(22 + age * 2, 0, 50 + age * 2, 0, h.block ? blue : gold, 6);
      }
    }
    text(
      h.block ? 'БЛОК' : h.kind === 'throw' ? 'БРОСОК!' : '−' + h.damage,
      0,
      -59 - age * 3,
      32,
      h.block ? cream : gold,
      'center',
      7,
    );
    c.restore();
  }
  c.restore();
  for (const [i, p] of b.players.entries()) {
    c.save();
    c.translate(i ? 619 : 21, 0);
    text(i ? 'ЧЁРНЫЕ' : 'БЕЛЫЕ', 0, 29, 21, cream, i ? 'right' : 'left');
    text(p.hp, i ? -242 : 242, 29, 21, team[i], i ? 'left' : 'right');
    if (i) c.scale(-1, 1);
    c.fillStyle = '#10151c';
    c.fillRect(0, 37, 242, 24);
    c.fillStyle = team[i];
    c.fillRect(0, 37, p.hp * 2.42, 24);
    c.fillStyle = '#464c58';
    c.fillRect(0, 66, 242, 8);
    c.fillStyle = gold;
    c.fillRect(0, 66, p.energy * 2.42, 8);
    c.restore();
  }
  oval(320, 48, 41, 41, gold, ink, 5);
  text(Math.ceil((duration - b.tick) / 60), 320, 61, 38, ink);
  const labels = {
    ready: 'К БОЮ!',
    playing: 'РАУНД  01',
    paused: 'ПАУЗА',
    done: b.winner === 2 ? 'НИЧЬЯ' : b.players.some((p) => !p.hp) ? 'НОКАУТ!' : 'ПО ОЧКАМ',
  };
  text(labels[mode], 320, 610, 35, gold);
}
