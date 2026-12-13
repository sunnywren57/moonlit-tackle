// MOONLIT TACKLE engine: cast, bite, fight, catch, economy, days, quests.
// Pure state + rules; art.js paints it, ui.js talks about it, main.js drives it.
import { FISH, WATERS, LURES, GEAR, QUESTS, ZONES, RARITIES, FESTIVAL_GOAL } from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export class Game {
  constructor(seed = (Math.random() * 1e9) | 0) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.screen = 'title'; // title | play | catch | log | shop | pause | help | dayend | festival
    this.phase = 'aim';    // aim | charging | flying | waiting | bite | fight | snapped | escaped
    this.day = 1;
    this.clock = 0.18;     // 0 dusk .. 1 dawn; each cast + fight moves it
    this.weather = 'clear'; // clear | rain | mist
    this.water = 1;        // start on the Lantern Canal
    this.unlockedWaters = new Set([0, 1]);
    this.lure = 0;
    this.ownedLures = new Set([0]);
    this.rod = 'rod1'; this.line = 'line1'; this.lamp = 'lamp1';
    this.coins = 40;
    this.catchCount = 0; this.dayCatch = 0; this.dayKg = 0; this.dayValue = 0;
    this.lifetimeValue = 0; this.bestKg = 0; this.perfects = 0;
    this.log = new Map();  // fishId -> {count, bestKg}
    this.basket = [];      // today's unsold fish {fish, kg, value}
    this.quest = null; this.questProgress = 0; this.questDone = false;
    this.newQuest();
    this.message = 'Hold to charge your cast. Release to throw.';
    this.lastCatch = null;
    this.resetCast();
    this.events = [];
  }

  // ---------- gear helpers ----------
  gearOf(id) { return GEAR.find((g) => g.id === id); }
  reelPower() { return this.gearOf(this.rod).reel; }
  lineForgiveness() { return this.gearOf(this.rod).line * this.gearOf(this.line).line; }
  lampBonus() { return this.lamp === 'lamp3' ? 0.07 : this.lamp === 'lamp2' ? 0.035 : 0; }
  lureDef() { return LURES[this.lure]; }
  speciesFound() { return this.log.size; }
  festivalProgress() { return Math.min(1, this.lifetimeValue / FESTIVAL_GOAL); }

  newQuest() {
    const q = QUESTS[Math.floor(this.rng() * QUESTS.length)];
    this.quest = q; this.questProgress = 0; this.questDone = false;
  }
  questTick(kind, amount) {
    if (!this.quest || this.questDone || this.quest.kind !== kind) return;
    this.questProgress += amount;
    if (this.questProgress >= this.quest.goal) {
      this.questDone = true;
      this.coins += this.quest.reward;
      this.events.push({ type: 'quest', text: `Quest complete! +${this.quest.reward} coins` });
    }
  }

  resetCast() {
    this.charge = 0; this.aimX = 0.72; this.aimY = 0.62;
    this.bobber = null; this.biteTimer = 0; this.nibbleAt = 0; this.biteWindow = 0;
    this.fight = null; this.castPower = 0; this.zone = 1; this.splashes = [];
  }

  // ---------- choosing what bites ----------
  pickFish() {
    const lure = this.lureDef();
    const rarePull = WATERS[this.water].rareBonus + ZONES[this.zone].rare
      + this.lampBonus() + (this.weather === 'rain' ? 0.06 : 0)
      + lure.power * 0.05 + (this.clock > 0.55 && this.clock < 0.85 ? 0.04 : 0); // deep night
    const pool = FISH.map((f) => {
      let w = [100, 26, 8.5, 0.9][f.rarity];
      if (f.water === this.water) w *= 3.2;                 // home water
      else if (Math.abs(f.water - this.water) === 1) w *= 0.55;
      else w *= 0.16;                                       // far from home: a rumour
      if (f.taste === lure.kind) w *= 1.9 + lure.power;     // right lure sings
      else w *= 0.62;
      if (f.rarity >= 1) w *= 1 + rarePull * (f.rarity * 2.4);
      if (this.zone === 3 && f.rarity === 0) w *= 0.45;     // deep water, big shadows
      if (this.zone === 0 && f.rarity >= 2) w *= 0.25;
      return { f, w };
    });
    let total = pool.reduce((a, p) => a + p.w, 0);
    let roll = this.rng() * total;
    for (const p of pool) { roll -= p.w; if (roll <= 0) return p.f; }
    return pool[0].f;
  }
  rollWeight(fish) {
    const luck = 0.55 + Math.pow(this.rng(), 1.6) * 1.5; // most modest, some monsters
    return Math.max(0.05, fish.baseKg * RARITIES[fish.rarity].weightMul * luck);
  }
  valueOf(fish, kg) {
    return Math.max(2, Math.round(kg * 14 * RARITIES[fish.rarity].priceMul
      * (fish.water === this.water ? 1 : 1.35))); // imports fetch more
  }

  // ---------- the cast ----------
  startCharge() { if (this.phase === 'aim') { this.phase = 'charging'; this.charge = 0; } }
  updateCharge(dt) {
    if (this.phase !== 'charging') return;
    this.charge = Math.min(1, this.charge + dt * 0.85);
  }
  releaseCast() {
    if (this.phase !== 'charging') return null;
    this.castPower = this.charge;
    // power picks the zone: short = shallows, full send = deep channel
    this.zone = this.castPower < 0.3 ? 0 : this.castPower < 0.55 ? 1 : this.castPower < 0.8 ? 2 : 3;
    this.phase = 'flying';
    this.flight = 0;
    // the bobber always lands in open water: never under the panels or buttons
    this.bobber = { x: 0.30, y: 0.52, tx: 0.40 + this.castPower * 0.44, ty: 0.585 + this.castPower * 0.20 };
    this.events.push({ type: 'cast' });
    return this.zone;
  }
  updateFlight(dt) {
    if (this.phase !== 'flying') return;
    this.flight += dt * 1.7;
    if (this.flight >= 1) {
      this.phase = 'waiting';
      const lure = this.lureDef();
      const tasteLuck = 1 - lure.power * 0.35;
      this.biteTimer = (2.2 + this.rng() * 5.5) * tasteLuck * (this.weather === 'rain' ? 0.75 : 1);
      this.nibbleAt = this.biteTimer * (0.35 + this.rng() * 0.3);
      this.message = `Bobber down in ${ZONES[this.zone].name} — ${ZONES[this.zone].hint}. Wait for the !`;
      this.events.push({ type: 'plip' });
    }
  }
  updateWaiting(dt) {
    if (this.phase === 'waiting') {
      this.biteTimer -= dt;
      if (this.nibbleAt > 0 && this.biteTimer <= this.nibbleAt) {
        this.nibbleAt = 0;
        this.events.push({ type: 'nibble' });
        this.message = 'A nibble… not yet. Watch the bobber.';
      }
      if (this.biteTimer <= 0) {
        this.phase = 'bite';
        this.biteWindow = 0.85;
        this.pendingFish = this.pickFish();
        this.events.push({ type: 'bite' });
        this.message = 'BITE! Click or press SPACE to hook it!';
      }
    } else if (this.phase === 'bite') {
      this.biteWindow -= dt;
      if (this.biteWindow <= 0) {
        this.phase = 'aim'; this.resetCastKeepAim();
        this.message = 'It spat the lure and vanished. Cast again.';
        this.events.push({ type: 'escape' });
        this.advanceClock(0.012);
      }
    }
  }
  resetCastKeepAim() { const { aimX, aimY } = this; this.resetCast(); this.aimX = aimX; this.aimY = aimY; }

  hook() {
    if (this.phase !== 'bite') return false;
    const perfect = this.biteWindow > 0.62;
    const fish = this.pendingFish;
    const kg = this.rollWeight(fish);
    this.fight = {
      fish, kg, perfect,
      distance: 26 + this.castPower * 30,   // metres of line out
      stamina: 42 + fish.temper * 62 + kg * 4,
      maxStamina: 42 + fish.temper * 62 + kg * 4,
      tension: 0.32, surge: 0, surgeTimer: 1.6 + this.rng() * 2.2,
      direction: this.rng() < 0.5 ? -1 : 1, lean: 0,
      leap: 0, leapTimer: 2.4 + this.rng() * 2.6, time: 0, reelHeld: false,
    };
    if (perfect) { this.fight.stamina *= 0.82; this.perfects++; }
    this.phase = 'fight';
    this.message = perfect ? 'PERFECT HOOK! It is already tired. Reel it in!'
      : `Hooked! Something ${fish.rarity >= 2 ? 'HUGE' : 'lively'} is on the line!`;
    this.events.push({ type: 'hook', perfect });
    return true;
  }

  // ---------- the fight: tension, stamina, surges, leaps ----------
  updateFight(dt, input) {
    const f = this.fight;
    if (this.phase !== 'fight' || !f) return;
    f.time += dt;
    f.reelHeld = !!input.reel;
    // the fish swims: direction flips, surges are telegraphed then violent
    f.surgeTimer -= dt;
    if (f.surgeTimer <= 0 && f.surge <= 0) {
      f.surge = 0.9 + this.rng() * 0.9;
      f.surgeTimer = 2.0 + this.rng() * 2.4;
      if (this.rng() < 0.45) f.direction *= -1;
      this.events.push({ type: 'surge' });
    }
    if (f.surge > 0) f.surge -= dt;
    const surging = f.surge > 0;
    // leaps: the fish shows itself; reeling mid-leap is free distance
    f.leapTimer -= dt;
    if (f.leapTimer <= 0 && f.leap <= 0) {
      f.leap = 0.85; f.leapTimer = 2.6 + this.rng() * 2.8;
      this.events.push({ type: 'leap' });
    }
    if (f.leap > 0) f.leap -= dt;
    const leaping = f.leap > 0;
    // leaning (A/D) against the fish's run calms the line
    f.lean = input.lean || 0;
    const countered = f.lean === -f.direction;
    const withFish = f.lean === f.direction && f.lean !== 0;
    // tension: reeling + surging + wrong lean push it up; easing off drops it
    let dT = -0.62;
    if (input.reel) dT += 0.70 + f.fish.temper * 0.26;
    if (surging) dT += 0.58 + f.fish.temper * 0.32;
    if (countered) dT -= 0.55;
    if (withFish) dT += 0.4;
    if (leaping && input.reel) dT -= 0.9; // slack in the air
    f.tension = Math.max(0, Math.min(1.25, f.tension + dT * dt / this.lineForgiveness()));
    // distance + stamina
    const tired = f.stamina / f.maxStamina;
    if (input.reel && f.tension < 1) {
      const pull = (4.2 + this.reelPower() * 3.8) * (leaping ? 1.7 : 1) * (1.3 - tired * 0.45);
      f.distance -= pull * dt;
      f.stamina -= (5.5 + this.reelPower() * 5) * dt * (f.tension > 0.5 && f.tension < 0.92 ? 1.55 : 1);
    } else if (!input.reel) {
      f.distance += (surging ? 3.6 : 1.1) * f.fish.temper * dt;
      f.stamina = Math.min(f.maxStamina, f.stamina + 1.2 * dt); // it recovers if you dawdle
    }
    if (surging && input.reel) f.distance += 1.4 * dt; // it takes line back
    f.distance = Math.max(0, Math.min(85, f.distance));
    if (f.tension >= 1.12) {
      this.phase = 'snapped';
      this.message = 'SNAPPED! The line sang, then broke. Ease off in the red!';
      this.events.push({ type: 'snap' });
      this.advanceClock(0.02);
      return;
    }
    if (f.distance >= 84) {
      this.phase = 'escaped';
      this.message = 'It ran to the deep and shook the hook. Gone.';
      this.events.push({ type: 'escape' });
      this.advanceClock(0.02);
      return;
    }
    if (f.distance <= 0.5 || f.stamina <= 0) this.landFish();
  }

  landFish() {
    const f = this.fight;
    const value = this.valueOf(f.fish, f.kg);
    const isNew = !this.log.has(f.fish.id);
    const prev = this.log.get(f.fish.id) || { count: 0, bestKg: 0 };
    const isRecord = f.kg > prev.bestKg && prev.count > 0;
    this.log.set(f.fish.id, { count: prev.count + 1, bestKg: Math.max(prev.bestKg, f.kg) });
    this.basket.push({ fish: f.fish, kg: f.kg, value });
    this.catchCount++; this.dayCatch++; this.dayKg += f.kg; this.dayValue += value;
    this.lifetimeValue += value; this.bestKg = Math.max(this.bestKg, f.kg);
    this.lastCatch = { fish: f.fish, kg: f.kg, value, isNew, isRecord, perfect: f.perfect };
    this.questTick('count', 1);
    if (f.fish.rarity >= 1) this.questTick('rare', 1);
    if (f.fish.rarity >= 2) this.questTick('epic', 1);
    this.questTick('kg', f.kg);
    if (isNew) this.questTick('new', 1);
    this.questTick('value', value);
    if (f.perfect) this.questTick('perfect', 1);
    this.phase = 'aim';
    this.screen = 'catch';
    this.events.push({ type: 'land', rarity: f.fish.rarity });
    this.advanceClock(0.045 + f.fish.rarity * 0.01);
    this.resetCastKeepAim();
  }

  // ---------- shop, waters, days ----------
  sellBasket() {
    const total = this.basket.reduce((a, b) => a + b.value, 0);
    this.coins += total; this.basket = [];
    return total;
  }
  buyLure(id) {
    if (['fight', 'bite', 'flying', 'waiting'].includes(this.phase)
      && this.lure !== id) return 'busy'; // no retying mid-fight
    const lure = LURES[id];
    if (this.ownedLures.has(id)) { this.lure = id; return 'equipped'; }
    if (this.coins < lure.price) return 'denied';
    this.coins -= lure.price; this.ownedLures.add(id); this.lure = id;
    return 'bought';
  }
  buyGear(id) {
    const g = this.gearOf(id);
    const slot = id.startsWith('rod') ? 'rod' : id.startsWith('line') ? 'line' : 'lamp';
    if (this[slot] === id) return 'equipped';
    const owned = this.ownedGear || (this.ownedGear = new Set(['rod1', 'line1', 'lamp1']));
    if (!owned.has(id)) {
      if (this.coins < g.price) return 'denied';
      this.coins -= g.price; owned.add(id);
    }
    this[slot] = id;
    return 'bought';
  }
  travelTo(waterId) {
    if (['fight', 'bite', 'flying', 'waiting'].includes(this.phase)) return 'busy';
    if (!this.unlockedWaters.has(waterId)) {
      const price = WATERS[waterId].unlock;
      if (this.coins < price) return 'denied';
      this.coins -= price; this.unlockedWaters.add(waterId);
    }
    this.water = waterId;
    this.phase = 'aim'; this.resetCastKeepAim();
    this.message = `${WATERS[waterId].name} — ${WATERS[waterId].sub}.`;
    this.advanceClock(0.03);
    return 'travelled';
  }
  advanceClock(amount) {
    this.clock += amount;
    if (this.clock < 1) return;
    // dawn waits politely behind the catch card instead of being lost
    if (this.screen === 'play') this.endDay();
    else this.pendingDawn = true;
  }
  endDay() {
    const sold = this.sellBasket();
    this.lastDay = { day: this.day, caught: this.dayCatch, kg: this.dayKg, value: this.dayValue, sold };
    this.screen = this.day >= 7 ? 'festival' : 'dayend';
    this.events.push({ type: 'dawn' });
  }
  nextDay() {
    this.day++; this.clock = 0.06;
    this.dayCatch = 0; this.dayKg = 0; this.dayValue = 0;
    this.weather = ['clear', 'clear', 'rain', 'mist'][Math.floor(this.rng() * 4)];
    this.newQuest();
    this.screen = 'play'; this.phase = 'aim'; this.resetCastKeepAim();
    this.message = `Day ${this.day} of 7 — ${this.weather === 'rain' ? 'rain! Rare fish rise.' : this.weather === 'mist' ? 'mist on the water.' : 'a clear moonlit night.'} Quest: ${this.quest.text}`;
  }
  festivalVerdict() {
    const won = this.lifetimeValue >= FESTIVAL_GOAL;
    return { won, value: this.lifetimeValue, goal: FESTIVAL_GOAL,
      species: this.speciesFound(), caught: this.catchCount, bestKg: this.bestKg };
  }
  continueEndless() {
    this.day = 7; this.nextDay(); // rolls to day 8, endless nights
  }
}
