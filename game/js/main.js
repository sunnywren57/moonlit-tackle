// MOONLIT TACKLE main: loop, input (mouse + keyboard), screen routing,
// event sounds/splashes, and the screenshot staging (?shot=fight|catch|logshop|rain).
import { Game } from './engine.js';
import { Painter, W, H } from './art.js';
import { Ui } from './ui.js';
import { FISH, LURES, WATERS } from './data.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || ((Math.random() * 1e9) | 0);
let game = new Game(seed);
const painter = new Painter(document.getElementById('scene'));
const input = { reel: false, lean: 0, holding: false };
let phaseTimer = 0;
let shownScreen = '';

const actions = {
  start() { initAudio(); game.screen = 'play'; syncScreen(true); },
  closePanel() {
    if (game.screen === 'catch' || game.screen === 'log' || game.screen === 'shop'
      || game.screen === 'help' || game.screen === 'pause') {
      game.screen = 'play'; syncScreen(true);
    }
  },
  sell() {
    const total = game.sellBasket();
    if (total > 0) { sfx.coin(); ui.toast(`🏮 Sold the basket for ${total} coins`); }
    ui.showLogShop('shop'); ui.refreshHud();
  },
  buyLure(id) {
    const r = game.buyLure(id);
    if (r === 'denied') { sfx.denied(); ui.toast('Not enough coins — sell some fish first'); }
    else { sfx.buy(); ui.toast(`🪝 ${LURES[id].name} tied on`); }
    ui.showLogShop('shop'); ui.refreshHud();
  },
  buyGear(id) {
    const r = game.buyGear(id);
    if (r === 'denied') { sfx.denied(); ui.toast('Not enough coins yet'); }
    else sfx.buy();
    ui.showLogShop('shop'); ui.refreshHud();
  },
  travel(id) {
    const r = game.travelTo(id);
    if (r === 'denied') { sfx.denied(); ui.toast(`Row to ${WATERS[id].name} costs ${WATERS[id].unlock} coins`); return; }
    sfx.page(); game.screen = 'play'; syncScreen(true);
    ui.toast(`🛶 ${WATERS[id].name}`);
  },
  nextDay() { game.nextDay(); syncScreen(true); },
  endless() { game.continueEndless(); syncScreen(true); },
  restart() { game = new Game(seed); ui.game = game; game.screen = 'play'; syncScreen(true); },
};
const ui = new Ui(game, actions);

function syncScreen(force = false) {
  if (!force && shownScreen === game.screen) return;
  shownScreen = game.screen;
  if (game.screen === 'title') ui.showTitle();
  else if (game.screen === 'catch') ui.showCatch();
  else if (game.screen === 'log') ui.showLogShop('log');
  else if (game.screen === 'shop') ui.showLogShop('shop');
  else if (game.screen === 'dayend') ui.showDayEnd();
  else if (game.screen === 'festival') { ui.showFestival(); painter.sparkle(W / 2, 240, 60); }
  else if (game.screen === 'help') ui.showHelp();
  else if (game.screen === 'pause') ui.showPause();
  else ui.hide();
  ui.refreshHud();
}

function drainEvents() {
  for (const e of game.events.splice(0)) {
    if (sfx[e.type]) sfx[e.type](e.perfect ?? e.rarity);
    const bob = painter.bobberPos(game);
    if (e.type === 'plip' && bob) painter.splash(bob[0], bob[1], 16, 0.7);
    if (e.type === 'bite' && bob) painter.splash(bob[0], bob[1], 30, 1.1);
    if (e.type === 'nibble' && bob) painter.splash(bob[0], bob[1], 6, 0.45);
    if (e.type === 'leap' && game.fight) {
      const [x, y] = painter.fightFishPos(game);
      painter.splash(x, y + 120, 34, 1.25);
    }
    if (e.type === 'land') {
      painter.splash(470, 585, 40, 1.3);
      painter.sparkle(470, 470, 26);
    }
    if (e.type === 'snap') painter.sparkle(560, 330, 14);
    if (e.type === 'quest') { sfx.quest(); ui.toast(`⭐ ${e.text}`); }
  }
}

// ---------- input: one button does the fishing, keys do the rest ----------
function pressDown() {
  initAudio();
  if (game.screen === 'catch') { actions.closePanel(); return; }
  if (game.screen !== 'play') return;
  input.holding = true;
  if (game.phase === 'aim') game.startCharge();
  else if (game.phase === 'bite') game.hook();
  else if (game.phase === 'fight') input.reel = true;
}
function pressUp() {
  input.holding = false; input.reel = false;
  if (game.screen === 'play' && game.phase === 'charging') game.releaseCast();
}
const stage = document.getElementById('stage');
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || e.target.closest('.panel')) return;
  pressDown();
});
window.addEventListener('pointerup', pressUp);
const castBtn = document.getElementById('castbtn');
castBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); pressDown(); });
castBtn.addEventListener('pointerup', pressUp);

const keysDown = new Set();
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keysDown.add(e.key.toLowerCase());
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); pressDown(); }
  else if (k === 'l' && game.screen === 'play') { game.screen = 'log'; sfx.page(); syncScreen(); }
  else if (k === 'b' && game.screen === 'play') { game.screen = 'shop'; sfx.page(); syncScreen(); }
  else if (k === 'h' && game.screen === 'play') { game.screen = 'help'; syncScreen(); }
  else if (k === 'm') {
    const muted = toggleMute();
    document.getElementById('mutebtn').innerHTML = `${muted ? '🔇' : '🔊'} <span class="key">M</span>`;
  } else if (k === 'escape') {
    if (game.screen === 'play') { game.screen = 'pause'; syncScreen(); }
    else actions.closePanel();
  } else if (k === 'q' || k === 'e') {
    if (game.screen !== 'play') return;
    const dir = k === 'e' ? 1 : -1;
    let next = game.water;
    for (let i = 0; i < WATERS.length; i++) {
      next = (next + dir + WATERS.length) % WATERS.length;
      if (game.unlockedWaters.has(next)) break;
    }
    if (next !== game.water) actions.travel(next);
    else ui.toast('Unlock more waters in the shop (B)');
  } else if (/^[1-9]$/.test(k) && game.screen === 'play') {
    const owned = [...game.ownedLures].sort((a, b) => a - b);
    const pick = owned[Number(k) - 1];
    if (pick !== undefined) {
      game.lure = pick; sfx.page();
      ui.toast(`🪝 ${LURES[pick].name} (${LURES[pick].kind}) tied on`);
      ui.refreshHud();
    }
  }
});
window.addEventListener('keyup', (e) => {
  keysDown.delete(e.key.toLowerCase());
  if (e.key === ' ') pressUp();
});
document.getElementById('logbtn').onclick = () => { if (game.screen === 'play') { game.screen = 'log'; sfx.page(); syncScreen(); } };
document.getElementById('shopbtn').onclick = () => { if (game.screen === 'play') { game.screen = 'shop'; sfx.page(); syncScreen(); } };
document.getElementById('waterbtn').onclick = () => { if (game.screen === 'play') { game.screen = 'log'; syncScreen(); } };
document.getElementById('lurebtn').onclick = () => { if (game.screen === 'play') { game.screen = 'shop'; syncScreen(); } };
document.getElementById('helpbtn').onclick = () => { if (game.screen === 'play') { game.screen = 'help'; syncScreen(); } };
document.getElementById('mutebtn').onclick = () => {
  initAudio();
  const muted = toggleMute();
  document.getElementById('mutebtn').innerHTML = `${muted ? '🔇' : '🔊'} <span class="key">M</span>`;
};

// reel clickety-clack while the line comes in
let clickTimer = 0;

// ---------- screenshot staging: real states, frozen at the good moment ----------
function stageShot(name) {
  game.screen = 'play';
  game.day = 4; game.clock = 0.62; game.coins = 486;
  game.catchCount = 17; game.dayCatch = 6; game.dayKg = 11.4; game.dayValue = 612;
  game.lifetimeValue = 2380; game.water = 1;
  game.unlockedWaters = new Set([0, 1, 2, 3]);
  game.ownedLures = new Set([0, 1, 4, 5, 8, 12]); game.lure = 12;
  game.ownedGear = new Set(['rod1', 'rod2', 'line1', 'line2', 'lamp1', 'lamp2']);
  game.rod = 'rod2'; game.line = 'line2'; game.lamp = 'lamp2';
  for (let i = 0; i < 23; i++) game.log.set(FISH[i * 2].id, { count: 1 + (i % 4), bestKg: 0.4 + i * 0.13 });
  game.basket = [2, 9, 14, 21, 33, 41].map((i) => ({ fish: FISH[i], kg: 0.8 + i / 30, value: 38 + i * 3 }));
  game.quest = { text: 'Catch 2 Rare or better', kind: 'rare', goal: 2, reward: 120 };
  game.questProgress = 1; game.questDone = false;
  if (name === 'fight') {
    const koi = FISH.find((f) => f.sprite === 'koi');
    game.phase = 'fight';
    game.fight = { fish: koi, kg: 6.84, perfect: true, distance: 34, stamina: 62, maxStamina: 150,
      tension: 0.88, surge: 0.7, surgeTimer: 3, direction: 1, lean: -1,
      leap: 0.45, leapTimer: 4, time: 6, reelHeld: true };
    game.message = 'The Golden Veil Koi leaps! Ease off — tension in the red!';
  } else if (name === 'catch') {
    const koi = FISH.find((f) => f.sprite === 'koi');
    game.catchCount = 18;
    game.log.set(koi.id, { count: 1, bestKg: 6.84 });
    game.lastCatch = { fish: koi, kg: 6.84, value: 912, isNew: true, isRecord: false, perfect: true };
    game.screen = 'catch'; game.phase = 'aim';
  } else if (name === 'logshop') {
    for (let i = 23; i < 31; i++) game.log.set(FISH[i].id, { count: 2, bestKg: 1.1 });
    game.screen = 'log'; game.phase = 'aim';
  } else if (name === 'rain') {
    game.weather = 'rain'; game.water = 3; game.clock = 0.44;
    game.phase = 'bite'; game.biteWindow = 0.8;
    game.bobber = { x: 0.3, y: 0.52, tx: 0.86, ty: 0.80 };
    game.zone = 3; game.castPower = 0.88;
    game.message = 'BITE in the deep channel! Rain wakes the rare ones — strike!';
  }
  syncScreen(true);
  return name;
}
const shot = params.get('shot');
if (shot) stageShot(shot);
else syncScreen(true);

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.lean = (keysDown.has('a') || keysDown.has('arrowleft')) ? -1
    : (keysDown.has('d') || keysDown.has('arrowright')) ? 1 : 0;
  if (game.screen === 'play' && !shot) {
    game.updateCharge(dt);
    game.updateFlight(dt);
    game.updateWaiting(dt);
    if (game.phase === 'fight') {
      input.reel = input.holding;
      game.updateFight(dt, input);
      if (input.reel && game.phase === 'fight') {
        clickTimer -= dt;
        if (clickTimer <= 0) { sfx.reelClick(); clickTimer = 0.09; }
      }
    }
    if (game.phase === 'snapped' || game.phase === 'escaped') {
      phaseTimer += dt;
      if (phaseTimer > 1.7) { phaseTimer = 0; game.phase = 'aim'; game.resetCastKeepAim(); }
    } else phaseTimer = 0;
  }
  if (shot === 'fight' && Math.random() < 0.7) {
    const [x, y] = painter.fightFishPos(game);
    painter.splash(x, y + 150, 4, 1.1);
    painter.sparkle(x, y, 1);
  }
  drainEvents();
  syncScreen();
  painter.draw(game, dt);
  ui.refreshHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for the headless play-test harness
window.__moonlit = { get game() { return game; }, actions, stageShot };
