// Diamond Dice — Authentic Strat-O-Matic–style tabletop baseball engine
// 3 dice: 1 white die (1-3 = Batter Card, 4-6 = Pitcher Card) + 2 colored dice (2-12 row)
// Plus d20 split-chance resolver, X-Chart defensive range/error checks, ballpark checks, fatigue & full dugout tactics.

export const BALLPARKS = {
  neutral: {
    key: "neutral",
    name: "Classic Neutral Field",
    era: "Modern",
    hrL: 10, hrR: 10, sgL: 10, sgR: 10, // out of 20 on ▲ (Park HR) and ● (Park Single)
    desc: "Balanced dimensions — 1–10 HR / 11–20 deep fly on park checks.",
  },
  fenway1919: {
    key: "fenway1919",
    name: "1919 Fenway Park",
    era: "Deadball",
    hrL: 4, hrR: 7, sgL: 13, sgR: 14,
    desc: "Deadball Fenway — tough HRs, lively gaps and Green Wall doubles.",
  },
  yankee1927: {
    key: "yankee1927",
    name: "1927 Yankee Stadium",
    era: "Live Ball",
    hrL: 16, hrR: 8, sgL: 10, sgR: 11,
    desc: "Short right-field porch (1–16 HR for lefties!), Death Valley in left-center.",
  },
  polo1911: {
    key: "polo1911",
    name: "1911 Polo Grounds",
    era: "Deadball",
    hrL: 11, hrR: 11, sgL: 12, sgR: 12,
    desc: "279 ft down the lines, 483 ft to dead center — wild triples and porch jobs.",
  },
  hamtramck1930: {
    key: "hamtramck1930",
    name: "1930 Hamtramck Stadium",
    era: "Negro Leagues",
    hrL: 9, hrR: 10, sgL: 13, sgR: 13,
    desc: "Home of the Detroit Stars — spacious alleys, brisk singles and triples.",
  },
  coors2000: {
    key: "coors2000",
    name: "2000 Coors Field",
    era: "Modern",
    hrL: 16, hrR: 16, sgL: 15, sgR: 15,
    desc: "Mile High thin air — baseballs jump out of the yard and fall in the gaps.",
  },
  ebbets1955: {
    key: "ebbets1955",
    name: "1955 Ebbets Field",
    era: "Golden Age",
    hrL: 14, hrR: 13, sgL: 11, sgR: 11,
    desc: "Cozy Flatbush bandbox — short right-field screen and lively hitters' alleys.",
  },
  shea1986: {
    key: "shea1986",
    name: "1986 Shea Stadium",
    era: "1980s",
    hrL: 8, hrR: 9, sgL: 9, sgR: 9,
    desc: "Swirling Flushing winds — pitcher-friendly ballpark that rewards arms and gloves.",
  },
  safeco2001: {
    key: "safeco2001",
    name: "2001 Safeco Field",
    era: "2000s",
    hrL: 8, hrR: 8, sgL: 11, sgR: 10,
    desc: "Heavy marine layer in Seattle — tough homers, clean gaps for speed and line drives.",
  },
  gabp2026: {
    key: "gabp2026",
    name: "2026 Great American Ball Park",
    era: "Modern",
    hrL: 15, hrR: 14, sgL: 11, sgR: 11,
    desc: "Small Park on the Ohio — launching pad for lefty and righty power alike.",
  },
};

export const POSITIONS = ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"];

// Result entry format:
//   { code: "HR"|"3B"|"2B"|"2B*"|"1B"|"1B*"|"1B**"|"BB"|"K"|"GB"|"FB"|"LO"|"PO"|"X"|"PK_HR"|"PK_1B",
//     pos?: "SS"|"CF"|..., split?: 1..19, alt?: <fallback entry>, star?: bool, label: string }
// Where `split` means d20 <= split gives primary `code`, else `alt`.
// `1B*` = single with 2-base advance for runners; `1B**` = single with runner on 1B to 3B; `2B*` = double scoring runner from 1B.

function splitShortCode(code) {
  const m = {
    HR: "HR", "3B": "3B", "2B": "2B", "2B*": "2B*",
    "1B": "1B", "1B*": "1B*", "1B**": "1B**",
    BB: "BB", HBP: "HBP", K: "K",
    GB: "gb", FB: "fb", LO: "lo", PO: "po",
  };
  return m[code] || code;
}

export function fmtEntry(e) {
  if (!e) return "-";
  if (e.code === "X") return `${e.pos}(X)`;
  if (e.code === "PK_HR") return "▲ PARK HR";
  if (e.code === "PK_1B") return "● PARK 1B";
  if (e.split && e.alt) {
    return `${splitShortCode(e.code)} 1-${e.split}/${splitShortCode(e.alt.code)}`;
  }
  return e.label || shortCode(e.code);
}

export function shortCode(code) {
  const m = {
    HR: "HOMER", "3B": "TRIPLE", "2B": "DOUBLE", "2B*": "DOUBLE*",
    "1B": "SINGLE", "1B*": "SINGLE*", "1B**": "SINGLE**",
    BB: "WALK", HBP: "HBP", K: "STRIKEOUT",
    GB: "groundout", FB: "flyout", LO: "lineout", PO: "popout",
    X: "X-CHART", PK_HR: "▲ HR?", PK_1B: "● 1B?",
  };
  return m[code] || code;
}

export function isHitCode(code) {
  return ["1B", "1B*", "1B**", "2B", "2B*", "3B", "HR"].includes(code);
}

export function d6() { return 1 + Math.floor(Math.random() * 6); }
export function d20() { return 1 + Math.floor(Math.random() * 20); }

/**
 * Resolve X-Chart Defensive Range + Error Check (Strat-O-Matic style).
 * Fielder range: 1 (Gold Glove elite) to 5 (stone statue). Error rating: 1 (sure hands) to 5 (shaky).
 */
export function resolveXChart(pos, fielder, roll20, errRoll20, runners) {
  const rng = Math.max(1, Math.min(5, fielder?.range || 3));
  const err = Math.max(1, Math.min(5, fielder?.error || 3));
  const isOF = ["LF", "CF", "RF"].includes(pos);
  const isC = pos === "C";

  // Range cutoffs: better range turns more balls into outs!
  // Out threshold on d20: Range 1 = 1..15 out, Range 2 = 1..12, Range 3 = 1..9, Range 4 = 1..6, Range 5 = 1..3
  const outMax = 18 - rng * 3;
  // Error chance on a fielded ball: Error 1 = only 20 (5%), Error 2 = 19-20, Error 3 = 18-20, Error 4 = 17-20, Error 5 = 15-20
  const errMin = err === 5 ? 15 : 21 - err;

  if (roll20 <= outMax) {
    if (errRoll20 >= errMin) {
      return {
        outcome: "E",
        pos,
        bases: isOF && roll20 === outMax ? 2 : 1,
        detail: `X-Chart ${pos} (Rng ${rng}/Err ${err}): d20=${roll20} reached, Err d20=${errRoll20} → ERROR on ${fielder?.name || pos}!`,
      };
    }
    const kind = isC ? "PO" : isOF ? "FB" : "GB";
    const gem = roll20 >= outMax - 2 && rng <= 2 ? " — GREAT PLAY!" : "";
    return {
      outcome: kind,
      pos,
      gem: Boolean(gem),
      detail: `X-Chart ${pos} (Rng ${rng}): d20=${roll20} ≤ ${outMax} → ${fielder?.name || pos} makes the play${gem}`,
    };
  }

  // Ball got past the fielder!
  if (isOF) {
    const isExtra = roll20 >= 18;
    const isTriple = pos === "CF" && roll20 === 20;
    const code = isTriple ? "3B" : isExtra ? "2B*" : "1B*";
    return {
      outcome: code,
      pos,
      detail: `X-Chart ${pos} (Rng ${rng}): d20=${roll20} > ${outMax} → drops past ${fielder?.name || pos} for a ${shortCode(code)}!`,
    };
  }
  const code = roll20 >= 19 ? "2B" : "1B*";
  return {
    outcome: code,
    pos,
    detail: `X-Chart ${pos} (Rng ${rng}): d20=${roll20} > ${outMax} → shoots past ${fielder?.name || pos} for a ${shortCode(code)}!`,
  };
}

export function createTeamState(teamDef) {
  const clonePlayer = (p) => ({
    ...p,
    stats: { ab: 0, r: 0, h: 0, d2: 0, d3: 0, hr: 0, rbi: 0, bb: 0, so: 0, sb: 0, cs: 0 },
    pStats: { outs: 0, h: 0, r: 0, er: 0, bb: 0, so: 0, hr: 0, bf: 0 },
  });
  const lineup = teamDef.lineup.map(clonePlayer);
  const bench = (teamDef.bench || []).map(clonePlayer);
  const pitchers = teamDef.pitchers.map(clonePlayer);
  return {
    id: teamDef.id,
    name: teamDef.name,
    short: teamDef.short,
    era: teamDef.era || "Classic",
    color: teamDef.color || "#1d513d",
    dh: Boolean(teamDef.dh),
    lineup,
    bench,
    pitchers,
    activePitcherIdx: 0,
    usedBenchIds: [],
    usedPitcherIds: [pitchers[0].id],
    batterIdx: 0,
    inningRuns: [],
    hits: 0,
    errors: 0,
  };
}

export function createGameState(awayTeamDef, homeTeamDef, parkKey = "neutral", mode = "vs_ai") {
  return {
    away: createTeamState(awayTeamDef),
    home: createTeamState(homeTeamDef),
    parkKey,
    park: BALLPARKS[parkKey] || BALLPARKS.neutral,
    mode, // "vs_ai" (user manages home) | "hotseat" (user manages both)
    inning: 1,
    half: "top", // "top" (away bats) | "bot" (home bats)
    outs: 0,
    bases: [null, null, null], // [1B, 2B, 3B] storing { id, name, speed, teamSide }
    gameOver: false,
    winner: null,
    lastRoll: null, // { d1, d2, d3, sum, cardOwner, col, row, splitRoll, xRoll, errRoll, outcome, summary, subDetail }
    log: [
      {
        inning: "PRE",
        text: `Play ball! ${awayTeamDef.name} at ${homeTeamDef.name} — ${(BALLPARKS[parkKey] || BALLPARKS.neutral).name}.`,
        type: "info",
      },
    ],
  };
}

export function getOffense(g) { return g.half === "top" ? g.away : g.home; }
export function getDefense(g) { return g.half === "top" ? g.home : g.away; }
export function getBatter(g) {
  const off = getOffense(g);
  return off.lineup[off.batterIdx % off.lineup.length];
}
export function getPitcher(g) {
  const def = getDefense(g);
  return def.pitchers[def.activePitcherIdx];
}
export function getFielder(defTeam, pos) {
  return defTeam.lineup.find((p) => p.pos === pos) || defTeam.lineup[0];
}

export function pitcherFatigued(pitcher) {
  const lim = pitcher.staminaBF || 24;
  return pitcher.pStats.bf >= lim;
}

export function battingSide(batter, pitcher) {
  if (batter.bats === "S") return pitcher.throws === "L" ? "R" : "L";
  return batter.bats;
}

export function getBatterCols(batter, pitcher) {
  const split = pitcher.throws === "L" ? "vL" : "vR";
  return batter.card[split] || batter.card.vR;
}

export function getPitcherCols(pitcher, batter) {
  const bSide = battingSide(batter, pitcher);
  const split = bSide === "L" ? "vL" : "vR";
  return pitcher.card[split] || pitcher.card.vR;
}

function addInningRun(team, inning, n) {
  while (team.inningRuns.length < inning) team.inningRuns.push(0);
  team.inningRuns[inning - 1] += n;
}

export function teamRuns(team) {
  return team.inningRuns.reduce((a, b) => a + b, 0);
}

function advanceRunners(g, basesToAdvance, batter, hitType, isError = false, isWalk = false) {
  const off = getOffense(g);
  const def = getDefense(g);
  const pit = getPitcher(g);
  const scored = [];
  const b = g.bases;

  if (isWalk) {
    // Forced advance only
    if (b[0] && b[1] && b[2]) {
      scored.push(b[2]);
      b[2] = b[1];
      b[1] = b[0];
      b[0] = { id: batter.id, name: batter.name, speed: batter.speed };
    } else if (b[0] && b[1]) {
      b[2] = b[1];
      b[1] = b[0];
      b[0] = { id: batter.id, name: batter.name, speed: batter.speed };
    } else if (b[0]) {
      b[1] = b[0];
      b[0] = { id: batter.id, name: batter.name, speed: batter.speed };
    } else {
      b[0] = { id: batter.id, name: batter.name, speed: batter.speed };
    }
  } else if (hitType === "HR") {
    for (let i = 2; i >= 0; i--) {
      if (b[i]) { scored.push(b[i]); b[i] = null; }
    }
    scored.push({ id: batter.id, name: batter.name, speed: batter.speed });
  } else {
    const newB = [null, null, null];
    const extraOnTwoOut = g.outs === 2 ? 1 : 0;
    for (let i = 2; i >= 0; i--) {
      if (!b[i]) continue;
      let step = basesToAdvance;
      if (hitType === "1B*" && i >= 1) step = 2;
      if (hitType === "1B**" && i === 0) step = 2;
      if (hitType === "1B**" && i >= 1) step = 2;
      if (hitType === "2B*" && i === 0) step = 3;
      if (hitType === "1B" && i === 1 && (b[i].speed >= 15 || extraOnTwoOut)) step = 2;
      if (hitType === "2B" && i === 0 && (b[i].speed >= 16 || extraOnTwoOut)) step = 3;
      const dest = i + step;
      if (dest >= 3) scored.push(b[i]);
      else newB[dest] = b[i];
    }
    if (basesToAdvance >= 1 && basesToAdvance <= 3) {
      newB[basesToAdvance - 1] = { id: batter.id, name: batter.name, speed: batter.speed };
    }
    g.bases = newB;
  }

  for (const r of scored) {
    const pObj = [...off.lineup, ...off.bench].find((x) => x.id === r.id);
    if (pObj) pObj.stats.r += 1;
  }
  if (scored.length > 0) {
    addInningRun(off, g.inning, scored.length);
    pit.pStats.r += scored.length;
    if (!isError) {
      pit.pStats.er += scored.length;
      batter.stats.rbi += scored.length;
    }
  }
  return scored;
}

function checkHalfInningEnd(g) {
  const awayR = teamRuns(g.away);
  const homeR = teamRuns(g.home);

  // Walk-off check in bottom of 9th+
  if (g.half === "bot" && g.inning >= 9 && homeR > awayR) {
    g.gameOver = true;
    g.winner = "home";
    g.log.unshift({ inning: `${g.inning}B`, text: `WALK-OFF! ${g.home.name} wins ${homeR}–${awayR}!`, type: "hr" });
    return;
  }

  if (g.outs < 3) return;

  // End of half inning
  g.outs = 0;
  g.bases = [null, null, null];

  if (g.half === "top") {
    // Ensure inning slot exists even if 0 runs
    addInningRun(g.away, g.inning, 0);
    if (g.inning >= 9 && homeR > awayR) {
      g.gameOver = true;
      g.winner = "home";
      g.log.unshift({ inning: "FINAL", text: `Ballgame! ${g.home.name} wins ${homeR}–${awayR}.`, type: "info" });
      return;
    }
    g.half = "bot";
    addInningRun(g.home, g.inning, 0);
  } else {
    addInningRun(g.home, g.inning, 0);
    if (g.inning >= 9 && awayR !== homeR) {
      g.gameOver = true;
      g.winner = awayR > homeR ? "away" : "home";
      const winTeam = g.winner === "away" ? g.away : g.home;
      g.log.unshift({ inning: "FINAL", text: `Ballgame! ${winTeam.name} wins ${Math.max(awayR, homeR)}–${Math.min(awayR, homeR)}.`, type: "info" });
      return;
    }
    g.inning += 1;
    g.half = "top";
    addInningRun(g.away, g.inning, 0);
  }
}

/**
 * Attempt a Stolen Base (lead runner). Uses runner speed + catcher arm + d20!
 */
export function attemptSteal(g, pitchOut = false) {
  if (g.gameOver) return null;
  const off = getOffense(g);
  const def = getDefense(g);
  const catcher = getFielder(def, "C");
  const pit = getPitcher(g);

  // Pick lead stealer (2B -> 3B if 3B empty, else 1B -> 2B if 2B empty)
  let fromBase = -1;
  if (g.bases[1] && !g.bases[2]) fromBase = 1;
  else if (g.bases[0] && !g.bases[1]) fromBase = 0;
  if (fromBase === -1) return null;

  const runner = g.bases[fromBase];
  const rObj = [...off.lineup, ...off.bench].find((x) => x.id === runner.id);
  const roll = d20();
  // Safe threshold on d20: runner speed (6..19) - catcher arm mod (-3..+3) - (3 if stealing 3B) - (7 if pitchOut)
  const armMod = catcher?.armMod || 0; // -3 cannon to +3 weak arm
  const safeMax = Math.max(2, Math.min(18, runner.speed + armMod - (fromBase === 1 ? 2 : 0) - (pitchOut ? 7 : 0)));
  const destLabel = fromBase === 0 ? "2B" : "3B";
  const innTag = `${g.inning}${g.half === "top" ? "T" : "B"}`;

  let summary = "";
  let type = "hit";
  if (roll <= safeMax) {
    g.bases[fromBase + 1] = runner;
    g.bases[fromBase] = null;
    if (rObj) rObj.stats.sb += 1;
    summary = `STOLEN BASE! ${runner.name} swipes ${destLabel}! (d20=${roll} ≤ ${safeMax}${pitchOut ? ", beat the pitchout!" : ""})`;
  } else {
    g.bases[fromBase] = null;
    g.outs += 1;
    pit.pStats.outs += 1;
    if (rObj) rObj.stats.cs += 1;
    summary = `CAUGHT STEALING! ${catcher.name} guns down ${runner.name} at ${destLabel}! (d20=${roll} > ${safeMax}${pitchOut ? ", PITCHOUT!" : ""})`;
    type = "out";
  }

  g.lastRoll = {
    special: "STEAL",
    d1: null, d2: null, d3: null, sum: null,
    splitRoll: roll,
    outcome: roll <= safeMax ? "SB" : "CS",
    summary,
    subDetail: `${runner.name} Spd ${runner.speed} vs ${catcher.name} Arm (${armMod >= 0 ? "+" : ""}${armMod})`,
  };
  g.log.unshift({ inning: innTag, text: summary, type });
  checkHalfInningEnd(g);
  return g.lastRoll;
}

/**
 * Intentional Walk (no dice roll, advances forced runners).
 */
export function doIntentionalWalk(g) {
  if (g.gameOver) return null;
  const off = getOffense(g);
  const pit = getPitcher(g);
  const bat = getBatter(g);
  const innTag = `${g.inning}${g.half === "top" ? "T" : "B"}`;

  bat.stats.bb += 1;
  pit.pStats.bb += 1;
  pit.pStats.bf += 1;
  const scored = advanceRunners(g, 1, bat, "BB", false, true);
  off.batterIdx = (off.batterIdx + 1) % off.lineup.length;

  const summary = `INTENTIONAL WALK to ${bat.name}${scored.length ? ` — ${scored[0].name} scores!` : "."}`;
  g.lastRoll = { special: "IBB", outcome: "BB", summary, subDetail: "Free pass issued by manager." };
  g.log.unshift({ inning: innTag, text: summary, type: "walk" });
  checkHalfInningEnd(g);
  return g.lastRoll;
}

/**
 * Sacrifice Bunt (requires < 2 outs and runner on base).
 */
export function doSacBunt(g, infieldIn = false) {
  if (g.gameOver || g.outs >= 2 || (!g.bases[0] && !g.bases[1])) return null;
  const off = getOffense(g);
  const pit = getPitcher(g);
  const bat = getBatter(g);
  const innTag = `${g.inning}${g.half === "top" ? "T" : "B"}`;

  const roll = d20();
  const buntSkill = bat.bunt || 14; // 1..18
  const threshold = Math.max(6, buntSkill - (infieldIn ? 3 : 0));
  pit.pStats.bf += 1;
  let summary = "";
  let outcome = "SAC";
  let type = "info";

  if (roll <= 2) {
    // Bunt single!
    bat.stats.ab += 1;
    bat.stats.h += 1;
    off.hits += 1;
    pit.pStats.h += 1;
    const scored = advanceRunners(g, 1, bat, "1B", false, false);
    outcome = "1B";
    type = "hit";
    summary = `BUNT SINGLE! ${bat.name} beats it out!${scored.length ? ` ${scored.length} run(s) score!` : ""} (d20=${roll})`;
  } else if (roll <= threshold) {
    // Clean sacrifice
    g.outs += 1;
    pit.pStats.outs += 1;
    const scored = [];
    const nb = [null, null, null];
    for (let i = 2; i >= 0; i--) {
      if (!g.bases[i]) continue;
      if (i === 2) scored.push(g.bases[i]);
      else nb[i + 1] = g.bases[i];
    }
    g.bases = nb;
    if (scored.length) {
      addInningRun(off, g.inning, scored.length);
      pit.pStats.r += scored.length;
      pit.pStats.er += scored.length;
      bat.stats.rbi += scored.length;
      for (const r of scored) {
        const pObj = [...off.lineup, ...off.bench].find((x) => x.id === r.id);
        if (pObj) pObj.stats.r += 1;
      }
    }
    summary = `SACRIFICE BUNT by ${bat.name} — runners advance.${scored.length ? ` ${scored[0].name} scores!` : ""} (d20=${roll} ≤ ${threshold})`;
  } else {
    // Lead runner forced out!
    bat.stats.ab += 1;
    g.outs += 1;
    pit.pStats.outs += 1;
    if (g.bases[1]) {
      const lead = g.bases[1];
      g.bases[1] = g.bases[0];
      g.bases[0] = { id: bat.id, name: bat.name, speed: bat.speed };
      summary = `BUNT FAILED! ${lead.name} forced out at 3B; ${bat.name} safe at 1B. (d20=${roll} > ${threshold})`;
    } else {
      const lead = g.bases[0];
      g.bases[0] = { id: bat.id, name: bat.name, speed: bat.speed };
      summary = `BUNT FAILED! ${lead.name} forced out at 2B; ${bat.name} safe at 1B. (d20=${roll} > ${threshold})`;
    }
    outcome = "FC";
    type = "out";
  }

  off.batterIdx = (off.batterIdx + 1) % off.lineup.length;
  g.lastRoll = { special: "BUNT", splitRoll: roll, outcome, summary, subDetail: `Bunt threshold ≤ ${threshold}${infieldIn ? " (infield in)" : ""}` };
  g.log.unshift({ inning: innTag, text: summary, type });
  checkHalfInningEnd(g);
  return g.lastRoll;
}

/**
 * Main Strat-O-Matic 3-Dice Plate Appearance!
 * options: { hitAndRun?: bool, infieldIn?: bool }
 */
export function rollPlateAppearance(g, options = {}) {
  if (g.gameOver) return null;
  const off = getOffense(g);
  const def = getDefense(g);
  const bat = getBatter(g);
  const pit = getPitcher(g);
  const innTag = `${g.inning}${g.half === "top" ? "T" : "B"}`;

  const d1 = d6();
  const d2 = d6();
  const d3 = d6();
  const sum = d2 + d3;

  const isBatterCard = d1 <= 3;
  const cols = isBatterCard ? getBatterCols(bat, pit) : getPitcherCols(pit, bat);
  const colIdx = isBatterCard ? d1 - 1 : d1 - 4; // 0, 1, 2
  const rawEntry = cols[colIdx][sum - 2]; // rows 2..12 -> index 0..10

  let entry = rawEntry;
  let splitRoll = null;
  let xRoll = null;
  let errRoll = null;
  let subDetail = "";
  let isError = false;
  let finalCode = entry.code;
  let fieldedPos = entry.pos || null;

  // Pitcher fatigue rule: when pitcher exceeds staminaBF, soft outs on Pitcher Card column 6 can turn into singles!
  const tired = pitcherFatigued(pit);
  if (!isBatterCard && tired && entry.fatigueHit) {
    finalCode = "1B*";
    subDetail = `TIRED PITCHER (${pit.pStats.bf} BF ≥ ${pit.staminaBF})! Fatigued out turns into a SINGLE*!`;
  } else if (entry.code === "PK_HR") {
    splitRoll = d20();
    const bSide = battingSide(bat, pit);
    const lim = bSide === "L" ? g.park.hrL : g.park.hrR;
    if (splitRoll <= lim) {
      finalCode = "HR";
      subDetail = `${g.park.name} ▲ Park HR (${bSide}HB): d20=${splitRoll} ≤ ${lim} → GONE!`;
    } else {
      finalCode = "FB";
      fieldedPos = bSide === "L" ? "RF" : "LF";
      subDetail = `${g.park.name} ▲ Park HR (${bSide}HB): d20=${splitRoll} > ${lim} → caught at the track!`;
    }
  } else if (entry.code === "PK_1B") {
    splitRoll = d20();
    const bSide = battingSide(bat, pit);
    const lim = bSide === "L" ? g.park.sgL : g.park.sgR;
    if (splitRoll <= lim) {
      finalCode = "1B*";
      subDetail = `${g.park.name} ● Park Single (${bSide}HB): d20=${splitRoll} ≤ ${lim} → drops in!`;
    } else {
      finalCode = "LO";
      fieldedPos = "2B";
      subDetail = `${g.park.name} ● Park Single (${bSide}HB): d20=${splitRoll} > ${lim} → snared on a liner!`;
    }
  } else if (entry.code === "X") {
    xRoll = d20();
    errRoll = d20();
    const fld = getFielder(def, entry.pos);
    const xRes = resolveXChart(entry.pos, fld, xRoll, errRoll, g.bases);
    subDetail = xRes.detail;
    fieldedPos = entry.pos;
    if (xRes.outcome === "E") {
      isError = true;
      finalCode = xRes.bases === 2 ? "E2" : "E1";
    } else {
      finalCode = xRes.outcome;
    }
  } else if (entry.split && entry.alt) {
    splitRoll = d20();
    if (splitRoll <= entry.split) {
      finalCode = entry.code;
      subDetail = `Split roll d20=${splitRoll} (1–${entry.split}) → ${shortCode(entry.code)}`;
    } else {
      finalCode = entry.alt.code;
      fieldedPos = entry.alt.pos || fieldedPos;
      subDetail = `Split roll d20=${splitRoll} (${entry.split + 1}–20) → ${shortCode(entry.alt.code)}`;
    }
  }

  // Infield-In tactic: groundball outs have a chance to sneak through for a single (d20 >= 16),
  // but if fielded with runner on 3B, cuts off the run!
  if (options.infieldIn && finalCode === "GB" && g.bases[2] && g.outs < 2) {
    const infRoll = d20();
    if (infRoll >= 16) {
      finalCode = "1B*";
      subDetail = (subDetail ? subDetail + " | " : "") + `Infield-in hole! Grounder sneaks past drawn-in infield (d20=${infRoll}).`;
    } else {
      subDetail = (subDetail ? subDetail + " | " : "") + `Drawn-in infield holds runner at 3B (d20=${infRoll}).`;
    }
  }

  // Hit & Run tactic: turns groundball outs into runner-advancing outs (no DP) and adds +1 base on singles!
  const hrActive = Boolean(options.hitAndRun && g.bases[0] && g.outs < 2);
  if (hrActive && finalCode === "1B") {
    finalCode = "1B**";
    subDetail = (subDetail ? subDetail + " | " : "") + "Hit & Run executed — runner flies from 1st to 3rd!";
  }

  pit.pStats.bf += 1;
  let summary = "";
  let logType = "out";

  if (finalCode === "BB" || finalCode === "HBP") {
    bat.stats.bb += 1;
    pit.pStats.bb += 1;
    const scored = advanceRunners(g, 1, bat, "BB", false, true);
    summary = `${finalCode === "HBP" ? "HIT BY PITCH" : "WALK"} — ${bat.name} trots to 1B.${scored.length ? ` ${scored[0].name} forced home!` : ""}`;
    logType = "walk";
  } else if (finalCode === "E1" || finalCode === "E2") {
    bat.stats.ab += 1;
    def.errors += 1;
    const basesAdv = finalCode === "E2" ? 2 : 1;
    const scored = advanceRunners(g, basesAdv, bat, "1B", true, false);
    summary = `ERROR on ${fieldedPos || "field"}! ${bat.name} reaches ${basesAdv === 2 ? "2B" : "1B"}.${scored.length ? ` ${scored.length} unearned run(s) score!` : ""}`;
    logType = "error";
  } else if (isHitCode(finalCode)) {
    bat.stats.ab += 1;
    bat.stats.h += 1;
    off.hits += 1;
    pit.pStats.h += 1;
    let adv = 1;
    if (finalCode === "2B" || finalCode === "2B*") { adv = 2; bat.stats.d2 += 1; }
    else if (finalCode === "3B") { adv = 3; bat.stats.d3 += 1; }
    else if (finalCode === "HR") { adv = 4; bat.stats.hr += 1; pit.pStats.hr += 1; }

    const scored = advanceRunners(g, adv, bat, finalCode, false, false);
    const runTxt = scored.length ? ` — ${scored.map((s) => s.name).join(" & ")} score${scored.length === 1 ? "s" : ""}!` : "";
    summary = `${shortCode(finalCode)} by ${bat.name}!${runTxt}`;
    logType = finalCode === "HR" ? "hr" : "hit";
  } else {
    // Out: K, GB, FB, LO, PO
    bat.stats.ab += 1;
    g.outs += 1;
    pit.pStats.outs += 1;
    if (finalCode === "K") {
      bat.stats.so += 1;
      pit.pStats.so += 1;
      summary = `STRIKEOUT! ${pit.name} fans ${bat.name}.`;
    } else if (finalCode === "GB") {
      // Double play check when runner on 1B, < 2 outs (now g.outs === 1 or 2 before DP), NOT hit & run
      if (g.bases[0] && g.outs <= 2 && !hrActive && d20() <= 11) {
        const outR = g.bases[0];
        g.bases[0] = null;
        g.outs += 1;
        pit.pStats.outs += 1;
        // Runner on 3B scores only if now < 3 outs
        let dpRun = "";
        if (g.bases[2] && g.outs < 3) {
          const sc = g.bases[2];
          g.bases[2] = null;
          addInningRun(off, g.inning, 1);
          pit.pStats.r += 1;
          pit.pStats.er += 1;
          const pObj = [...off.lineup, ...off.bench].find((x) => x.id === sc.id);
          if (pObj) pObj.stats.r += 1;
          dpRun = ` ${sc.name} scores from 3B.`;
        }
        summary = `DOUBLE PLAY! ${bat.name} bounces to ${fieldedPos || "SS"} — ${outR.name} erased at 2B!${dpRun}`;
      } else {
        // Runner on 3B scores on productive groundout if < 3 outs and NOT infield in
        let advTxt = "";
        if (g.bases[2] && g.outs < 3 && !options.infieldIn) {
          const sc = g.bases[2];
          g.bases[2] = null;
          addInningRun(off, g.inning, 1);
          pit.pStats.r += 1;
          pit.pStats.er += 1;
          bat.stats.rbi += 1;
          const pObj = [...off.lineup, ...off.bench].find((x) => x.id === sc.id);
          if (pObj) pObj.stats.r += 1;
          advTxt = ` ${sc.name} scores from 3B!`;
        } else if (hrActive && g.bases[0] && !g.bases[1] && g.outs < 3) {
          g.bases[1] = g.bases[0];
          g.bases[0] = null;
          advTxt = ` Hit & Run advances ${g.bases[1].name} to 2B.`;
        }
        summary = `Groundout to ${fieldedPos || "IF"} by ${bat.name}.${advTxt}`;
      }
    } else if (finalCode === "FB") {
      // Sacrifice fly when runner on 3B and now < 3 outs
      let sfTxt = "";
      if (g.bases[2] && g.outs < 3 && d20() <= 13) {
        const sc = g.bases[2];
        g.bases[2] = null;
        bat.stats.ab -= 1; // sac fly does not count as AB
        addInningRun(off, g.inning, 1);
        pit.pStats.r += 1;
        pit.pStats.er += 1;
        bat.stats.rbi += 1;
        const pObj = [...off.lineup, ...off.bench].find((x) => x.id === sc.id);
        if (pObj) pObj.stats.r += 1;
        sfTxt = ` SACRIFICE FLY — ${sc.name} tags and scores!`;
      }
      summary = `Flyout to ${fieldedPos || "CF"} by ${bat.name}.${sfTxt}`;
    } else {
      summary = `${shortCode(finalCode)} by ${bat.name}.`;
    }
  }

  off.batterIdx = (off.batterIdx + 1) % off.lineup.length;

  g.lastRoll = {
    d1, d2, d3, sum,
    cardOwner: isBatterCard ? "batter" : "pitcher",
    col: d1,
    row: sum,
    batterName: bat.name,
    pitcherName: pit.name,
    rawLabel: fmtEntry(rawEntry),
    splitRoll,
    xRoll,
    errRoll,
    outcome: finalCode,
    summary,
    subDetail,
  };
  g.log.unshift({ inning: innTag, text: `[${d1}-${sum}] ${summary}${subDetail ? ` (${subDetail})` : ""}`, type: logType });
  checkHalfInningEnd(g);
  return g.lastRoll;
}

/**
 * Substitutions: Pinch-Hit & Bullpen Change
 */
export function subPinchHitter(g, benchIdx) {
  if (g.gameOver) return false;
  const off = getOffense(g);
  const sub = off.bench[benchIdx];
  if (!sub || off.usedBenchIds.includes(sub.id)) return false;
  const spot = off.batterIdx % off.lineup.length;
  const old = off.lineup[spot];
  const assignedPos = old.pos;
  off.usedBenchIds.push(sub.id);
  off.lineup[spot] = { ...sub, pos: assignedPos };
  const innTag = `${g.inning}${g.half === "top" ? "T" : "B"}`;
  g.log.unshift({ inning: innTag, text: `PINCH HITTER: ${sub.name} (${sub.bats}) bats for ${old.name} at ${assignedPos}.`, type: "sub" });
  return true;
}

export function subPitcher(g, pitcherIdx) {
  if (g.gameOver) return false;
  const def = getDefense(g);
  const np = def.pitchers[pitcherIdx];
  if (!np || pitcherIdx === def.activePitcherIdx) return false;
  if (def.usedPitcherIds.includes(np.id)) return false;
  const old = def.pitchers[def.activePitcherIdx];
  def.activePitcherIdx = pitcherIdx;
  def.usedPitcherIds.push(np.id);
  const innTag = `${g.inning}${g.half === "top" ? "T" : "B"}`;
  g.log.unshift({ inning: innTag, text: `BULLPEN CALL: ${np.name} (${np.throws}HP) relieves ${old.name}.`, type: "sub" });
  return true;
}

/**
 * Smart AI Manager step when AI is batting or pitching in `vs_ai` mode.
 */
export function aiPrePitchManage(g) {
  if (g.gameOver || g.mode !== "vs_ai") return {};
  // AI is ALWAYS the away team in vs_ai mode
  const opts = {};

  // When AI is pitching (bottom of inning): pull fatigued starter or struggling arm
  if (g.half === "bot") {
    const pit = getPitcher(g);
    const def = getDefense(g);
    if (pitcherFatigued(pit) || (pit.pStats.r >= 5 && g.inning >= 5)) {
      const nextIdx = def.pitchers.findIndex((p, i) => i > 0 && !def.usedPitcherIds.includes(p.id));
      if (nextIdx !== -1) subPitcher(g, nextIdx);
    }
    if (g.inning >= 8 && g.bases[2] && g.outs < 2 && Math.abs(teamRuns(g.home) - teamRuns(g.away)) <= 1) {
      opts.infieldIn = true;
    }
    return opts;
  }

  // When AI is batting (top of inning): consider pinch-hit in late close game or steal with fast runner
  if (g.half === "top") {
    const off = getOffense(g);
    const bat = getBatter(g);
    const pit = getPitcher(g);
    // Late-inning platoon pinch hit if same-handed weak spot
    if (g.inning >= 7 && bat.bats === pit.throws && Math.abs(teamRuns(g.away) - teamRuns(g.home)) <= 2) {
      const idx = off.bench.findIndex((b) => !off.usedBenchIds.includes(b.id) && b.bats !== pit.throws);
      if (idx !== -1 && Math.random() < 0.45) {
        subPinchHitter(g, idx);
      }
    }
    // Steal opportunity with speedster
    if (g.bases[0] && !g.bases[1] && g.bases[0].speed >= 16 && g.outs < 2 && Math.random() < 0.35) {
      return { doSteal: true };
    }
  }
  return opts;
}
