// Diamond Dice — Tabletop Controller (3-dice roll animation, Strat cards, SVG diamond, Dugout tactics, OOTP import)

import {
  BALLPARKS,
  aiPrePitchManage,
  attemptSteal,
  battingSide,
  createGameState,
  doIntentionalWalk,
  doSacBunt,
  fmtEntry,
  getBatter,
  getBatterCols,
  getDefense,
  getFielder,
  getOffense,
  getPitcher,
  getPitcherCols,
  isHitCode,
  pitcherFatigued,
  rollPlateAppearance,
  subPinchHitter,
  subPitcher,
  teamRuns,
} from "./engine.js";
import { sound } from "./sound.js";
import { CLASSIC_TEAMS, buildBatterColumns, buildPitcherColumns } from "./teams.js";

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function shortLastName(name, maxLen = 10) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  while (parts.length > 1 && /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(parts[parts.length - 1])) {
    parts.pop();
  }
  const last = parts[parts.length - 1] || "";
  return last.slice(0, maxLen);
}

const ui = {
  game: createGameState(CLASSIC_TEAMS.yankees1927, CLASSIC_TEAMS.reds1975, "yankee1927", "vs_ai"),
  rolling: false,
  tactics: { hitAndRun: false, infieldIn: false, pitchOut: false },
  ootpRosters: [],
  hasLocalApi: false,
  customTeams: {}, // key -> converted OOTP teamDef
};

function hydrateImportedTeam(raw) {
  return {
    ...raw,
    lineup: raw.lineup.map((p) => ({ ...p, card: buildBatterColumns({ vL: p.vL, vR: p.vR }) })),
    bench: (raw.bench || []).map((p) => ({ ...p, card: buildBatterColumns({ vL: p.vL, vR: p.vR }) })),
    pitchers: raw.pitchers.map((p) => ({ ...p, card: buildPitcherColumns({ vL: p.vL, vR: p.vR }) })),
  };
}

function allTeamsMap() {
  return { ...CLASSIC_TEAMS, ...ui.customTeams };
}

function openModal(html) {
  document.getElementById("modal-bg").classList.remove("hidden");
  const box = document.getElementById("modal-box");
  box.innerHTML = html;
  box.classList.remove("hidden");
}
function closeModal() {
  document.getElementById("modal-bg").classList.add("hidden");
  document.getElementById("modal-box").classList.add("hidden");
}

function renderScoreboard(g) {
  const maxInn = Math.max(9, g.inning);
  const headers = Array.from({ length: maxInn }, (_, i) => `<th>${i + 1}</th>`).join("");
  const mkRow = (team, side) => {
    const cells = Array.from({ length: maxInn }, (_, i) => {
      const val = i < team.inningRuns.length ? team.inningRuns[i] : "";
      const isCur = !g.gameOver && g.inning === i + 1 && ((side === "away" && g.half === "top") || (side === "home" && g.half === "bot"));
      return `<td class="${isCur ? "cur-inn" : ""}">${val}</td>`;
    }).join("");
    const activeMark = !g.gameOver && ((side === "away" && g.half === "top") || (side === "home" && g.half === "bot")) ? "* " : "";
    return `
      <tr>
        <td class="team-col">${activeMark}<span class="name-full">${esc(team.name)}</span><span class="name-short">${esc(team.short)}</span></td>
        ${cells}
        <td class="tot-r">${teamRuns(team)}</td>
        <td>${team.hits}</td>
        <td>${team.errors}</td>
      </tr>`;
  };

  const innTxt = g.gameOver
    ? `FINAL — ${g.winner === "home" ? g.home.short : g.away.short} WINS`
    : `${g.half === "top" ? "TOP" : "BOT"} ${g.inning}`;
  const outsDots = [0, 1, 2].map((i) => `<span class="out-dot ${g.outs > i ? "lit" : ""}"></span>`).join("");

  return `
    <section class="scoreboard">
      <div style="overflow-x:auto">
        <table class="linescore">
          <thead><tr><th class="team-col"><span class="name-full">${esc(g.park.name)} (${esc(g.park.era)})</span></th>${headers}<th>R</th><th>H</th><th>E</th></tr></thead>
          <tbody>
            ${mkRow(g.away, "away")}
            ${mkRow(g.home, "home")}
          </tbody>
        </table>
      </div>
      <div class="status-box">
        <div class="inning-pill">${esc(innTxt)}</div>
        <div class="outs-row">OUTS ${outsDots}</div>
        <div class="manager-note">
          ${g.mode === "vs_ai" ? `Managing ${esc(g.home.short)} (Home)` : "2-Player Hotseat"}
        </div>
      </div>
    </section>`;
}

function cellClass(entry) {
  if (!entry) return "";
  if (entry.code === "HR") return "cell-hr";
  if (entry.code === "X") return "cell-x";
  if (entry.code === "PK_HR" || entry.code === "PK_1B") return "cell-pk";
  if (isHitCode(entry.code) || entry.code === "BB") return "cell-hit";
  return "";
}

function renderBatterCard(g) {
  const bat = getBatter(g);
  const pit = getPitcher(g);
  const off = getOffense(g);
  const cols = getBatterCols(bat, pit);
  const splitLbl = pit.throws === "L" ? "vs LHP" : "vs RHP";
  const lr = g.lastRoll;
  const active = lr && lr.cardOwner === "batter" && lr.batterName === bat.name;

  const rows = Array.from({ length: 11 }, (_, idx) => {
    const sum = idx + 2;
    const tds = [0, 1, 2].map((cIdx) => {
      const ent = cols[cIdx][idx];
      const rolled = active && lr.col === cIdx + 1 && lr.row === sum;
      return `<td class="${cellClass(ent)} ${rolled ? "cell-rolled" : ""}" title="${esc(fmtEntry(ent))}">${esc(fmtEntry(ent))}</td>`;
    }).join("");
    return `<tr><td class="roll-num">${sum}</td>${tds}</tr>`;
  }).join("");

  const spotNum = (off.batterIdx % off.lineup.length) + 1;
  const nextBat = off.lineup[(off.batterIdx + 1) % off.lineup.length];

  return `
    <div class="strat-card ${active ? "card-active" : ""}" style="--team-accent:${esc(off.color || "#173a28")}">
      <div class="card-header">
        <div>
          <div class="card-name">${esc(bat.name)}</div>
          <div class="card-meta">#${spotNum} ${esc(bat.pos)} | Bats ${esc(bat.bats)} | Spd ${bat.speed} | Bunt ${bat.bunt} | Rng ${bat.range}/E${bat.error}</div>
        </div>
        <span class="card-tag">${esc(off.short)} ${splitLbl}</span>
      </div>
      <table class="strat-table">
        <thead><tr><th>2d6</th><th>1</th><th>2</th><th>3</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="card-foot">
        <span class="mono">Today: ${bat.stats.h}-${bat.stats.ab}${bat.stats.hr ? `, ${bat.stats.hr} HR` : ""}${bat.stats.bb ? `, ${bat.stats.bb} BB` : ""}</span>
        <span>On Deck: <strong>${esc(nextBat.name)}</strong> (${esc(nextBat.bats)})</span>
      </div>
    </div>`;
}

function renderPitcherCard(g) {
  const bat = getBatter(g);
  const pit = getPitcher(g);
  const def = getDefense(g);
  const cols = getPitcherCols(pit, bat);
  const bSide = battingSide(bat, pit);
  const splitLbl = bSide === "L" ? "vs LHB" : "vs RHB";
  const lr = g.lastRoll;
  const active = lr && lr.cardOwner === "pitcher" && lr.pitcherName === pit.name;
  const tired = pitcherFatigued(pit);

  const rows = Array.from({ length: 11 }, (_, idx) => {
    const sum = idx + 2;
    const tds = [0, 1, 2].map((cIdx) => {
      const ent = cols[cIdx][idx];
      const rolled = active && lr.col === cIdx + 4 && lr.row === sum;
      const dot = ent.fatigueHit ? "*" : "";
      return `<td class="${cellClass(ent)} ${rolled ? "cell-rolled" : ""}" title="${esc(fmtEntry(ent))}">${esc(fmtEntry(ent))}${dot}</td>`;
    }).join("");
    return `<tr><td class="roll-num">${sum}</td>${tds}</tr>`;
  }).join("");

  const ip = `${Math.floor(pit.pStats.outs / 3)}.${pit.pStats.outs % 3}`;
  return `
    <div class="strat-card ${active ? "card-active" : ""}" style="--team-accent:${esc(def.color || "#173a28")}">
      <div class="card-header">
        <div>
          <div class="card-name">${esc(pit.name)}</div>
          <div class="card-meta">${esc(pit.role)} | Throws ${esc(pit.throws)} | BF ${pit.pStats.bf}/${pit.staminaBF} (* = fatigue hit)</div>
        </div>
        <span class="card-tag ${tired ? "tired" : ""}">${tired ? "TIRED" : `${esc(def.short)} ${splitLbl}`}</span>
      </div>
      <table class="strat-table">
        <thead><tr><th>2d6</th><th>4</th><th>5</th><th>6</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="card-foot">
        <span class="mono">Today: ${ip} IP, ${pit.pStats.h} H, ${pit.pStats.r} R, ${pit.pStats.so} K, ${pit.pStats.bb} BB</span>
        <span class="${tired ? "tired-callout" : ""}">${tired ? "Tired — Go to Pen" : "Fresh"}</span>
      </div>
    </div>`;
}

function renderDieSVG(val, variant) {
  const isRed = variant === "red";
  const bg = isRed ? "#a62621" : "#faf5e8";
  const border = isRed ? "#611310" : "#5a5143";
  const pip = isRed ? "#faf5e8" : "#1d1a16";
  const coords = {
    1: [[24, 24]],
    2: [[14, 14], [34, 34]],
    3: [[14, 14], [24, 24], [34, 34]],
    4: [[14, 14], [34, 14], [14, 34], [34, 34]],
    5: [[14, 14], [34, 14], [24, 24], [14, 34], [34, 34]],
    6: [[14, 13], [34, 13], [14, 24], [34, 24], [14, 35], [34, 35]],
  };
  const pips = coords[Number(val)];
  const inner = pips
    ? pips.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="3.9" fill="${pip}" />`).join("")
    : `<line x1="16" y1="24" x2="32" y2="24" stroke="${pip}" stroke-width="2.5" stroke-linecap="round" opacity="0.55" />`;
  return `
    <svg class="die-svg" viewBox="0 0 48 48" aria-label="Die ${val || "ready"}">
      <rect x="2" y="2" width="44" height="44" rx="7" fill="${bg}" stroke="${border}" stroke-width="2.2" />
      <rect x="5" y="5" width="38" height="38" rx="4.5" fill="none" stroke="${isRed ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.07)"}" stroke-width="1" />
      ${inner}
    </svg>`;
}

function renderDiamondSVG(g) {
  const def = getDefense(g);
  const b = g.bases;
  const fld = (pos) => {
    const p = getFielder(def, pos);
    const short = p ? shortLastName(p.name, 9) : pos;
    return `${short} (${p?.range || 3})`;
  };

  const runnerPeg = (cx, cy, runner) => {
    if (!runner) return "";
    const short = shortLastName(runner.name, 9);
    return `
      <circle cx="${cx}" cy="${cy}" r="9.5" fill="#a62621" stroke="#faf6ec" stroke-width="2" />
      <rect x="${cx - 47}" y="${cy - 28}" width="94" height="16" rx="2" fill="#faf6ec" stroke="#1d1a16" stroke-width="1.3" />
      <text x="${cx}" y="${cy - 16.5}" text-anchor="middle" fill="#1d1a16" font-size="9" font-weight="800">${esc(short)} (${runner.speed})</text>`;
  };

  const fLabel = (x, y, pos) => `
    <text x="${x}" y="${y}" text-anchor="middle" fill="#f4efe3" font-size="9.5" font-weight="800" letter-spacing="0.04em">${pos}</text>
    <text x="${x}" y="${y + 10.5}" text-anchor="middle" fill="#bcd2c3" font-size="8.5">${esc(fld(pos))}</text>`;

  return `
    <svg class="board-svg" viewBox="0 0 390 292" aria-label="Tabletop baseball diamond">
      <path d="M 195 256 L 24 98 A 232 232 0 0 1 366 98 Z" fill="var(--felt-light)" stroke="#d9d0bd" stroke-width="1.5" />
      <polygon points="195,240 282,166 195,92 108,166" fill="var(--dirt)" />
      <polygon points="195,223 259,166 195,112 131,166" fill="var(--felt-light)" />
      <circle cx="195" cy="168" r="9.5" fill="var(--dirt)" stroke="#f4efe3" stroke-width="1" />
      <rect x="191.5" y="167" width="7" height="2" fill="#faf6ec" />
      <line x1="195" y1="240" x2="28" y2="100" stroke="#f4efe3" stroke-width="1.4" opacity="0.85" />
      <line x1="195" y1="240" x2="362" y2="100" stroke="#f4efe3" stroke-width="1.4" opacity="0.85" />
      <!-- Bases -->
      <rect x="275.5" y="159.5" width="13" height="13" transform="rotate(45 282 166)" fill="#faf6ec" stroke="#1d1a16" stroke-width="1.2" />
      <rect x="188.5" y="85.5" width="13" height="13" transform="rotate(45 195 92)" fill="#faf6ec" stroke="#1d1a16" stroke-width="1.2" />
      <rect x="101.5" y="159.5" width="13" height="13" transform="rotate(45 108 166)" fill="#faf6ec" stroke="#1d1a16" stroke-width="1.2" />
      <polygon points="195,246 201,240 201,235 189,235 189,240" fill="#faf6ec" stroke="#1d1a16" stroke-width="1.2" />

      <!-- Fielder range labels -->
      ${fLabel(195, 34, "CF")}
      ${fLabel(82, 66, "LF")}
      ${fLabel(308, 66, "RF")}
      ${fLabel(142, 125, "SS")}
      ${fLabel(248, 125, "2B")}
      ${fLabel(82, 196, "3B")}
      ${fLabel(308, 196, "1B")}
      ${fLabel(195, 270, "C")}

      <!-- Runner markers -->
      ${runnerPeg(282, 166, b[0])}
      ${runnerPeg(195, 92, b[1])}
      ${runnerPeg(108, 166, b[2])}
    </svg>`;
}

function renderCenterStage(g) {
  const lr = g.lastRoll;
  const userOffense = g.mode === "hotseat" || g.half === "bot";
  const userDefense = g.mode === "hotseat" || g.half === "top";
  const canSteal = userOffense && !g.gameOver && ((g.bases[0] && !g.bases[1]) || (g.bases[1] && !g.bases[2]));
  const canBunt = userOffense && !g.gameOver && g.outs < 2 && (g.bases[0] || g.bases[1]);
  const canHnR = userOffense && !g.gameOver && g.outs < 2 && Boolean(g.bases[0]);

  const d1 = lr?.d1 ?? null;
  const d2 = lr?.d2 ?? null;
  const d3 = lr?.d3 ?? null;
  const d20Val = lr?.xRoll ?? lr?.splitRoll ?? "–";
  const rollCls = ui.rolling ? "rolling" : "";

  const resCls = !lr ? "" : lr.outcome === "HR" ? "res-hr" : isHitCode(lr.outcome) || lr.outcome === "SB" ? "res-hit" : "res-out";
  const resMain = lr ? lr.summary : `Ready — ${getBatter(g).name} steps in against ${getPitcher(g).name}.`;
  const resSub = lr?.subDetail || (lr?.d1 ? `Rolled ${lr.d1} (${lr.cardOwner === "batter" ? "Batter" : "Pitcher"} Col ${lr.col}) + ${lr.d2}+${lr.d3}=${lr.sum} -> ${lr.rawLabel}` : "Press Space or click Roll Dice.");

  const logHtml = g.log.slice(0, 26).map((item) => `
    <div class="pbp-row ${item.type || ""}">
      <span class="mono pbp-inn">[${esc(item.inning)}]</span>${esc(item.text)}
    </div>`).join("");

  return `
    <section class="center-board">
      <div class="diamond-stage">${renderDiamondSVG(g)}</div>

      <div class="dice-tray">
        <div class="die-slot">
          <div class="die-face ${rollCls}">${renderDieSVG(d1, "white")}</div>
          <div class="die-label">Card 1-6</div>
        </div>
        <div class="die-slot">
          <div class="die-face ${rollCls}">${renderDieSVG(d2, "red")}</div>
          <div class="die-label">Die A</div>
        </div>
        <div class="die-slot">
          <div class="die-face ${rollCls}">${renderDieSVG(d3, "red")}</div>
          <div class="die-label">Die B</div>
        </div>
        <div class="die-slot d20-slot">
          <div class="die-face ${rollCls}">
            <div class="die-d20-wrap"><div class="die-d20-inner">${d20Val}</div></div>
          </div>
          <div class="die-label">d20 Split / X</div>
        </div>
      </div>

      <div class="result-banner ${resCls}">
        <div class="result-main">${esc(resMain)}</div>
        <div class="result-sub">${esc(resSub)}</div>
      </div>

      <div class="dugout-bar">
        <button class="btn btn-roll" id="btn-roll" type="button" ${g.gameOver || ui.rolling ? "disabled" : ""}>
          ${g.gameOver ? "Ballgame Over" : userOffense ? "Roll Swing (Space)" : "Roll Pitch (Space)"}
        </button>

        ${userOffense ? `
          <button class="btn btn-dugout" id="btn-steal" type="button" ${!canSteal || ui.rolling ? "disabled" : ""}>Steal</button>
          <button class="btn btn-dugout ${ui.tactics.hitAndRun ? "btn-active" : ""}" id="btn-hnr" type="button" ${!canHnR || ui.rolling ? "disabled" : ""}>Hit &amp; Run</button>
          <button class="btn btn-dugout" id="btn-bunt" type="button" ${!canBunt || ui.rolling ? "disabled" : ""}>Sac Bunt</button>
          <button class="btn btn-primary-green" id="btn-pinch-hit" type="button" ${g.gameOver || ui.rolling ? "disabled" : ""}>Pinch-Hit</button>
        ` : ""}

        ${userDefense ? `
          <button class="btn btn-dugout ${ui.tactics.infieldIn ? "btn-active" : ""}" id="btn-inf-in" type="button" ${g.gameOver || ui.rolling ? "disabled" : ""}>Infield In</button>
          <button class="btn btn-dugout" id="btn-ibb" type="button" ${g.gameOver || ui.rolling ? "disabled" : ""}>Int. Walk</button>
          <button class="btn btn-primary-green" id="btn-bullpen" type="button" ${g.gameOver || ui.rolling ? "disabled" : ""}>Bullpen</button>
        ` : ""}
      </div>

      <div class="pbp-head">
        <span>Official Scorebook</span>
        <span>${esc(g.away.short)} ${teamRuns(g.away)} — ${esc(g.home.short)} ${teamRuns(g.home)}</span>
      </div>
      <div class="pbp-log">${logHtml}</div>
    </section>`;
}

function render() {
  const g = ui.game;
  document.getElementById("game-root").innerHTML = `
    ${renderScoreboard(g)}
    <div class="arena-grid">
      ${renderBatterCard(g)}
      ${renderCenterStage(g)}
      ${renderPitcherCard(g)}
    </div>`;
}

function animateRoll(fn) {
  if (ui.rolling || ui.game.gameOver) return;
  ui.rolling = true;
  sound.playDiceRoll();
  render();
  setTimeout(() => {
    ui.rolling = false;
    const res = fn();
    if (res) {
      if (res.outcome === "HR") sound.playHomerOrgan();
      else if (isHitCode(res.outcome)) sound.playBatCrack(res.outcome === "2B" || res.outcome === "2B*" || res.outcome === "3B");
      else if (res.outcome === "K" || res.outcome === "CS") sound.playMittPop();
    }
    ui.tactics.hitAndRun = false;
    render();
  }, 260);
}

function handleMainRoll() {
  animateRoll(() => {
    const aiOpts = aiPrePitchManage(ui.game);
    if (aiOpts.doSteal) return attemptSteal(ui.game, false);
    const merged = {
      hitAndRun: ui.tactics.hitAndRun,
      infieldIn: ui.tactics.infieldIn || Boolean(aiOpts.infieldIn),
    };
    return rollPlateAppearance(ui.game, merged);
  });
}

function openPinchHitModal() {
  const off = getOffense(ui.game);
  const pit = getPitcher(ui.game);
  const avail = off.bench.map((b, i) => ({ b, i })).filter(({ b }) => !off.usedBenchIds.includes(b.id));
  const rows = avail.length
    ? avail.map(({ b, i }) => `
        <tr>
          <td><strong>${esc(b.name)}</strong></td>
          <td>${esc(b.pos)}</td>
          <td>${esc(b.bats)}</td>
          <td class="r">${b.speed}</td>
          <td class="r">Rng ${b.range}</td>
          <td class="r"><button class="btn btn-primary-green" data-do-ph="${i}" type="button">Send to Plate</button></td>
        </tr>`).join("")
    : `<tr><td colspan="6">No unused bench hitters remaining.</td></tr>`;

  openModal(`
    <div class="modal-head">
      <h2>Pinch-Hit for ${esc(getBatter(ui.game).name)} (facing ${esc(pit.name)}, ${esc(pit.throws)}HP)</h2>
      <button class="btn" data-close-modal type="button">Close</button>
    </div>
    <table class="boxscore">
      <thead><tr><th>Bench Bat</th><th>Pos</th><th>Bats</th><th class="r">Spd</th><th class="r">Def</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`);
}

function openBullpenModal() {
  const def = getDefense(ui.game);
  const rows = def.pitchers.map((p, i) => {
    const active = i === def.activePitcherIdx;
    const used = def.usedPitcherIds.includes(p.id) && !active;
    const btn = active
      ? `<strong>On Mound</strong>`
      : used
        ? `<span style="color:#888">Used</span>`
        : `<button class="btn btn-primary-green" data-do-sub-p="${i}" type="button">Bring In</button>`;
    return `
      <tr>
        <td><strong>${esc(p.name)}</strong></td>
        <td>${esc(p.role)}</td>
        <td>${esc(p.throws)}HP</td>
        <td class="r">${p.staminaBF} BF</td>
        <td class="r">${p.pStats.bf} BF / ${p.pStats.r} R / ${p.pStats.so} K</td>
        <td class="r">${btn}</td>
      </tr>`;
  }).join("");

  openModal(`
    <div class="modal-head">
      <h2>${esc(def.name)} Bullpen</h2>
      <button class="btn" data-close-modal type="button">Close</button>
    </div>
    <table class="boxscore">
      <thead><tr><th>Pitcher</th><th>Role</th><th>Throws</th><th class="r">Stamina</th><th class="r">Line</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`);
}

function openBoxScoreModal() {
  const g = ui.game;
  const mkBat = (team) => {
    const rows = team.lineup.map((p) => `
      <tr>
        <td><strong>${esc(p.name)}</strong> <span style="color:#666">${esc(p.pos)}</span></td>
        <td class="r">${p.stats.ab}</td><td class="r">${p.stats.r}</td><td class="r">${p.stats.h}</td>
        <td class="r">${p.stats.rbi}</td><td class="r">${p.stats.bb}</td><td class="r">${p.stats.so}</td><td class="r">${p.stats.hr}</td>
      </tr>`).join("");
    return `
      <h3 class="serif" style="margin:6px 0">${esc(team.name)} Batting</h3>
      <table class="boxscore">
        <thead><tr><th>Player</th><th class="r">AB</th><th class="r">R</th><th class="r">H</th><th class="r">RBI</th><th class="r">BB</th><th class="r">SO</th><th class="r">HR</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  };
  const mkPit = (team) => {
    const used = team.pitchers.filter((p) => team.usedPitcherIds.includes(p.id));
    const rows = used.map((p) => `
      <tr>
        <td><strong>${esc(p.name)}</strong> (${esc(p.throws)})</td>
        <td class="r">${Math.floor(p.pStats.outs / 3)}.${p.pStats.outs % 3}</td>
        <td class="r">${p.pStats.h}</td><td class="r">${p.pStats.r}</td><td class="r">${p.pStats.er}</td>
        <td class="r">${p.pStats.bb}</td><td class="r">${p.pStats.so}</td><td class="r">${p.pStats.hr}</td>
      </tr>`).join("");
    return `
      <h4 class="serif" style="margin:4px 0">${esc(team.name)} Pitching</h4>
      <table class="boxscore">
        <thead><tr><th>Pitcher</th><th class="r">IP</th><th class="r">H</th><th class="r">R</th><th class="r">ER</th><th class="r">BB</th><th class="r">SO</th><th class="r">HR</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  };

  openModal(`
    <div class="modal-head">
      <h2>Official Box Score — ${esc(g.away.short)} ${teamRuns(g.away)}, ${esc(g.home.short)} ${teamRuns(g.home)}</h2>
      <button class="btn" data-close-modal type="button">Close</button>
    </div>
    <div class="boxscore-grid">
      <div>${mkBat(g.away)}${mkPit(g.away)}</div>
      <div>${mkBat(g.home)}${mkPit(g.home)}</div>
    </div>`);
}

function openNewGameModal() {
  const teams = allTeamsMap();
  const teamOpts = (selId) => Object.values(teams)
    .map((t) => `<option value="${esc(t.id)}" ${t.id === selId ? "selected" : ""}>${esc(t.name)} (${esc(t.era)})</option>`)
    .join("");
  const parkOpts = Object.values(BALLPARKS)
    .map((p) => `<option value="${esc(p.key)}" ${p.key === ui.game.parkKey ? "selected" : ""}>${esc(p.name)} — ${esc(p.era)}</option>`)
    .join("");
  const ootpOpts = ui.ootpRosters.length
    ? ui.ootpRosters.map((r) => `<option value="${esc(r.path)}">${esc(r.name)}</option>`).join("")
    : `<option value="">No OOTP-v2 roster.json files found yet</option>`;

  const ootpSection = ui.hasLocalApi
    ? `
    <div style="border-top:1px dashed #bfb093; padding-top:12px">
      <h3 class="serif" style="margin:0 0 6px">Import Local OOTP 26-Man Roster</h3>
      <p style="margin:0 0 8px; font-size:12px; color:#595145">Converts local OOTP hitter splits, range, speed, and pitcher ratings into playable 3-column dice cards.</p>
      <div style="display:flex; gap:8px; align-items:center">
        <select id="ng-ootp-path" class="modal-select" style="flex:1">${ootpOpts}</select>
        <button class="btn btn-primary-green" id="btn-load-ootp" type="button" ${!ui.ootpRosters.length ? "disabled" : ""}>Load OOTP Team</button>
      </div>
      <div id="ootp-import-msg" style="margin-top:6px; font-size:12px; font-weight:700; color:#165234"></div>
    </div>`
    : "";

  openModal(`
    <div class="modal-head">
      <h2>New Matchup (${Object.keys(teams).length} Teams, ${Object.keys(BALLPARKS).length} Ballparks)</h2>
      <button class="btn" data-close-modal type="button">Close</button>
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px">
      <label><strong>Away Team</strong><br/><select id="ng-away" class="modal-select">${teamOpts(ui.game.away.id)}</select></label>
      <label><strong>Home Team (You Manage in vs AI)</strong><br/><select id="ng-home" class="modal-select">${teamOpts(ui.game.home.id)}</select></label>
      <label><strong>Ballpark</strong><br/><select id="ng-park" class="modal-select">${parkOpts}</select></label>
      <label><strong>Mode</strong><br/>
        <select id="ng-mode" class="modal-select">
          <option value="vs_ai" ${ui.game.mode === "vs_ai" ? "selected" : ""}>vs AI Manager</option>
          <option value="hotseat" ${ui.game.mode === "hotseat" ? "selected" : ""}>2-Player Hotseat</option>
        </select>
      </label>
    </div>
    <div style="display:flex; justify-content:flex-end; gap:8px; ${ui.hasLocalApi ? "margin-bottom:16px" : ""}">
      <button class="btn btn-roll" id="btn-start-matchup" type="button">Play Ball</button>
    </div>
    ${ootpSection}`);
}

document.addEventListener("click", async (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.hasAttribute("data-close-modal")) { closeModal(); return; }
  if (t.id === "btn-roll") { handleMainRoll(); return; }
  if (t.id === "btn-steal") { animateRoll(() => attemptSteal(ui.game, false)); return; }
  if (t.id === "btn-bunt") { animateRoll(() => doSacBunt(ui.game, false)); return; }
  if (t.id === "btn-ibb") { doIntentionalWalk(ui.game); render(); return; }
  if (t.id === "btn-hnr") { ui.tactics.hitAndRun = !ui.tactics.hitAndRun; render(); return; }
  if (t.id === "btn-inf-in") { ui.tactics.infieldIn = !ui.tactics.infieldIn; render(); return; }
  if (t.id === "btn-pinch-hit") { openPinchHitModal(); return; }
  if (t.id === "btn-bullpen") { openBullpenModal(); return; }
  if (t.id === "btn-box-score") { openBoxScoreModal(); return; }
  if (t.id === "btn-new-game") { openNewGameModal(); return; }
  if (t.id === "btn-sound") {
    sound.enabled = !sound.enabled;
    t.textContent = sound.enabled ? "Sound: On" : "Sound: Off";
    return;
  }

  if (t.dataset.doPh !== undefined) {
    subPinchHitter(ui.game, Number(t.dataset.doPh));
    closeModal();
    render();
    return;
  }
  if (t.dataset.doSubP !== undefined) {
    subPitcher(ui.game, Number(t.dataset.doSubP));
    closeModal();
    render();
    return;
  }
  if (t.id === "btn-start-matchup") {
    const teams = allTeamsMap();
    const away = teams[document.getElementById("ng-away").value];
    const home = teams[document.getElementById("ng-home").value];
    const park = document.getElementById("ng-park").value;
    const mode = document.getElementById("ng-mode").value;
    ui.game = createGameState(away, home, park, mode);
    ui.tactics = { hitAndRun: false, infieldIn: false, pitchOut: false };
    closeModal();
    render();
    return;
  }
  if (t.id === "btn-load-ootp") {
    const rpath = document.getElementById("ng-ootp-path").value;
    if (!rpath) return;
    const msg = document.getElementById("ootp-import-msg");
    msg.textContent = "Converting OOTP card ratings into Strat-style dice cards...";
    try {
      const res = await fetch(`/api/ootp-team?path=${encodeURIComponent(rpath)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      const team = hydrateImportedTeam(data.team);
      ui.customTeams[team.id] = team;
      openNewGameModal();
      document.getElementById("ng-home").value = team.id;
      document.getElementById("ootp-import-msg").textContent = `Loaded ${team.name} (${team.lineup.length} starters, ${team.bench.length} bench, ${team.pitchers.length} pitchers)! Ready to Play Ball.`;
    } catch (err) {
      msg.style.color = "#b3261e";
      msg.textContent = err.message;
    }
  }
});

document.getElementById("modal-bg").addEventListener("click", closeModal);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeModal(); return; }
  if (e.code === "Space" && document.getElementById("modal-box").classList.contains("hidden")) {
    const tag = (document.activeElement?.tagName || "").toUpperCase();
    if (tag === "BUTTON" || tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA") return;
    e.preventDefault();
    handleMainRoll();
  }
});

// Discover available local OOTP rosters only on loopback (desktop/local server),
// avoiding 404 probes on static public domain hosting.
if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
  fetch("/api/ootp-rosters")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d && Array.isArray(d.rosters)) {
        ui.hasLocalApi = true;
        ui.ootpRosters = d.rosters;
        const btn = document.getElementById("btn-new-game");
        if (btn) btn.textContent = "Matchups / OOTP";
      }
    })
    .catch(() => {});
}

render();
