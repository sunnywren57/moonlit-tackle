// MOONLIT TACKLE painter: moonlit waters, one integrated lantern-boat
// painting per pose (fisherwoman + boat + lanterns + near water as a single
// illustration), leaping fish, splashes, rain and fireflies — one canvas.
import { WATERS } from './data.js';

export const W = 1280, H = 720;
const WATER_Y = 512;
const norm = ([x, y]) => { const d = Math.hypot(x, y) || 1; return [x / d, y / d]; };

// Mouth point of every fish illustration, as a fraction of its image
// (measured from the artwork), so the line ends inside the mouth
// interior for all 60 species, at any size or tilt.
export const MOUTHS = {
  0:[.024,.638],1:[.012,.465],2:[.013,.85],3:[.084,.606],4:[.039,.652],5:[.069,.743],
  6:[.045,.62],7:[.039,.607],8:[.041,.598],9:[.043,.556],10:[.047,.559],11:[.06,.609],
  12:[.011,.838],13:[.015,.665],14:[.028,.632],15:[.023,.605],16:[.043,.563],17:[.05,.635],
  18:[.025,.546],19:[.014,.549],20:[.015,.669],21:[.047,.549],22:[.028,.505],23:[.035,.582],
  24:[.026,.531],25:[.035,.559],26:[.025,.496],27:[.018,.5],28:[.017,.599],29:[.028,.491],
  30:[.058,.748],31:[.055,.546],32:[.026,.505],33:[.025,.755],34:[.065,.579],35:[.069,.61],
  36:[.025,.544],37:[.047,.529],38:[.0,.569],39:[.05,.528],40:[.034,.532],41:[.072,.5],
  42:[.026,.569],43:[.029,.514],44:[.081,.621],45:[.025,.539],46:[.031,.747],47:[.009,.566],
  48:[.028,.557],49:[.069,.546],50:[.065,.205],51:[.675,.245],52:[.075,.085],53:[.045,.08],
  54:[.015,.325],55:[.32,.08],56:[.019,.652],57:[.069,.438],58:[.076,.534],59:[.032,.518],
};
export function fishArtSrc(fish) {
  return fish.sprite ? `assets/sprites/fish-${fish.sprite}.webp`
    : `assets/sprites/fish/${fish.id}.webp`;
}

export class Painter {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.t = 0; this.particles = []; this.ripples = [];
    this.images = {};
    const names = ['backdrop', 'plate-cast', 'plate-reel', 'plate-triumph',
      'fish-koi', 'fish-eel', 'fish-snapper', 'fish-lantern', 'fish-ray', 'fish-arowana'];
    for (const n of names) {
      const img = new Image();
      img.src = `assets/sprites/${n}.webp`;
      this.images[n] = img;
    }
    // every one of the 60 species has its own painted illustration, and
    // every lure too — no procedural placeholder fish anywhere
    this.fishImages = {};
    for (let id = 0; id < 60; id++) {
      if (id >= 50 && id <= 55) continue; // the six legends above
      const img = new Image();
      img.src = `assets/sprites/fish/${id}.webp`;
      this.fishImages[id] = img;
    }
    this.lureImages = {};
    for (let id = 0; id < 18; id++) {
      const img = new Image();
      img.src = `assets/sprites/lure/${id}.webp`;
      this.lureImages[id] = img;
    }
    this.fireflies = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 173) % W, y: 300 + ((i * 97) % 260), p: i * 1.7, s: 0.5 + (i % 5) / 6,
    }));
    this.stars = Array.from({ length: 90 }, (_, i) => ({
      x: (i * 211) % W, y: (i * 67) % 240, r: 0.6 + (i % 3) * 0.5, p: i,
    }));
  }
  ready() { return this.images.backdrop.complete; }

  splash(x, y, n = 26, power = 1, color = '190,230,245') {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const v = (90 + Math.random() * 240) * power;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.55 + Math.random() * 0.5, t: 0, r: 1.4 + Math.random() * 3.2, color });
    }
    this.ripples.push({ x, y, r: 6, t: 0 });
  }
  sparkle(x, y, n = 18) {
    for (let i = 0; i < n; i++) {
      this.particles.push({ x: x + (Math.random() - 0.5) * 160, y: y + (Math.random() - 0.5) * 120,
        vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 60,
        life: 0.9 + Math.random() * 0.7, t: 0, r: 1.6 + Math.random() * 2.6, color: '255,214,110' });
    }
  }

  draw(game, dt) {
    this.t += dt;
    const c = this.ctx;
    this.drawBackdrop(game);
    this.drawWater(game);
    const boat = this.drawBoatAndFisher(game);
    this.boat = boat; // rod tip + lantern, shared with fish/hook geometry
    this.drawLineAndBobber(game, boat);
    this.drawFightFish(game);
    this.drawParticles(dt);
    this.drawWeather(game);
    // vignette
    const vg = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,8,18,0.42)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }

  drawBackdrop(game) {
    const c = this.ctx, img = this.images.backdrop;
    const water = WATERS[game.water];
    // each water frames the valley differently: pan + zoom the painting
    const pans = [[0.08, 1.25], [0.30, 1.12], [0.02, 1.35], [0.0, 1.45], [0.45, 1.05], [0.22, 1.3]];
    const [pan, zoom] = pans[game.water];
    if (img.complete && img.naturalWidth) {
      const dw = W * zoom, dh = dw * img.naturalHeight / img.naturalWidth;
      // some waters mirror the valley so each shore reads as its own place
      const flip = [2, 4, 5].includes(game.water);
      c.save();
      if (flip) { c.translate(W, 0); c.scale(-1, 1); }
      c.drawImage(img, -pan * (dw - W), Math.min(0, WATER_Y + 90 - dh), dw, dh);
      c.restore();
    } else {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, water.sky); g.addColorStop(1, '#0a2036');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    c.fillStyle = water.tint; c.fillRect(0, 0, W, H);
    // dusk -> deep night -> dawn wash by the clock
    const night = Math.sin(Math.min(1, game.clock) * Math.PI);
    c.fillStyle = `rgba(6,10,34,${0.10 + night * 0.16})`; c.fillRect(0, 0, W, H);
    if (game.clock > 0.86) {
      c.fillStyle = `rgba(255,150,80,${(game.clock - 0.86) * 1.6})`; c.fillRect(0, 0, W, WATER_Y);
    }
    for (const s of game.weather === 'rain' ? [] : this.stars) {
      c.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(this.t * 0.8 + s.p));
      c.fillStyle = '#eaf2ff';
      c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  drawWater(game) {
    const c = this.ctx;
    const g = c.createLinearGradient(0, WATER_Y - 40, 0, H);
    g.addColorStop(0, 'rgba(16,52,78,0.28)');
    g.addColorStop(0.35, 'rgba(10,38,62,0.72)');
    g.addColorStop(1, 'rgba(5,20,38,0.94)');
    c.fillStyle = g; c.fillRect(0, WATER_Y - 40, W, H - WATER_Y + 40);
    // moon glitter path
    for (let i = 0; i < 70; i++) {
      const y = WATER_Y + 8 + ((i * 53) % 190);
      const spread = 40 + (y - WATER_Y) * 0.85;
      const x = 800 + Math.sin(i * 12.9 + this.t * (0.7 + (i % 5) * 0.13)) * spread;
      const len = 8 + (i % 7) * 5 + (y - WATER_Y) * 0.12;
      c.globalAlpha = 0.10 + 0.22 * Math.abs(Math.sin(this.t * 1.6 + i * 2.1));
      c.fillStyle = i % 4 ? '#ffe9b0' : '#bfe4ff';
      c.fillRect(x - len / 2, y, len, 2);
    }
    c.globalAlpha = 1;
    // drifting ripple strokes
    c.strokeStyle = 'rgba(160,210,235,0.20)'; c.lineWidth = 1.6;
    for (let i = 0; i < 26; i++) {
      const y = WATER_Y + 14 + ((i * 71) % 185);
      const x = ((i * 263 + this.t * (9 + (i % 4) * 4)) % (W + 160)) - 80;
      const len = 26 + (i % 5) * 17;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + len / 2, y - 3.5, x + len, y);
      c.stroke();
    }
    // fireflies over the reeds (they shelter when it rains)
    for (const f of game.weather === 'rain' ? [] : this.fireflies) {
      const x = f.x + Math.sin(this.t * f.s + f.p) * 26;
      const y = f.y + Math.cos(this.t * f.s * 0.8 + f.p) * 15;
      const a = Math.max(0, Math.sin(this.t * 1.4 + f.p * 3));
      if (a < 0.25) continue;
      const glow = c.createRadialGradient(x, y, 0, x, y, 13);
      glow.addColorStop(0, `rgba(255,226,130,${0.75 * a})`);
      glow.addColorStop(1, 'rgba(255,226,130,0)');
      c.fillStyle = glow;
      c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill();
    }
  }

  // The fisherwoman, her boat, both lanterns and the near water are ONE
  // painting per pose: shared lantern light, feet planted on the deck with
  // contact shadow, hull reflection painted in. The whole plate bobs and
  // rocks as a single unit; her lean in a fight tilts the hull with her
  // weight. Per-pose anchors (rod tip, bow lantern, catch basket) are
  // measured from each plate's geometry as fractions of its size, then
  // rotated by the same rock angle, so the line always leaves the rod tip
  // she is actually holding.
  drawBoatAndFisher(game) {
    const c = this.ctx;
    const pose = game.screen === 'catch' ? 'triumph'
      : (game.phase === 'fight' || game.phase === 'waiting' || game.phase === 'bite') ? 'reel'
      : 'cast';
    const img = this.images['plate-' + pose];
    const anchors = {
      cast:    { tip: [0.728, 0.030], lantern: [0.885, 0.420], basket: [0.215, 0.640] },
      reel:    { tip: [0.742, 0.096], lantern: [0.875, 0.420], basket: [0.170, 0.600] },
      triumph: { tip: [0.045, 0.230], lantern: [0.885, 0.440], basket: [0.215, 0.610] },
    }[pose];
    const bob = Math.sin(this.t * 1.15) * 4;
    const sway = Math.sin(this.t * 0.9) * 0.008;
    const lean = game.phase === 'fight' && game.fight
      ? -0.05 - game.fight.tension * 0.10 + Math.sin(this.t * 9) * 0.006 * game.fight.tension
      : Math.sin(this.t * 1.3) * 0.012;
    const rock = sway + lean * 0.38;
    const pw = 664;
    const ph = img.complete && img.naturalWidth
      ? pw * img.naturalHeight / img.naturalWidth : 450;
    const pivot = [332, 602 + bob];
    const left = pivot[0] - pw / 2, top = 656 + bob - ph;
    const place = ([fx, fy]) => {
      const x = left + fx * pw, y = top + fy * ph;
      const cos = Math.cos(rock), sin = Math.sin(rock);
      const dx = x - pivot[0], dy = y - pivot[1];
      return [pivot[0] + dx * cos - dy * sin, pivot[1] + dx * sin + dy * cos];
    };
    // soft shadow the hull casts on the water, under the painted reflection
    c.fillStyle = 'rgba(3,14,26,0.50)';
    c.beginPath(); c.ellipse(330, 632 + bob, 305, 30, 0, 0, 7); c.fill();
    if (img.complete && img.naturalWidth) {
      c.save();
      c.translate(pivot[0], pivot[1]); c.rotate(rock);
      c.translate(-pivot[0], -pivot[1]);
      c.drawImage(img, left, top, pw, ph);
      // this water's ambient wash over the plate, so the same painting
      // sits in a green pond, an amber canal or a violet reef
      const wash = c.createRadialGradient(330, 430, 60, 330, 430, 420);
      wash.addColorStop(0, WATERS[game.water].tint);
      wash.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.55; c.fillStyle = wash;
      c.beginPath(); c.ellipse(330, 440, 360, 250, 0, 0, 7); c.fill();
      c.globalAlpha = 1;
      // bow lantern glow breathing over hull, deck and her rim light
      const [lx, ly] = [left + anchors.lantern[0] * pw, top + anchors.lantern[1] * ph];
      const flicker = 0.92 + Math.sin(this.t * 7.3) * 0.05 + Math.sin(this.t * 13.7) * 0.03;
      const glow = c.createRadialGradient(lx, ly, 0, lx, ly, 170 * flicker);
      glow.addColorStop(0, 'rgba(255,196,96,0.34)');
      glow.addColorStop(0.45, 'rgba(255,160,60,0.12)');
      glow.addColorStop(1, 'rgba(255,160,60,0)');
      c.fillStyle = glow;
      c.beginPath(); c.arc(lx, ly, 170 * flicker, 0, 7); c.fill();
      if (pose === 'triumph' && game.lastCatch) {
        // The fish she holds aloft IS the species just caught — the same
        // illustration as the catch card, sized by its weight, belly
        // resting in her gripping hand, lit by the same lantern glow.
        // (The plate itself holds no fish; this is drawn per catch.)
        const caught = game.lastCatch;
        const fimg = caught.fish.sprite
          ? this.images['fish-' + caught.fish.sprite]
          : this.fishImages[caught.fish.id];
        if (fimg && fimg.complete && fimg.naturalWidth) {
          const aspect = fimg.naturalWidth / fimg.naturalHeight;
          const grow = Math.max(0.8, Math.min(1.28, 0.82 + caught.kg / 14));
          let fw = 124 * grow, fh = fw / aspect;
          if (fh > 116 * grow) { fh = 116 * grow; fw = fh * aspect; }
          const handX = left + 0.403 * pw, handY = top + 0.118 * ph;
          const cx = handX + 6, cy = handY - fh * 0.34;
          // contact shadow where belly meets fingers
          c.fillStyle = 'rgba(40,16,6,0.35)';
          c.beginPath(); c.ellipse(handX, handY + 3, fw * 0.30, 7, 0, 0, 7); c.fill();
          c.save();
          c.translate(cx, cy);
          c.rotate(-0.16 + Math.sin(this.t * 2.2) * 0.045); // alive, wriggling
          if (caught.fish.rarity >= 2) {
            c.shadowColor = 'rgba(255,210,110,0.55)'; c.shadowBlur = 22;
          } else {
            c.shadowColor = 'rgba(255,196,96,0.35)'; c.shadowBlur = 12;
          }
          c.drawImage(fimg, -fw / 2, -fh / 2, fw, fh);
          c.restore(); c.shadowBlur = 0;
          // sparkles shaken off the held fish, same magic as the plate
          for (let i = 0; i < 9; i++) {
            const a = this.t * 1.7 + i * 2.4;
            const sx = cx + Math.cos(a) * fw * 0.55;
            const sy = cy + Math.sin(a * 1.3) * fh * 0.55;
            c.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(this.t * 3 + i * 1.9));
            c.fillStyle = '#ffe9b0';
            c.beginPath(); c.arc(sx, sy, 1.8, 0, 7); c.fill();
          }
          c.globalAlpha = 1;
        }
      }
      if (game.basket.length) {
        const [kx, ky] = [left + anchors.basket[0] * pw, top + anchors.basket[1] * ph];
        // a small tally tag tied on the basket rim itself
        c.fillStyle = 'rgba(10,24,38,0.82)';
        c.beginPath(); c.ellipse(kx, ky - 8, 30, 14, 0, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,205,130,0.65)'; c.lineWidth = 1.4; c.stroke();
        c.fillStyle = '#ffd98a'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center';
        c.fillText(`${game.basket.length} in basket`, kx, ky - 3);
      }
      c.restore();
    }
    // haze band across the waterline melts the painted near-water into
    // the scene water, so hull, reflection and lake read as one surface
    const haze = c.createLinearGradient(0, 552, 0, 668);
    haze.addColorStop(0, 'rgba(170,205,230,0)');
    haze.addColorStop(0.55, 'rgba(170,205,230,0.10)');
    haze.addColorStop(1, 'rgba(10,34,56,0.30)');
    c.fillStyle = haze; c.fillRect(0, 552, 720, 116);
    return { tip: place(anchors.tip), lantern: place(anchors.lantern),
      feet: place([0.42, 0.72]) };
  }

  bobberPos(game, boat = null) {
    if (!game.bobber) return null;
    if (game.phase === 'flying') {
      // the lure leaves from the rod tip she is holding, not a fixed point
      const k = Math.min(1, game.flight);
      const [sx, sy] = boat ? boat.tip : [game.bobber.x * W, game.bobber.y * H];
      const x = sx + (game.bobber.tx * W - sx) * k;
      const y = sy + (game.bobber.ty * H - sy) * k
        - Math.sin(k * Math.PI) * 190;
      return [x, y];
    }
    const dip = game.phase === 'bite' ? 13 + Math.sin(this.t * 26) * 5
      : game.phase === 'waiting' && game.nibbleAt === 0 ? Math.sin(this.t * 5) * 3 : 0;
    return [game.bobber.tx * W, game.bobber.ty * H + Math.sin(this.t * 2.1) * 3.5 + dip];
  }

  // The fishing line as part of the painting, not a vector overlay: warm
  // translucent moonlit tone (never pure white), thicker at the rod tip
  // and thinning toward the fish, a soft glow pass under a fine core so
  // it sits in the haze, and brightness that varies along its length as
  // it catches lantern and moon light unevenly. Endpoints stay exact:
  // first sample is the rod tip, last sample is the hook/bobber/lure.
  paintedLine(x0, y0, cx, cy, x1, y1, opts = {}) {
    const c = this.ctx;
    const tension = opts.tension ?? 0;
    const danger = tension > 0.92;
    const lantern = opts.lantern ?? [x0, y0];
    const N = 56;
    const pt = (k) => {
      const u = 1 - k;
      return [u * u * x0 + 2 * u * k * cx + k * k * x1,
              u * u * y0 + 2 * u * k * cy + k * k * y1];
    };
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    // passes: faint cool shadow under, warm halo, then the fine core
    const passes = [
      { w0: 3.4, w1: 1.7, dy: 1.6, alpha: 0.16, col: () => [10, 28, 46] },
      { w0: 5.2, w1: 2.4, dy: 0, alpha: 0.10, col: () => [255, 216, 152] },
      { w0: danger ? 2.1 : 1.8, w1: 0.75, dy: 0, alpha: 1, core: true },
    ];
    for (const pass of passes) {
      for (let i = 0; i < N; i++) {
        const k0 = i / N, k1 = (i + 1) / N, km = (k0 + k1) / 2;
        const [ax, ay] = pt(k0), [bx, by] = pt(k1);
        let col, alpha;
        if (pass.core) {
          // warm near the lantern-lit tip, cooling to pale moonlight
          // toward the fish; danger tints it rose without going neon
          col = mix([255, 224, 168], [198, 222, 238], Math.min(1, km * 1.25));
          if (danger) col = mix(col, [255, 158, 138], 0.5);
          const mx = (ax + bx) / 2, my = (ay + by) / 2;
          const lampD = Math.hypot(mx - lantern[0], my - lantern[1]);
          const lampBoost = Math.max(0, 1 - lampD / 460) * 0.20;
          const shimmer = 0.93 + 0.07 * Math.sin(km * 9 - this.t * 1.2);
          alpha = Math.min(0.82, (0.46 + lampBoost + tension * 0.13) * shimmer);
        } else {
          col = pass.col();
          alpha = pass.alpha * (0.75 + 0.25 * Math.sin(km * Math.PI));
        }
        c.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha.toFixed(3)})`;
        c.lineWidth = pass.w0 + (pass.w1 - pass.w0) * km;
        c.beginPath();
        c.moveTo(ax, ay + pass.dy);
        c.lineTo(bx, by + pass.dy);
        c.stroke();
      }
    }
    c.restore();
  }

  drawLineAndBobber(game, boat) {
    const c = this.ctx;
    // triumph pose lifts the fish with both hands — no rod in hand, no line
    if (game.screen === 'catch') return;
    const [tx, ty] = boat.tip;
    if (game.phase === 'snapped') {
      // the broken line recoils and dangles from the tip; the bobber is gone
      this.paintedLine(tx, ty, tx + 46, ty + 60,
        tx + 18 + Math.sin(this.t * 7) * 8, ty + 118, { lantern: boat.lantern });
      return;
    }
    if (game.phase === 'escaped') {
      // the fish shook the hook free: the whole rig recoils toward the
      // rod and hangs from the tip — line, bobber, leader, empty hook —
      // nothing floats on the water untethered
      const swayX = Math.sin(this.t * 5.2) * 14;
      const bx = tx + 96 + swayX, by = ty + 168;
      this.paintedLine(tx, ty, tx + 70 + swayX, ty + 84, bx, by - 17,
        { lantern: boat.lantern });
      this.drawBobber(bx, by, false);
      const hx = bx + 8 + swayX * 0.5, hy = by + 52;
      this.paintedLine(bx, by + 9, bx + 6 + swayX * 0.4, by + 32, hx, hy - 14,
        { lantern: boat.lantern });
      const u = norm([bx - hx, by - hy]);
      this.drawHook({ mouth: [hx, hy], eye: [hx, hy - 14], s: 0.95,
        u, side: [u[1], -u[0]] });
      return;
    }
    if (game.phase === 'aim' || game.phase === 'charging') {
      // loose line from the rod tip, the actual tied-on lure dangling
      const swayX = Math.sin(this.t * 1.8) * 12;
      const lx = tx + 20 + swayX, ly = ty + 122;
      this.paintedLine(tx, ty, tx + 32 + swayX, ty + 70, lx, ly,
        { lantern: boat.lantern });
      const img = this.lureImages[game.lure];
      if (img && img.complete && img.naturalWidth) {
        const lh = 52, lw = lh * img.naturalWidth / img.naturalHeight;
        c.save(); c.translate(lx, ly); c.rotate(Math.sin(this.t * 1.8) * 0.16);
        c.shadowColor = 'rgba(255,220,150,0.55)'; c.shadowBlur = 10;
        c.drawImage(img, -lw / 2, -4, lw, lh);
        c.restore(); c.shadowBlur = 0;
      }
      if (game.phase === 'charging') this.drawChargeArc(game, boat);
      return;
    }
    const target = game.phase === 'fight' && game.fight
      ? this.hookGeom(game, boat.tip).inside : this.bobberPos(game, boat);
    if (!target) return;
    // The line leaves the rod TIP and runs INTO the fish's mouth: the
    // hook is inside the mouth, so the line's last sample is a point in
    // the mouth interior, past the lips — never tied to a hook eye
    // dangling outside, never ending at the lip surface. (Waiting: the
    // line ties to the top of the bobber's stem.) Even at full tension
    // it keeps a micro catenary — a real line under load still curves a
    // little — and the sag deepens as tension falls or while waiting.
    const lineEnd = game.phase === 'fight' ? target : [target[0], target[1] - 17];
    const tension = game.phase === 'fight' && game.fight ? game.fight.tension : 0;
    const sag = game.phase === 'fight' ? 12 + (1 - Math.min(1, tension)) * 32
      : game.phase === 'flying' ? 30 : 70;
    this.paintedLine(tx, ty, (tx + lineEnd[0]) / 2, (ty + lineEnd[1]) / 2 + sag,
      lineEnd[0], lineEnd[1], { tension, lantern: boat.lantern });
    if (game.phase !== 'fight') {
      const [x, y] = target;
      if (game.phase !== 'flying') {
        c.strokeStyle = 'rgba(180,225,245,0.5)'; c.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const r = 14 + ((this.t * 26 + i * 17) % 48);
          c.globalAlpha = 0.55 - r / 130;
          c.beginPath(); c.ellipse(x, y + 7, r, r * 0.30, 0, 0, 7); c.stroke();
        }
        c.globalAlpha = 1;
      }
      this.drawBobber(x, y, game.phase === 'bite');
    }
  }

  // a painted bobber: glossy red-and-white float sitting IN the water,
  // stem up, with its own reflection — not a flat circle on the surface
  drawBobber(x, y, bite) {
    const c = this.ctx;
    c.fillStyle = 'rgba(200,230,245,0.20)';
    c.beginPath(); c.ellipse(x, y + 11, 13, 4, 0, 0, 7); c.fill();
    const g = c.createRadialGradient(x - 3, y - 4, 1, x, y, 11);
    g.addColorStop(0, '#fffaf0'); g.addColorStop(0.55, '#f0e4cc'); g.addColorStop(1, '#b8a888');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, 9.5, 0, 7); c.fill();
    const rg = c.createRadialGradient(x - 3, y - 6, 1, x, y - 2, 11);
    rg.addColorStop(0, '#ff8a70'); rg.addColorStop(0.6, '#d93a2a'); rg.addColorStop(1, '#8f1f14');
    c.fillStyle = rg;
    c.beginPath(); c.arc(x, y, 9.5, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,30,20,0.55)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x - 9.5, y); c.lineTo(x + 9.5, y); c.stroke();
    c.fillStyle = '#3a2a1a'; c.fillRect(x - 1.3, y - 19, 2.6, 11);
    c.fillStyle = '#ffd257';
    c.beginPath(); c.arc(x, y - 20, 3.4, 0, 7); c.fill();
    if (bite) {
      const pop = 1 + Math.sin(this.t * 18) * 0.12;
      c.save(); c.translate(x + 24, y - 46); c.scale(pop, pop);
      c.font = '900 50px Georgia, serif'; c.textAlign = 'center';
      c.lineWidth = 8; c.strokeStyle = '#5c1408';
      c.strokeText('!', 0, 0); c.fillStyle = '#ffd257'; c.fillText('!', 0, 0);
      c.restore();
    }
  }

  drawChargeArc(game, boat) {
    const c = this.ctx;
    const [tx, ty] = boat.tip;
    // dotted trajectory preview toward the zones: soft lantern-lit motes
    // with a halo, not hard UI dots pasted over the painting
    const power = game.charge;
    const endX = (0.40 + power * 0.44) * W, endY = (0.585 + power * 0.20) * H;
    for (let i = 1; i <= 14; i++) {
      const k = i / 14;
      const x = tx + (endX - tx) * k;
      const y = ty + (endY - ty) * k - Math.sin(k * Math.PI) * 190;
      const r = 2.2 + k * 2.0;
      const glow = c.createRadialGradient(x, y, 0, x, y, r * 3.2);
      glow.addColorStop(0, `rgba(255,232,175,${0.62 + k * 0.30})`);
      glow.addColorStop(0.45, `rgba(255,214,140,${0.22 + k * 0.12})`);
      glow.addColorStop(1, 'rgba(255,214,140,0)');
      c.fillStyle = glow;
      c.beginPath(); c.arc(x, y, r * 3.2, 0, 7); c.fill();
    }
    // landing ripple: two soft translucent rings, like disturbed water
    for (const [rx, ry, a, lw] of [[34, 11, 0.34, 3.2], [27, 8.5, 0.55, 1.7]]) {
      c.strokeStyle = `rgba(255,226,160,${a})`; c.lineWidth = lw;
      c.beginPath();
      c.ellipse(endX, endY, rx + Math.sin(this.t * 6) * 4, ry, 0, 0, 7);
      c.stroke();
    }
  }

  fightFishPos(game) {
    const f = game.fight;
    // the fish stays in open water right of the boat: never inside the
    // hull, never under the fight panel, however much line is out
    const x = 575 + (f.distance / 85) * 500 + Math.sin(this.t * 2.6) * 10 * f.direction;
    const leapK = f.leap > 0 ? Math.sin((0.85 - f.leap) / 0.85 * Math.PI) : 0;
    const y = WATER_Y + 62 + (f.distance / 85) * 46 - leapK * (104 + f.fish.rarity * 22)
      + Math.sin(this.t * 3.1) * 5;
    return [x, y, leapK];
  }

  // fight geometry shared by the fish, the hook and the line's far end
  fightGeom(game) {
    const f = game.fight;
    const [x, y, leapK] = this.fightFishPos(game);
    const size = Math.min(212, 80 + f.kg * 10 + f.fish.rarity * 20);
    const tilt = -0.5 + leapK * 0.9 + Math.sin(this.t * 11) * 0.14 * (0.4 + f.tension);
    return { x, y, leapK, size, tilt };
  }

  // drawn size of a fish illustration at a given fight size
  fishDrawSize(fish, size) {
    const img = fish.sprite ? this.images['fish-' + fish.sprite] : this.fishImages[fish.id];
    const aspect = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1.6;
    if (fish.sprite) { const h = size * 1.28; return [h * aspect, h]; }
    const w = size * 1.62; return [w, w / aspect];
  }

  // where the mouth opening is, in world space: the mouth point
  // measured from that species' own illustration, rotated by the tilt
  hookPos(game) {
    const { x, y, size, tilt } = this.fightGeom(game);
    const fish = game.fight.fish;
    const [w, h] = this.fishDrawSize(fish, size);
    const [mx, my] = MOUTHS[fish.id] || [0.03, 0.55];
    const hx = (mx - 0.5) * w, hy = (my - 0.5) * h;
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    return [x + hx * cos - hy * sin, y + hx * sin + hy * cos];
  }

  // full hook geometry: the hook itself sits INSIDE the mouth, so what
  // shows is the line crossing the lips. mouth = the lip opening,
  // inside = a point in the mouth interior along the fish's own body
  // axis (head -> tail), where the line ends. u = pull direction
  // (mouth -> rod tip), side = the bend side, eye kept for the empty
  // rig that dangles after an escape.
  hookGeom(game, tip) {
    const mouth = this.hookPos(game);
    const { size, tilt } = this.fightGeom(game);
    const s = Math.max(0.62, Math.min(1.3, size / 155));
    const u = norm([tip[0] - mouth[0], tip[1] - mouth[1]]);
    const side = [u[1], -u[0]];
    const eye = [mouth[0] + (u[0] * 19 + side[0] * 0.5) * s,
                 mouth[1] + (u[1] * 19 + side[1] * 0.5) * s];
    // into the mouth: along the body axis from the lips, deep enough
    // that the line visibly disappears inside, scaled with the fish
    const depth = Math.max(15, Math.min(30, size * 0.17));
    const into = [Math.cos(tilt), Math.sin(tilt)];
    const inside = [mouth[0] + into[0] * depth, mouth[1] + into[1] * depth];
    return { mouth, inside, eye, s, u, side };
  }

  drawFightFish(game) {
    if (game.phase !== 'fight' || !game.fight) return;
    const c = this.ctx, f = game.fight;
    const { x, y, leapK, size, tilt } = this.fightGeom(game);
    // wake + foam ring at the surface under the fish
    const surfY = WATER_Y + 62 + (f.distance / 85) * 46;
    c.strokeStyle = 'rgba(200,238,250,0.65)'; c.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      const r = 30 + ((this.t * 60 + i * 26) % 74);
      c.globalAlpha = 0.7 - r / 160;
      c.beginPath(); c.ellipse(x, surfY + 16, r * 1.5, r * 0.36, 0, 0, 7); c.stroke();
    }
    c.globalAlpha = 1;
    if (leapK > 0.04 && Math.random() < 0.55) this.splash(x, surfY + 14, 3, 0.8);
    // shadow on the water under the fish, then the fish itself
    c.fillStyle = 'rgba(3,14,26,0.42)';
    c.beginPath(); c.ellipse(x, surfY + 30, size * 0.72, 15, 0, 0, 7); c.fill();
    this.drawFish(f.fish, x, y, size, tilt, true,
      this.hookGeom(game, this.boat ? this.boat.tip : [x - 300, y - 200]));
    if (leapK < 0.65) {
      // not fully airborne: the lower body is under the surface, so wash
      // translucent water over everything below the waterline
      const wg = c.createLinearGradient(0, surfY + 6, 0, surfY + 120);
      wg.addColorStop(0, 'rgba(24,70,104,0.18)');
      wg.addColorStop(1, 'rgba(10,40,68,0.62)');
      c.fillStyle = wg;
      c.fillRect(x - size * 1.05, surfY + 6, size * 2.1, 130);
    }
    if (f.surge > 0) {
      c.font = '900 25px Georgia, serif'; c.textAlign = 'center';
      c.lineWidth = 6; c.strokeStyle = 'rgba(60,10,4,0.9)';
      const label = f.direction < 0 ? '◀ SURGE!' : 'SURGE! ▶';
      c.strokeText(label, x + size * 0.18, y - size * 0.86);
      c.fillStyle = '#ff9a7a'; c.fillText(label, x + size * 0.18, y - size * 0.86);
    }
  }

  // one fish, painted: every species has its own detailed illustration
  drawFish(fish, x, y, size, tilt = 0, hooked = false, hookAt = null) {
    const c = this.ctx;
    const img = fish.sprite ? this.images['fish-' + fish.sprite] : this.fishImages[fish.id];
    const [w, h] = this.fishDrawSize(fish, size);
    c.save(); c.translate(x, y); c.rotate(tilt);
    if (img && img.complete && img.naturalWidth) {
      if (fish.rarity >= 2) {
        c.shadowColor = 'rgba(255,210,110,0.45)'; c.shadowBlur = 24;
      }
      c.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      paintProceduralFish(c, fish, size, this.t); // only while art loads
    }
    c.restore();
    if (hooked && hookAt) this.drawLineIntoMouth(hookAt);
  }

  // The last stretch of line, drawn over the lips: it arrives along the
  // pull, crosses the mouth opening and ends INSIDE the mouth interior
  // (the hook is in there, out of sight — no metal dangling on the lip).
  // A soft pinch shadow at the lips sells the contact point.
  drawLineIntoMouth({ mouth, inside, s, u }) {
    const c = this.ctx;
    const from = [mouth[0] + u[0] * 30 * s, mouth[1] + u[1] * 30 * s];
    const mid = [(from[0] + mouth[0]) / 2, (from[1] + mouth[1]) / 2];
    this.paintedLine(from[0], from[1], mid[0], mid[1] + 2,
      inside[0], inside[1], { tension: 0.7 });
    c.fillStyle = 'rgba(52,18,10,0.35)';
    c.beginPath();
    c.ellipse(mouth[0], mouth[1], 3.6 * s, 2.7 * s, 0, 0, 7); c.fill();
  }

  // The empty hook, dangling from the leader after an escape: bend
  // hanging below, shank rising along the pull, eye where the line is
  // tied. (During a fight the hook is inside the fish's mouth and is
  // not drawn at all.) Drawn in the pull frame (a = toward the rod,
  // b = bend side).
  drawHook({ mouth, eye, s, u, side }) {
    const c = this.ctx;
    const P = (a, b) => [mouth[0] + (u[0] * a + side[0] * b) * s,
                         mouth[1] + (u[1] * a + side[1] * b) * s];
    // pinch shadow where the point enters the lip
    c.fillStyle = 'rgba(52,18,10,0.38)';
    c.beginPath(); c.ellipse(mouth[0], mouth[1], 3.4 * s, 2.6 * s, 0, 0, 7); c.fill();
    const path = () => {
      c.beginPath();
      let [x, y] = P(-2.5, 0.5); c.moveTo(x, y); // point, inside the lip
      [x, y] = P(4.5, 13.5);
      const [cx1, cy1] = P(-1, 9.5);
      c.quadraticCurveTo(cx1, cy1, x, y); // out of the mouth, round the bend
      [x, y] = P(13.5, 7);
      const [cx2, cy2] = P(10, 13.5);
      c.quadraticCurveTo(cx2, cy2, x, y); // up the shank
      const [cx3, cy3] = P(16.5, 3);
      c.quadraticCurveTo(cx3, cy3, eye[0], eye[1]); // to the eye
    };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(8,20,32,0.50)'; c.lineWidth = 4.6 * s;
    c.save(); c.translate(0, 1.2); path(); c.stroke(); c.restore();
    c.strokeStyle = 'rgba(210,226,236,0.96)'; c.lineWidth = 2.7 * s;
    path(); c.stroke();
    c.strokeStyle = 'rgba(255,244,214,0.75)'; c.lineWidth = 1.1 * s;
    c.save(); c.translate(-0.6, -0.6); path(); c.stroke(); c.restore();
    // barb, angled back from the point inside the bend
    const [bx1, by1] = P(0.6, 4.6), [bx2, by2] = P(-2.4, 7.6);
    c.strokeStyle = 'rgba(210,226,236,0.9)'; c.lineWidth = 1.6 * s;
    c.beginPath(); c.moveTo(bx1, by1); c.lineTo(bx2, by2); c.stroke();
    // eye ring, line tied here
    c.strokeStyle = 'rgba(222,236,246,0.95)'; c.lineWidth = 2.0 * s;
    c.beginPath(); c.arc(eye[0], eye[1], 3.2 * s, 0, 7); c.stroke();
    c.restore();
  }

  drawParticles(dt) {
    const c = this.ctx;
    this.particles = this.particles.filter((p) => (p.t += dt) < p.life);
    for (const p of this.particles) {
      p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = 1 - p.t / p.life;
      c.fillStyle = `rgba(${p.color},${a * 0.9})`;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
    }
    this.ripples = this.ripples.filter((r) => (r.t += dt) < 1.1);
    for (const r of this.ripples) {
      c.strokeStyle = `rgba(190,232,248,${0.6 * (1 - r.t / 1.1)})`; c.lineWidth = 2.4;
      c.beginPath(); c.ellipse(r.x, r.y + 8, 12 + r.t * 90, (12 + r.t * 90) * 0.3, 0, 0, 7); c.stroke();
    }
  }

  drawWeather(game) {
    const c = this.ctx;
    if (game.weather === 'rain') {
      c.strokeStyle = 'rgba(180,220,250,0.26)'; c.lineWidth = 1.2;
      c.beginPath();
      for (let i = 0; i < 95; i++) {
        const x = ((i * 173 + this.t * 300) % (W + 120)) - 60;
        const y = ((i * 271 + this.t * 680) % H);
        c.moveTo(x, y); c.lineTo(x - 5, y + 17);
      }
      c.stroke();
      if (Math.random() < 0.5) {
        const x = Math.random() * W, y = WATER_Y + 30 + Math.random() * 170;
        this.ripples.push({ x, y, r: 4, t: 0.55 });
      }
    } else if (game.weather === 'mist') {
      for (let i = 0; i < 5; i++) {
        const y = 400 + i * 46 + Math.sin(this.t * 0.3 + i) * 9;
        const g = c.createLinearGradient(0, y - 26, 0, y + 26);
        g.addColorStop(0, 'rgba(210,228,240,0)');
        g.addColorStop(0.5, 'rgba(210,228,240,0.20)');
        g.addColorStop(1, 'rgba(210,228,240,0)');
        c.fillStyle = g; c.fillRect(0, y - 26, W, 52);
      }
    }
  }
}

// A detailed little fish: gradient body, translucent fins, scale arcs,
// pattern markings, gill plate, eye and mouth. Faces left.
export function paintProceduralFish(c, fish, size, t = 0) {
  const [back, belly, fin] = fish.palette;
  const L = size * fish.length, D = size * 0.52 * fish.depth;
  const wag = Math.sin(t * 9 + fish.id) * 0.06;
  c.save(); c.rotate(wag);
  // tail fin
  c.fillStyle = fin; c.globalAlpha = 0.88;
  c.beginPath();
  c.moveTo(L * 0.34, 0);
  c.quadraticCurveTo(L * 0.62, -D * 0.85, L * 0.58, -D * 0.18);
  c.quadraticCurveTo(L * 0.50, 0, L * 0.58, D * 0.18);
  c.quadraticCurveTo(L * 0.62, D * 0.85, L * 0.34, 0);
  c.fill();
  // dorsal + pectoral fins
  c.beginPath();
  c.moveTo(-L * 0.12, -D * 0.42);
  c.quadraticCurveTo(L * 0.08, -D * 1.05, L * 0.30, -D * 0.40);
  c.quadraticCurveTo(L * 0.05, -D * 0.30, -L * 0.12, -D * 0.42);
  c.fill();
  c.globalAlpha = 1;
  // body
  const g = c.createLinearGradient(0, -D / 2, 0, D / 2);
  g.addColorStop(0, back); g.addColorStop(0.55, belly); g.addColorStop(1, belly);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-L / 2, 0);
  c.quadraticCurveTo(-L * 0.28, -D * 0.58, L * 0.05, -D * 0.5);
  c.quadraticCurveTo(L * 0.34, -D * 0.38, L * 0.40, 0);
  c.quadraticCurveTo(L * 0.34, D * 0.38, L * 0.05, D * 0.5);
  c.quadraticCurveTo(-L * 0.28, D * 0.58, -L / 2, 0);
  c.fill();
  c.save(); c.clip();
  // scale arcs
  c.strokeStyle = 'rgba(10,24,34,0.20)'; c.lineWidth = Math.max(1, size / 90);
  const step = L / 9;
  for (let row = -3; row <= 3; row++) {
    for (let col = 0; col < 9; col++) {
      const sx = -L * 0.34 + col * step + (row % 2) * step * 0.5;
      const sy = row * D * 0.17;
      c.beginPath(); c.arc(sx, sy, step * 0.62, -0.4, Math.PI + 0.4); c.stroke();
    }
  }
  // pattern
  if (fish.pattern === 'stripe') {
    c.fillStyle = 'rgba(12,26,38,0.34)';
    for (let i = 0; i < 4; i++) {
      const sx = -L * 0.22 + i * L * 0.17;
      c.beginPath();
      c.moveTo(sx, -D * 0.55); c.lineTo(sx + L * 0.06, -D * 0.55);
      c.lineTo(sx - L * 0.02, D * 0.55); c.lineTo(sx - L * 0.08, D * 0.55);
      c.fill();
    }
  } else if (fish.pattern === 'spots') {
    c.fillStyle = 'rgba(12,26,38,0.36)';
    for (let i = 0; i < 14; i++) {
      const sx = -L * 0.36 + ((i * 37 + fish.id * 11) % 70) / 100 * L;
      const sy = -D * 0.36 + ((i * 53 + fish.id * 7) % 62) / 100 * D;
      c.beginPath(); c.arc(sx, sy, size * (0.022 + (i % 3) * 0.012), 0, 7); c.fill();
    }
  }
  // sheen along the back
  const sheen = c.createLinearGradient(0, -D / 2, 0, 0);
  sheen.addColorStop(0, 'rgba(255,240,200,0.5)'); sheen.addColorStop(1, 'rgba(255,240,200,0)');
  c.fillStyle = sheen; c.fillRect(-L / 2, -D / 2, L, D / 2);
  c.restore();
  // pectoral fin over the body
  c.fillStyle = fin; c.globalAlpha = 0.9;
  c.beginPath();
  c.moveTo(-L * 0.16, D * 0.08);
  c.quadraticCurveTo(L * 0.02, D * 0.62, L * 0.14, D * 0.52);
  c.quadraticCurveTo(L * 0.02, D * 0.22, -L * 0.16, D * 0.08);
  c.fill(); c.globalAlpha = 1;
  // gill plate, eye, mouth
  c.strokeStyle = 'rgba(10,24,34,0.4)'; c.lineWidth = Math.max(1.4, size / 70);
  c.beginPath(); c.arc(-L * 0.30, 0, D * 0.34, -1.1, 1.1); c.stroke();
  c.fillStyle = '#10202e';
  c.beginPath(); c.arc(-L * 0.38, -D * 0.14, Math.max(2.4, size * 0.038), 0, 7); c.fill();
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(-L * 0.395, -D * 0.19, Math.max(1, size * 0.014), 0, 7); c.fill();
  c.strokeStyle = 'rgba(10,24,34,0.55)';
  c.beginPath(); c.arc(-L * 0.47, D * 0.05, size * 0.05, -0.6, 1.2); c.stroke();
  c.restore();
}
