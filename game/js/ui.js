// MOONLIT TACKLE interface: HUD, catch card, log book + lantern shop,
// waters, day-end and festival panels. DOM over the painted canvas.
import { FISH, WATERS, LURES, GEAR, RARITIES, FESTIVAL_GOAL } from './data.js';
import { paintProceduralFish } from './art.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export class Ui {
  constructor(game, actions) {
    this.game = game; this.actions = actions;
    this.overlay = $('overlay');
    this.toastTimer = 0;
  }
  toast(text) {
    const el = $('toast');
    el.textContent = text; el.style.opacity = 1;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { el.style.opacity = 0; }, 2600);
  }
  refreshHud() {
    const g = this.game;
    $('catchcount').textContent = g.catchCount;
    $('coins').textContent = g.coins;
    $('daylabel').textContent = g.day <= 7 ? `Day ${g.day} of 7` : `Day ${g.day} · endless`;
    $('weatherlabel').textContent = '· ' + { clear: 'clear night', rain: '🌧 rain — rare fish rise', mist: 'mist on the water' }[g.weather]
      + ' · ' + WATERS[g.water].name;
    $('clockmoon').style.left = `${Math.min(1, g.clock) * 100}%`;
    $('festivallabel').textContent =
      `Lantern Festival trophy: ${g.lifetimeValue} / ${FESTIVAL_GOAL} coins of catch · log ${g.speciesFound()}/60`;
    const basketValue = g.basket.reduce((a, b) => a + b.value, 0);
    $('dayworth').textContent =
      `today: ${g.dayCatch} fish · ${g.dayKg.toFixed(1)} kg · ${basketValue} coins in the basket`;
    $('questtext').textContent = g.quest ? g.quest.text : '—';
    $('questprog').textContent = g.questDone ? '✓ complete — reward paid'
      : g.quest ? `${Math.min(g.questProgress, g.quest.goal).toFixed(g.quest.kind === 'kg' ? 1 : 0)} / ${g.quest.goal} · reward ${g.quest.reward} coins` : '';
    $('message').textContent = g.screen === 'play' ? g.message : '';
    $('chargewrap').classList.toggle('hidden', g.phase !== 'charging');
    if (g.phase === 'charging') $('chargefill').style.width = `${g.charge * 100}%`;
    const fighting = g.phase === 'fight' && g.fight;
    $('fightwrap').classList.toggle('hidden', !fighting);
    if (fighting) {
      const f = g.fight;
      $('tensionfill').style.width = `${Math.min(1, f.tension) * 100}%`;
      $('tensionword').textContent = f.tension > 0.92 ? '⚠ SNAPPING!' : f.tension > 0.78 ? 'danger'
        : f.tension > 0.5 ? 'singing' : f.tension > 0.25 ? 'steady' : 'slack';
      $('tensionword').style.color = f.tension > 0.78 ? '#ff9a7a' : '';
      const stam = f.stamina / f.maxStamina;
      $('staminafill').style.width = `${stam * 100}%`;
      $('staminaword').textContent = stam > 0.7 ? 'fresh' : stam > 0.4 ? 'tiring' : stam > 0.15 ? 'flagging' : 'spent!';
      $('distancefill').style.width = `${f.distance / 85 * 100}%`;
      $('distanceword').textContent = `${f.distance.toFixed(0)} m`;
    }
    const cast = $('castbtn');
    cast.textContent = g.phase === 'fight' ? '🎣 HOLD TO REEL'
      : g.phase === 'bite' ? '⚡ HOOK IT!'
      : g.phase === 'waiting' ? '… waiting …'
      : g.phase === 'charging' ? 'RELEASE!'
      : '🎣 HOLD TO CAST';
    cast.disabled = g.screen !== 'play' || g.phase === 'waiting' || g.phase === 'flying';
    $('lurebtn').innerHTML = `🪝 ${esc(g.lureDef().name)} <span class="key">1–9</span>`;
  }

  show(html) {
    this.overlay.innerHTML = html ? `<div class="overlay">${html}</div>` : '';
  }
  hide() { this.show(''); }

  showTitle() {
    this.show(`<div class="panel" style="width:820px">
      <h1>🌙 MOONLIT TACKLE</h1>
      <p class="sub"><b>60 fish · 6 waters · 18 lures · 7 days</b><br>
      Row the lantern boat through six moonlit waters. Fill the catch log,
      sell each night's haul at the lantern shop, and earn
      <b>${FESTIVAL_GOAL} coins of catch</b> before the Lantern Festival —
      if the Golden Veil Koi lets you.</p>
      <div class="howto">
        <div><b>Cast</b> — hold <kbd>Space</kbd>/mouse, release: power picks shallows → deep channel</div>
        <div><b>Hook</b> — wait for the <b>!</b>, strike fast for a PERFECT hook</div>
        <div><b>Fight</b> — hold to reel, ease off when tension hits red or the line snaps</div>
        <div><b>Lean</b> — <kbd>A</kbd>/<kbd>D</kbd> against the fish's surge; reel free while it leaps</div>
        <div><b>Lures</b> — <kbd>1</kbd>–<kbd>9</kbd> swap; match the taste: bug, shiny, meat, glow</div>
        <div><b>Waters</b> — <kbd>Q</kbd>/<kbd>E</kbd> row on; rain and deep night wake the rare ones</div>
      </div>
      <button class="bigbtn" id="startbtn">🏮 Push off into the moonlight</button>
      <p class="sub" style="font-size:14px">L log &amp; shop · B shop · M mute · Esc pause · H help</p>
    </div>`);
    $('startbtn').onclick = () => this.actions.start();
  }

  showCatch() {
    const g = this.game, c = g.lastCatch;
    if (!c) return;
    const r = RARITIES[c.fish.rarity];
    const stamps = [
      c.isNew ? '<span class="stamp">★ NEW SPECIES ★</span>' : '',
      c.isRecord ? '<span class="stamp blue">PERSONAL BEST</span>' : '',
      c.perfect ? '<span class="stamp green">PERFECT HOOK</span>' : '',
    ].join('');
    this.show(`<div class="panel" id="catchcard">
      <div class="rarity" style="color:${r.color}">— ${r.label.toUpperCase()} CATCH · #${g.catchCount} —</div>
      <canvas id="catchfish" width="440" height="230"></canvas>
      <div id="catchname">${esc(c.fish.name)}</div>
      <div class="catchstats"><span><b>${c.kg.toFixed(2)}</b> kg</span>
        <span><b>${c.value}</b> coins</span>
        <span>log <b>${g.speciesFound()}/60</b></span></div>
      <div>${stamps}</div>
      <p class="sub" style="margin-top:8px">Into the basket — today's haul is worth
        <b>${g.basket.reduce((a, b) => a + b.value, 0)} coins</b> so far.
        Sell it at the lantern shop (B) before dawn.</p>
      <button class="bigbtn" id="keepbtn">🎣 Keep fishing</button>
    </div>`);
    const cv = $('catchfish'), ctx = cv.getContext('2d');
    const glow = ctx.createRadialGradient(220, 115, 10, 220, 115, 210);
    glow.addColorStop(0, 'rgba(255,214,130,0.35)'); glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 440, 230);
    if (c.fish.sprite) {
      const img = new Image();
      img.onload = () => {
        const h = 216, w = h * img.naturalWidth / img.naturalHeight;
        ctx.drawImage(img, 220 - w / 2, 115 - h / 2, w, h);
      };
      img.src = `assets/sprites/fish-${c.fish.sprite}.webp`;
    } else {
      ctx.save(); ctx.translate(220, 115); ctx.rotate(-0.12);
      paintProceduralFish(ctx, c.fish, 300, 1.3);
      ctx.restore();
    }
    $('keepbtn').onclick = () => this.actions.closePanel();
  }

  showLogShop(tab = 'log') {
    const g = this.game;
    const basketValue = g.basket.reduce((a, b) => a + b.value, 0);
    const cells = FISH.map((f) => {
      const entry = g.log.get(f.id);
      const known = !!entry;
      return `<div class="logcell ${known ? '' : 'unknown'}" title="${known ? esc(f.name) : 'not yet caught'}">
        <canvas width="72" height="40" data-fish="${f.id}"></canvas>
        <div class="n">${known ? esc(f.name) : '???'}${known ? `<br>×${entry.count} · ${entry.bestKg.toFixed(1)}kg` : ''}</div></div>`;
    }).join('');
    const lureRows = LURES.map((l) => {
      const owned = g.ownedLures.has(l.id), equipped = g.lure === l.id;
      return `<div class="shopitem ${equipped ? 'equipped' : ''}">
        <span>${equipped ? '🪝 ' : ''}<b>${esc(l.name)}</b>
          <span class="note">${l.kind} lure${owned ? '' : ''}</span></span>
        <button data-lure="${l.id}" ${!owned && g.coins < l.price ? 'disabled' : ''}>
          ${equipped ? 'tied on' : owned ? 'tie on' : `🪙 ${l.price}`}</button></div>`;
    }).join('');
    const gearRows = GEAR.filter((x) => x.price > 0).map((x) => {
      const slot = x.id.startsWith('rod') ? 'rod' : x.id.startsWith('line') ? 'line' : 'lamp';
      const equipped = g[slot] === x.id;
      const owned = g.ownedGear && g.ownedGear.has(x.id);
      return `<div class="shopitem ${equipped ? 'equipped' : ''}">
        <span><b>${esc(x.name)}</b> <span class="note">${esc(x.note)}</span></span>
        <button data-gear="${x.id}" ${!owned && g.coins < x.price ? 'disabled' : ''}>
          ${equipped ? 'in hand' : owned ? 'equip' : `🪙 ${x.price}`}</button></div>`;
    }).join('');
    const waterBtns = WATERS.map((w, i) => {
      const unlocked = g.unlockedWaters.has(i);
      return `<button class="waterbtn ${g.water === i ? 'here' : ''}" data-water="${i}"
        ${!unlocked && g.coins < w.unlock ? 'disabled' : ''}>
        ${g.water === i ? '🛶 ' : ''}<b>${w.name}</b>${unlocked ? '' : ` · 🪙 ${w.unlock}`}
        <span class="note">${w.sub}</span></button>`;
    }).join('');
    this.show(`<div class="panel" id="logshop">
      <h2>📖 Catch Log &amp; Lantern Shop</h2>
      <p class="worth" style="text-align:center">Day ${g.day} so far:
        <b>${g.dayCatch} fish</b> · <b>${g.dayKg.toFixed(1)} kg</b> ·
        basket worth <b>${basketValue} coins</b> · purse <b>🪙 ${g.coins}</b> ·
        log <b>${g.speciesFound()}/60 species</b> ·
        festival <b>${g.lifetimeValue}/${FESTIVAL_GOAL}</b></p>
      <div class="waterrow">${waterBtns}</div>
      <div class="twocol">
        <div><h3>THE LOG — ${g.speciesFound()} of 60 species</h3>
          <div id="loggrid">${cells}</div></div>
        <div><h3>THE SHOP</h3>
          <div class="shopitem" style="border-color:#ffd257">
            <span><b>Sell today's basket</b> <span class="note">${g.basket.length} fish</span></span>
            <button id="sellbtn" ${g.basket.length ? '' : 'disabled'}>sell · 🪙 ${basketValue}</button></div>
          <div class="scrollbox">${lureRows}${gearRows}</div></div>
      </div>
      <button class="bigbtn" id="closebtn">🎣 Back to the water</button>
    </div>`);
    // paint the log's little fish portraits (silhouettes until caught)
    this.overlay.querySelectorAll('canvas[data-fish]').forEach((cv) => {
      const f = FISH[Number(cv.dataset.fish)];
      const ctx = cv.getContext('2d');
      if (f.sprite) {
        const img = new Image();
        img.onload = () => {
          const h = 40, w = h * img.naturalWidth / img.naturalHeight;
          ctx.drawImage(img, 36 - w / 2, 0, w, h);
        };
        img.src = `assets/sprites/fish-${f.sprite}.webp`;
      } else {
        ctx.save(); ctx.translate(36, 20);
        paintProceduralFish(ctx, f, 58, f.id);
        ctx.restore();
      }
    });
    $('closebtn').onclick = () => this.actions.closePanel();
    const sell = $('sellbtn');
    if (sell) sell.onclick = () => this.actions.sell();
    this.overlay.querySelectorAll('[data-lure]').forEach((b) =>
      b.onclick = () => this.actions.buyLure(Number(b.dataset.lure)));
    this.overlay.querySelectorAll('[data-gear]').forEach((b) =>
      b.onclick = () => this.actions.buyGear(b.dataset.gear));
    this.overlay.querySelectorAll('[data-water]').forEach((b) =>
      b.onclick = () => this.actions.travel(Number(b.dataset.water)));
    if (tab === 'shop') {
      const box = this.overlay.querySelector('.scrollbox');
      if (box) box.scrollTop = 0;
    }
  }

  showDayEnd() {
    const g = this.game, d = g.lastDay;
    this.show(`<div class="panel" style="width:620px;text-align:center">
      <h2>🌅 Dawn ends Day ${d.day}</h2>
      <p class="sub">The village wakes, the lanterns go out, and the market
        weighs your basket:</p>
      <div class="catchstats"><span><b>${d.caught}</b> fish</span>
        <span><b>${d.kg.toFixed(1)}</b> kg</span>
        <span><b>${d.sold}</b> coins sold</span></div>
      <p class="sub">Purse: <b>🪙 ${g.coins}</b> · Log: <b>${g.speciesFound()}/60</b> ·
        Festival: <b>${g.lifetimeValue}/${FESTIVAL_GOAL}</b> coins of catch<br>
        ${7 - g.day} night${7 - g.day === 1 ? '' : 's'} left before the Lantern Festival.</p>
      <button class="bigbtn" id="nextbtn">🌙 Sleep, then Day ${g.day + 1}</button>
    </div>`);
    $('nextbtn').onclick = () => this.actions.nextDay();
  }

  showFestival() {
    const g = this.game, v = g.festivalVerdict();
    this.show(`<div class="panel" style="width:700px;text-align:center">
      <h2>${v.won ? '🏆 THE LANTERN FESTIVAL TROPHY IS YOURS!' : '🏮 The Lantern Festival'}</h2>
      <p class="sub">${v.won
        ? 'Seven nights, one small boat, and a log book the whole village crowds around. Grandmother would be proud — the Golden Veil Koi bows to you.'
        : 'The lanterns rise over the canal. You did not reach the trophy this year — but the moon, the waters and the fish are all still there.'}</p>
      <div class="catchstats"><span><b>${v.caught}</b> fish landed</span>
        <span><b>${v.species}/60</b> species</span>
        <span><b>${v.bestKg.toFixed(1)}</b> kg best</span>
        <span><b>${v.value}</b> coins of catch</span></div>
      <button class="bigbtn" id="againbtn">🎣 Keep fishing — endless nights</button>
      <button class="bigbtn" id="restartbtn" style="background:linear-gradient(180deg,#38608a,#1d3550)">↺ New 7 days</button>
    </div>`);
    $('againbtn').onclick = () => this.actions.endless();
    $('restartbtn').onclick = () => this.actions.restart();
  }

  showHelp() {
    this.show(`<div class="panel" style="width:760px">
      <h2>How to fish the moonlit waters</h2>
      <div class="howto">
        <div><b>Cast</b> — hold <kbd>Space</kbd> or mouse, release. Power chooses the zone: shallows (small &amp; eager), reed edge, lantern glow, deep channel (big shadows).</div>
        <div><b>Hook</b> — nibbles tease; strike on the <b>!</b>. Early strike = PERFECT hook, fish starts tired.</div>
        <div><b>Fight</b> — hold to reel. Tension in the red snaps the line; slack lets it run and recover. Green-gold is the sweet spot: stamina drains fastest there.</div>
        <div><b>Surges &amp; leaps</b> — lean <kbd>A</kbd>/<kbd>D</kbd> against the surge arrow. While it leaps, reeling is free distance.</div>
        <div><b>Lures</b> — <kbd>1</kbd>–<kbd>9</kbd> or the shop. Bug, shiny, meat and glow tastes; the right lure bites faster and pulls rarer fish.</div>
        <div><b>Waters &amp; weather</b> — <kbd>Q</kbd>/<kbd>E</kbd> row between 6 waters (unlock with coins). Rain, deep night and a better lantern wake epics and legends.</div>
        <div><b>The day</b> — each cast moves the moon. Sell the basket before dawn; finish the nightly quest for bonus coins.</div>
        <div><b>The goal</b> — ${FESTIVAL_GOAL} coins of lifetime catch in 7 days wins the Lantern Festival trophy. Log all 60 species if you can.</div>
      </div>
      <button class="bigbtn" id="closebtn">🎣 Back to the water</button>
    </div>`);
    $('closebtn').onclick = () => this.actions.closePanel();
  }

  showPause() {
    this.show(`<div class="panel" style="width:460px;text-align:center">
      <h2>⏸ Paused</h2>
      <p class="sub">The bobber waits. The moon waits. Mostly.</p>
      <button class="bigbtn" id="resumebtn">▶ Keep fishing</button>
      <button class="bigbtn" id="restartbtn" style="background:linear-gradient(180deg,#38608a,#1d3550)">↺ Restart the 7 days</button>
    </div>`);
    $('resumebtn').onclick = () => this.actions.closePanel();
    $('restartbtn').onclick = () => this.actions.restart();
  }
}
