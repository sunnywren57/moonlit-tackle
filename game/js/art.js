// MOONLIT TACKLE painter: moonlit waters, lantern boat, dynamic fisherwoman,
// leaping fish, splashes, rain and fireflies — all on one canvas.
import { WATERS } from './data.js';

export const W = 1280, H = 720;
const WATER_Y = 512;

export class Painter {
  constructor(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.t = 0; this.particles = []; this.ripples = [];
    this.images = {};
    const names = ['backdrop', 'cast', 'reel', 'triumph',
      'fish-koi', 'fish-eel', 'fish-snapper', 'fish-lantern', 'fish-ray', 'fish-arowana'];
    for (const n of names) {
      const img = new Image();
      img.src = `assets/sprites/${n}.webp`;
      this.images[n] = img;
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
      c.drawImage(img, -pan * (dw - W), Math.min(0, WATER_Y + 90 - dh), dw, dh);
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
    for (const s of this.stars) {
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
    // fireflies over the reeds
    for (const f of this.fireflies) {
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

  drawBoatAndFisher(game) {
    const c = this.ctx;
    const bob = Math.sin(this.t * 1.15) * 4;
    const sway = Math.sin(this.t * 0.9) * 0.008;
    const bx = 104, by = 524 + bob;
    // contact shadow + reflection
    c.fillStyle = 'rgba(3,14,26,0.55)';
    c.beginPath(); c.ellipse(bx + 168, by + 74, 215, 26, 0, 0, 7); c.fill();
    c.save();
    c.translate(bx + 168, by + 58); c.rotate(sway); c.translate(-(bx + 168), -(by + 58));
    // hull: planked wooden lantern boat, bow to the right
    const hull = c.createLinearGradient(0, by, 0, by + 92);
    hull.addColorStop(0, '#a06a38'); hull.addColorStop(0.5, '#7a4a26'); hull.addColorStop(1, '#4a2c14');
    c.fillStyle = hull;
    c.beginPath();
    c.moveTo(bx - 8, by + 6);
    c.quadraticCurveTo(bx + 150, by + 34, bx + 322, by - 16); // gunwale to bow tip
    c.quadraticCurveTo(bx + 300, by + 52, bx + 210, by + 78);
    c.quadraticCurveTo(bx + 90, by + 92, bx + 18, by + 66);
    c.quadraticCurveTo(bx - 14, by + 40, bx - 8, by + 6);
    c.fill();
    c.strokeStyle = 'rgba(255,214,150,0.9)'; c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(bx - 8, by + 6);
    c.quadraticCurveTo(bx + 150, by + 34, bx + 322, by - 16);
    c.stroke();
    // warm lantern light spilling across the hull and water
    const spill = c.createRadialGradient(bx + 300, by - 60, 10, bx + 300, by - 60, 300);
    spill.addColorStop(0, 'rgba(255,190,100,0.30)');
    spill.addColorStop(1, 'rgba(255,190,100,0)');
    c.fillStyle = spill;
    c.beginPath(); c.ellipse(bx + 190, by + 46, 280, 95, 0, 0, 7); c.fill();
    // planks
    c.strokeStyle = 'rgba(20,10,4,0.45)'; c.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.moveTo(bx + 4, by + 8 + i * 17);
      c.quadraticCurveTo(bx + 155, by + 34 + i * 15, bx + 312 - i * 16, by - 8 + i * 19);
      c.stroke();
    }
    // deck, basket of the day's catch, coiled rope
    c.fillStyle = '#b98a52';
    c.beginPath(); c.ellipse(bx + 150, by + 22, 150, 19, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(70,42,16,0.65)'; c.lineWidth = 2;
    for (let i = -4; i <= 4; i++) {
      c.beginPath(); c.moveTo(bx + 150 + i * 32, by + 6);
      c.lineTo(bx + 150 + i * 32, by + 38); c.stroke();
    }
    c.fillStyle = '#a8763e';
    c.beginPath(); c.ellipse(bx + 62, by + 8, 34, 24, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(60,36,12,0.7)'; c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      c.beginPath(); c.ellipse(bx + 62, by + 8 + i * 7, 34 - Math.abs(i) * 4, 9, 0, 0, Math.PI); c.stroke();
    }
    if (game.basket.length) {
      c.fillStyle = '#ffd98a'; c.font = 'bold 17px Georgia, serif'; c.textAlign = 'center';
      c.fillText(`×${game.basket.length}`, bx + 62, by - 22);
    }
    // lantern post at the bow, warm glow that breathes
    const lx = bx + 306, ly = by - 158;
    c.strokeStyle = '#3a2412'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(bx + 282, by + 8); c.quadraticCurveTo(bx + 296, by - 70, lx, ly + 16); c.stroke();
    const flicker = 0.92 + Math.sin(this.t * 7.3) * 0.05 + Math.sin(this.t * 13.7) * 0.03;
    const glow = c.createRadialGradient(lx, ly, 0, lx, ly, 150 * flicker);
    glow.addColorStop(0, 'rgba(255,196,96,0.55)');
    glow.addColorStop(0.4, 'rgba(255,160,60,0.18)');
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(lx, ly, 150 * flicker, 0, 7); c.fill();
    c.fillStyle = '#ffdf9e';
    c.beginPath(); c.ellipse(lx, ly, 22, 30, 0, 0, 7); c.fill();
    c.strokeStyle = '#b8432a'; c.lineWidth = 2.6;
    for (let i = -1; i <= 1; i++) {
      c.beginPath(); c.ellipse(lx, ly, 22 - Math.abs(i) * 8, 30, 0, 0, 7); c.stroke();
    }
    c.fillStyle = '#7a2a18'; c.fillRect(lx - 13, ly - 38, 26, 9); c.fillRect(lx - 13, ly + 29, 26, 9);
    // a second small lantern at the stern
    const sx2 = bx + 6, sy2 = by - 52;
    c.strokeStyle = '#3a2412'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(bx + 16, by + 14); c.quadraticCurveTo(bx + 2, by - 24, sx2, sy2 + 12); c.stroke();
    const glow2 = c.createRadialGradient(sx2, sy2, 0, sx2, sy2, 84);
    glow2.addColorStop(0, 'rgba(255,196,96,0.5)'); glow2.addColorStop(1, 'rgba(255,196,96,0)');
    c.fillStyle = glow2;
    c.beginPath(); c.arc(sx2, sy2, 84, 0, 7); c.fill();
    c.fillStyle = '#ffdf9e';
    c.beginPath(); c.ellipse(sx2, sy2, 13, 18, 0, 0, 7); c.fill();
    c.strokeStyle = '#b8432a'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(sx2, sy2, 13, 18, 0, 0, 7); c.stroke();
    c.restore();

    // the fisherwoman: pose follows the phase, idle sway keeps her alive
    const pose = game.screen === 'catch' ? 'triumph'
      : (game.phase === 'fight' || game.phase === 'waiting' || game.phase === 'bite') ? 'reel'
      : 'cast';
    const img = this.images[pose];
    const feetX = bx + 144, feetY = by + 26;
    const height = pose === 'triumph' ? 330 : 342;
    const lean = game.phase === 'fight' && game.fight
      ? -0.05 - game.fight.tension * 0.10 + Math.sin(this.t * 9) * 0.006 * game.fight.tension
      : Math.sin(this.t * 1.3) * 0.012;
    if (img.complete && img.naturalWidth) {
      const w = height * img.naturalWidth / img.naturalHeight;
      c.save();
      c.translate(feetX, feetY); c.rotate(lean + sway);
      c.shadowColor = 'rgba(255,180,90,0.35)'; c.shadowBlur = 22;
      c.drawImage(img, -w / 2, -height, w, height);
      c.restore();
    }
    // rod tip in world space: per-pose local anchor measured from the sprite
    // geometry (cast and reel tips both upper-right, over the water; the reel
    // sprite faces the fish, torso leaning back, legs braced), rotated by the
    // same lean + sway as the sprite so the line always leaves the rod she holds
    const localTips = { cast: [114, -340], reel: [141, -304], triumph: [56, -308] };
    const [lx2, ly2] = localTips[pose];
    const ang = lean + sway, cos = Math.cos(ang), sin = Math.sin(ang);
    const tip = [feetX + lx2 * cos - ly2 * sin, feetY + lx2 * sin + ly2 * cos];
    return { tip, lantern: [lx, ly + bob], feet: [feetX, feetY] };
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

  drawLineAndBobber(game, boat) {
    const c = this.ctx;
    // triumph pose lifts the fish with both hands — no rod, no loose line
    if (game.screen === 'catch') return;
    if (game.phase === 'aim' || game.phase === 'charging') {
      // loose line from the rod tip, lure dangling and glinting
      const [tx, ty] = boat.tip;
      const swayX = Math.sin(this.t * 1.8) * 14;
      c.strokeStyle = 'rgba(235,245,255,0.75)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(tx, ty);
      c.quadraticCurveTo(tx + 34 + swayX, ty + 74, tx + 22 + swayX, ty + 128);
      c.stroke();
      const lureColors = { bug: '#a8d95a', shiny: '#e8f2f8', meat: '#e86a6a', glow: '#7ef2d9' };
      c.fillStyle = lureColors[game.lureDef().kind];
      c.shadowColor = c.fillStyle; c.shadowBlur = 12;
      c.beginPath(); c.ellipse(tx + 22 + swayX, ty + 134, 6, 10, 0.5, 0, 7); c.fill();
      c.shadowBlur = 0;
      if (game.phase === 'charging') this.drawChargeArc(game, boat);
      return;
    }
    const target = game.phase === 'fight' && game.fight
      ? this.hookPos(game) : this.bobberPos(game, boat);
    if (!target) return;
    const [tx, ty] = boat.tip;
    const tension = game.phase === 'fight' && game.fight ? game.fight.tension : 0.15;
    const sag = 90 * (1 - Math.min(1, tension)) + 6;
    c.strokeStyle = tension > 0.85 ? 'rgba(255,120,110,0.95)' : 'rgba(235,245,255,0.88)';
    c.lineWidth = tension > 0.85 ? 2.4 : 1.7;
    c.beginPath(); c.moveTo(tx, ty);
    c.quadraticCurveTo((tx + target[0]) / 2, Math.max(ty, target[1]) + sag - 60, target[0], target[1]);
    c.stroke();
    if (game.phase !== 'fight') {
      const [x, y] = target;
      if (game.phase !== 'flying') {
        c.strokeStyle = 'rgba(180,225,245,0.5)'; c.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const r = 14 + ((this.t * 26 + i * 17) % 48);
          c.globalAlpha = 0.55 - r / 130;
          c.beginPath(); c.ellipse(x, y + 6, r, r * 0.30, 0, 0, 7); c.stroke();
        }
        c.globalAlpha = 1;
      }
      // red-and-white bobber
      c.fillStyle = '#f4f0e6';
      c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
      c.fillStyle = '#d93a2a';
      c.beginPath(); c.arc(x, y, 9, Math.PI, 0); c.fill();
      c.fillStyle = '#2a2a2a'; c.fillRect(x - 1.4, y - 17, 2.8, 9);
      if (game.phase === 'bite') {
        const pop = 1 + Math.sin(this.t * 18) * 0.12;
        c.save(); c.translate(x + 26, y - 52); c.scale(pop, pop);
        c.font = '900 54px Georgia, serif'; c.textAlign = 'center';
        c.lineWidth = 8; c.strokeStyle = '#5c1408';
        c.strokeText('!', 0, 0); c.fillStyle = '#ffd257'; c.fillText('!', 0, 0);
        c.restore();
      }
    }
  }

  drawChargeArc(game, boat) {
    const c = this.ctx;
    const [tx, ty] = boat.tip;
    // dotted trajectory preview toward the zones
    const power = game.charge;
    const endX = (0.42 + power * 0.5) * W, endY = (0.60 + power * 0.24) * H;
    c.fillStyle = 'rgba(255,226,150,0.9)';
    for (let i = 1; i <= 14; i++) {
      const k = i / 14;
      const x = tx + (endX - tx) * k;
      const y = ty + (endY - ty) * k - Math.sin(k * Math.PI) * 190;
      c.globalAlpha = 0.25 + k * 0.65;
      c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,226,150,0.8)'; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(endX, endY, 30 + Math.sin(this.t * 6) * 5, 10, 0, 0, 7); c.stroke();
  }

  fightFishPos(game) {
    const f = game.fight;
    const x = 470 + (f.distance / 85) * 700 + Math.sin(this.t * 2.6) * 12 * f.direction;
    const leapK = f.leap > 0 ? Math.sin((0.85 - f.leap) / 0.85 * Math.PI) : 0;
    const y = WATER_Y + 66 + (f.distance / 85) * 60 - leapK * (118 + f.fish.rarity * 26)
      + Math.sin(this.t * 3.1) * 5;
    return [x, y, leapK];
  }

  // fight geometry shared by the fish, the hook and the line's far end
  fightGeom(game) {
    const f = game.fight;
    const [x, y, leapK] = this.fightFishPos(game);
    const size = Math.min(268, 92 + f.kg * 13 + f.fish.rarity * 27);
    const tilt = -0.5 + leapK * 0.9 + Math.sin(this.t * 11) * 0.14 * (0.4 + f.tension);
    return { x, y, leapK, size, tilt };
  }

  // where the hook sits in the fish's mouth, in world space
  hookPos(game) {
    const { x, y, size, tilt } = this.fightGeom(game);
    const [hx, hy] = game.fight.fish.sprite
      ? [0, -size * 0.52] : [-size * 0.42, -size * 0.10];
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    return [x + hx * cos - hy * sin, y + hx * sin + hy * cos];
  }

  drawFightFish(game) {
    if (game.phase !== 'fight' || !game.fight) return;
    const c = this.ctx, f = game.fight;
    const { x, y, leapK, size, tilt } = this.fightGeom(game);
    // wake + foam ring at the surface under the fish
    const surfY = WATER_Y + 66 + (f.distance / 85) * 60;
    c.strokeStyle = 'rgba(200,238,250,0.65)'; c.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      const r = 30 + ((this.t * 60 + i * 26) % 74);
      c.globalAlpha = 0.7 - r / 160;
      c.beginPath(); c.ellipse(x, surfY + 16, r * 1.5, r * 0.36, 0, 0, 7); c.stroke();
    }
    c.globalAlpha = 1;
    if (leapK > 0.04 && Math.random() < 0.55) this.splash(x, surfY + 14, 3, 0.8);
    this.drawFish(f.fish, x, y, size, tilt, true, this.hookPos(game));
    if (f.surge > 0) {
      c.font = '900 25px Georgia, serif'; c.textAlign = 'center';
      c.lineWidth = 6; c.strokeStyle = 'rgba(60,10,4,0.9)';
      const label = f.direction < 0 ? '◀ SURGE!' : 'SURGE! ▶';
      c.strokeText(label, x, y - size * 0.62);
      c.fillStyle = '#ff9a7a'; c.fillText(label, x, y - size * 0.62);
    }
  }

  // one fish, painted: sprite for the six legends, procedural for the rest
  drawFish(fish, x, y, size, tilt = 0, hooked = false, hookAt = null) {
    const c = this.ctx;
    c.save(); c.translate(x, y); c.rotate(tilt);
    if (fish.sprite && this.images['fish-' + fish.sprite].complete) {
      const img = this.images['fish-' + fish.sprite];
      const h = size * 1.28, w = h * img.naturalWidth / img.naturalHeight;
      c.shadowColor = 'rgba(255,210,110,0.45)'; c.shadowBlur = 26;
      c.drawImage(img, -w / 2, -h / 2, w, h);
      c.restore();
      if (hooked) this.drawHook(...(hookAt ?? [x, y - size * 0.52]));
      return;
    }
    paintProceduralFish(c, fish, size, this.t);
    c.restore();
    if (hooked) this.drawHook(...(hookAt ?? [x - size * 0.42, y - size * 0.1]));
  }
  drawHook(x, y) {
    const c = this.ctx;
    c.strokeStyle = '#e8eef2'; c.lineWidth = 3;
    c.beginPath(); c.arc(x, y, 9, Math.PI * 0.9, Math.PI * 2.25); c.stroke();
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
      c.strokeStyle = 'rgba(180,220,250,0.4)'; c.lineWidth = 1.6;
      c.beginPath();
      for (let i = 0; i < 130; i++) {
        const x = ((i * 173 + this.t * 340) % (W + 120)) - 60;
        const y = ((i * 271 + this.t * 760) % H);
        c.moveTo(x, y); c.lineTo(x - 7, y + 26);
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
