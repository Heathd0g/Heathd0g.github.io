// Curated All-Time, Deadball & Negro Leagues Legend Teams with authentic Strat-O-Matic 3-column vL/vR cards!
// Each batter card has `vL` and `vR` arrays of 3 columns (dice 1, 2, 3), each column having 11 rows (dice sums 2..12).
// Each pitcher card has `vL` and `vR` arrays of 3 columns (dice 4, 5, 6), each column having 11 rows (dice sums 2..12).

function e(code, extra = {}) { return { code, ...extra }; }
function sp(code, split, altCode, altPos = null) {
  return { code, split, alt: { code: altCode, ...(altPos ? { pos: altPos } : {}) } };
}
function x(pos) { return { code: "X", pos }; }
function pkHR() { return { code: "PK_HR" }; }
function pk1B() { return { code: "PK_1B" }; }

/**
 * Parametric Strat-O-Matic Card Generator so every real legend AND imported OOTP-v2 card
 * produces authentic, balanced 3-column 2..12 probability tables with exact OOTP rating fidelity!
 *
 * Weighted 2d6 distribution over 36 outcomes per column (108 slots per 3-column split):
 *   2:1, 3:2, 4:3, 5:4, 6:5, 7:6, 8:5, 9:4, 10:3, 11:2, 12:1
 */
export function buildBatterColumns(profile) {
  // profile: { hr, d2, d3, s1, bb, k, gb, fb, pkHR, pk1B } (approximate weights out of ~108)
  const makeSplit = (p) => {
    const c1 = [
      p.hr >= 12 ? e("HR") : sp("HR", Math.min(18, Math.max(4, p.hr * 1.4 | 0)), "2B"), // 2 (1/36)
      p.d2 >= 7 ? e("2B*") : e("2B"),                                                    // 3 (2/36)
      p.hr >= 7 ? sp("HR", Math.min(17, Math.max(3, p.hr * 1.1 | 0)), "2B") : e("1B*"),  // 4 (3/36)
      p.bb >= 10 ? e("BB") : sp("1B", Math.min(16, Math.max(6, p.s1)), "GB", "SS"),      // 5 (4/36)
      p.s1 >= 14 ? e("1B*") : sp("1B*", Math.min(17, Math.max(5, p.s1)), "FB", "CF"),    // 6 (5/36)
      p.s1 >= 18 ? e("1B") : p.bb >= 14 ? e("BB") : sp("1B", Math.min(16, Math.max(4, p.s1 - 2)), "GB", "2B"), // 7 (6/36)
      p.hr >= 10 ? e("HR") : p.d2 >= 6 ? sp("2B*", 12, "1B**") : e("1B"),                // 8 (5/36)
      p.k >= 16 ? e("K") : p.bb >= 9 ? e("BB") : e("GB", { pos: "3B" }),                 // 9 (4/36)
      p.d3 >= 3 ? sp("3B", 10, "2B*") : e("GB", { pos: "1B" }),                          // 10 (3/36)
      e("FB", { pos: "LF" }),                                                            // 11 (2/36)
      p.hr >= 5 ? e("HR") : e("2B*"),                                                    // 12 (1/36)
    ];

    const c2 = [
      p.d3 >= 2 ? e("3B") : e("2B*"),                                                    // 2
      p.bb >= 8 ? e("BB") : e("HBP"),                                                    // 3
      p.hr >= 14 ? e("HR") : pkHR(),                                                     // 4 (Park HR!)
      p.k >= 14 ? e("K") : e("GB", { pos: "SS" }),                                       // 5
      p.s1 >= 13 ? e("1B**") : sp("1B", Math.min(15, Math.max(5, p.s1 - 1)), "LO", "2B"),// 6
      p.k >= 12 ? e("K") : e("GB", { pos: "2B" }),                                       // 7
      p.s1 >= 16 ? e("1B*") : pk1B(),                                                    // 8 (Park Single!)
      p.d2 >= 5 ? sp("2B", Math.min(16, p.d2 * 2), "FB", "RF") : e("FB", { pos: "CF" }), // 9
      p.bb >= 11 ? e("BB") : e("GB", { pos: "3B" }),                                     // 10
      p.k >= 10 ? e("K") : e("PO", { pos: "C" }),                                        // 11
      p.hr >= 8 ? sp("HR", 14, "2B*") : e("2B"),                                         // 12
    ];

    const c3 = [
      e("HR"),                                                                           // 2
      p.s1 >= 15 ? e("1B**") : e("1B*"),                                                 // 3
      p.bb >= 7 ? e("BB") : e("GB", { pos: "1B" }),                                      // 4
      e("FB", { pos: "RF" }),                                                            // 5
      p.k >= 11 ? e("K") : e("GB", { pos: "SS" }),                                       // 6
      p.s1 >= 19 ? e("1B*") : p.k >= 17 ? e("K") : e("GB", { pos: "2B" }),               // 7
      e("FB", { pos: "CF" }),                                                            // 8
      p.s1 >= 12 ? sp("1B", Math.min(15, p.s1 - 2), "GB", "3B") : e("GB", { pos: "3B" }),// 9
      p.hr >= 11 ? sp("HR", 12, "FB", "LF") : e("FB", { pos: "LF" }),                    // 10
      p.d2 >= 6 ? e("2B") : e("LO", { pos: "SS" }),                                      // 11
      p.bb >= 12 ? e("BB") : e("3B"),                                                    // 12
    ];
    return [c1, c2, c3];
  };

  return { vL: makeSplit(profile.vL), vR: makeSplit(profile.vR) };
}

export function buildPitcherColumns(profile) {
  // Pitcher Card columns 4, 5, 6: dominated by K, GB, FB, X-Chart range checks, plus hits/BB/HR scaled by stuff/ctl/phr/pbabip
  const makeSplit = (p) => {
    const c4 = [
      p.hr >= 6 ? e("HR") : sp("HR", Math.max(2, p.hr * 2), "FB", "LF"),                 // 2 (1/36)
      p.bb >= 6 ? e("BB") : e("K"),                                                      // 3 (2/36)
      x("SS"),                                                                           // 4 (3/36 — SS X-Chart!)
      p.k >= 12 ? e("K") : e("GB", { pos: "2B" }),                                       // 5 (4/36)
      p.h >= 12 ? sp("1B", Math.min(16, p.h), "GB", "SS") : e("GB", { pos: "SS" }),      // 6 (5/36)
      p.k >= 9 ? e("K") : e("GB", { pos: "2B" }),                                        // 7 (6/36)
      p.h >= 14 ? e("1B*") : e("FB", { pos: "CF", fatigueHit: true }),                   // 8 (5/36 — fatigue dot!)
      x("CF"),                                                                           // 9 (4/36 — CF X-Chart!)
      p.bb >= 9 ? e("BB") : e("GB", { pos: "3B" }),                                      // 10 (3/36)
      x("1B"),                                                                           // 11 (2/36)
      p.hr >= 9 ? e("HR") : e("2B"),                                                     // 12 (1/36)
    ];

    const c5 = [
      p.bb >= 5 ? e("BB") : e("PO", { pos: "C" }),                                       // 2
      x("C"),                                                                            // 3 (Catcher X-Chart!)
      p.hr >= 7 ? pkHR() : e("FB", { pos: "RF" }),                                       // 4
      p.k >= 11 ? e("K") : e("FB", { pos: "LF" }),                                       // 5
      x("2B"),                                                                           // 6 (2B X-Chart!)
      p.h >= 15 ? e("1B") : e("GB", { pos: "SS", fatigueHit: true }),                    // 7 (fatigue dot!)
      p.k >= 10 ? e("K") : e("GB", { pos: "3B" }),                                       // 8
      p.h >= 11 ? pk1B() : e("FB", { pos: "CF" }),                                       // 9
      x("RF"),                                                                           // 10 (RF X-Chart!)
      p.bb >= 8 ? e("BB") : e("GB", { pos: "1B" }),                                      // 11
      p.h >= 13 ? e("2B") : e("LO", { pos: "SS" }),                                      // 12
    ];

    const c6 = [
      p.hr >= 8 ? e("HR") : e("2B"),                                                     // 2
      x("3B"),                                                                           // 3 (3B X-Chart!)
      p.bb >= 7 ? e("BB") : e("GB", { pos: "2B" }),                                      // 4
      p.h >= 13 ? sp("1B*", Math.min(15, p.h - 1), "FB", "LF") : e("FB", { pos: "LF", fatigueHit: true }), // 5 (fatigue!)
      p.k >= 13 ? e("K") : e("GB", { pos: "SS" }),                                       // 6
      e("GB", { pos: "2B", fatigueHit: true }),                                          // 7 (fatigue!)
      x("LF"),                                                                           // 8 (LF X-Chart!)
      p.k >= 8 ? e("K") : e("FB", { pos: "RF" }),                                        // 9
      p.h >= 16 ? e("1B") : e("PO", { pos: "1B" }),                                      // 10
      p.bb >= 10 ? e("BB") : e("K"),                                                     // 11
      pkHR(),                                                                            // 12
    ];
    return [c4, c5, c6];
  };

  return { vL: makeSplit(profile.vL), vR: makeSplit(profile.vR) };
}

function mkB(id, name, pos, bats, speed, range, error, armMod, bunt, vL, vR, blurb = "") {
  return { id, name, pos, bats, speed, range, error, armMod, bunt, blurb, card: buildBatterColumns({ vL, vR }) };
}

function mkP(id, name, role, throws, staminaBF, vL, vR, blurb = "") {
  return { id, name, role, throws, staminaBF, blurb, card: buildPitcherColumns({ vL, vR }) };
}

export const CLASSIC_TEAMS = {
  yankees1927: {
    id: "yankees1927",
    name: "1927 Murderers' Row",
    short: "NYY '27",
    era: "Live Ball",
    color: "#1c2d4a",
    dh: false,
    lineup: [
      mkB("ny1", "Earle Combs", "CF", "L", 16, 2, 2, 0, 15, { hr: 3, d2: 8, d3: 4, s1: 18, bb: 10, k: 7 }, { hr: 4, d2: 9, d3: 5, s1: 20, bb: 11, k: 6 }),
      mkB("ny2", "Mark Koenig", "SS", "S", 13, 3, 4, 0, 15, { hr: 2, d2: 6, d3: 2, s1: 15, bb: 7, k: 9 }, { hr: 2, d2: 6, d3: 2, s1: 15, bb: 8, k: 9 }),
      mkB("ny3", "Babe Ruth", "RF", "L", 11, 2, 2, -2, 6, { hr: 16, d2: 7, d3: 2, s1: 16, bb: 15, k: 13 }, { hr: 20, d2: 8, d3: 2, s1: 18, bb: 17, k: 12 }),
      mkB("ny4", "Lou Gehrig", "1B", "L", 12, 2, 2, 0, 8, { hr: 14, d2: 10, d3: 3, s1: 18, bb: 14, k: 10 }, { hr: 17, d2: 11, d3: 3, s1: 20, bb: 15, k: 9 }),
      mkB("ny5", "Bob Meusel", "LF", "R", 14, 2, 3, -3, 10, { hr: 8, d2: 9, d3: 3, s1: 18, bb: 8, k: 11 }, { hr: 6, d2: 8, d3: 2, s1: 16, bb: 7, k: 12 }),
      mkB("ny6", "Tony Lazzeri", "2B", "R", 14, 2, 3, -1, 13, { hr: 10, d2: 8, d3: 2, s1: 16, bb: 11, k: 12 }, { hr: 8, d2: 7, d3: 2, s1: 15, bb: 10, k: 13 }),
      mkB("ny7", "Joe Dugan", "3B", "R", 11, 2, 2, -1, 14, { hr: 2, d2: 6, d3: 1, s1: 15, bb: 8, k: 7 }, { hr: 2, d2: 5, d3: 1, s1: 14, bb: 7, k: 8 }),
      mkB("ny8", "Pat Collins", "C", "R", 8, 3, 2, 0, 12, { hr: 4, d2: 5, d3: 1, s1: 14, bb: 13, k: 10 }, { hr: 3, d2: 5, d3: 1, s1: 13, bb: 12, k: 11 }),
      mkB("ny9", "Benny Bengough", "DH", "R", 9, 2, 2, -1, 14, { hr: 1, d2: 4, d3: 1, s1: 13, bb: 7, k: 7 }, { hr: 1, d2: 4, d3: 1, s1: 12, bb: 6, k: 8 }),
    ],
    bench: [
      mkB("nyb1", "Johnny Grabowski", "C", "R", 9, 2, 2, -1, 13, { hr: 1, d2: 5, d3: 1, s1: 15, bb: 7, k: 8 }, { hr: 1, d2: 4, d3: 1, s1: 13, bb: 6, k: 9 }),
      mkB("nyb2", "Cedric Durst", "OF", "L", 14, 2, 2, 0, 14, { hr: 1, d2: 4, d3: 1, s1: 11, bb: 7, k: 10 }, { hr: 3, d2: 6, d3: 2, s1: 16, bb: 9, k: 8 }),
      mkB("nyb3", "Ben Paschal", "OF", "R", 12, 3, 3, 0, 11, { hr: 6, d2: 7, d3: 2, s1: 18, bb: 10, k: 10 }, { hr: 4, d2: 6, d3: 1, s1: 14, bb: 9, k: 11 }),
      mkB("nyb4", "Mike Gazella", "3B", "R", 11, 2, 2, 0, 14, { hr: 2, d2: 5, d3: 1, s1: 14, bb: 9, k: 9 }, { hr: 1, d2: 4, d3: 1, s1: 12, bb: 8, k: 10 }),
    ],
    pitchers: [
      mkP("nyp1", "Waite Hoyt", "SP", "R", 29, { k: 9, bb: 6, hr: 4, h: 11 }, { k: 10, bb: 5, hr: 3, h: 10 }),
      mkP("nyp2", "Wilcy Moore", "RP", "R", 12, { k: 8, bb: 6, hr: 3, h: 10 }, { k: 9, bb: 5, hr: 2, h: 9 }),
      mkP("nyp3", "Herb Pennock", "RP", "L", 16, { k: 10, bb: 5, hr: 3, h: 10 }, { k: 8, bb: 6, hr: 5, h: 11 }),
      mkP("nyp4", "Urban Shocker", "RP", "R", 14, { k: 9, bb: 5, hr: 4, h: 11 }, { k: 10, bb: 4, hr: 4, h: 10 }),
    ],
  },

  reds1975: {
    id: "reds1975",
    name: "1975 Big Red Machine",
    short: "CIN '75",
    era: "Modern",
    color: "#b52026",
    dh: false,
    lineup: [
      mkB("cn1", "Pete Rose", "3B", "S", 14, 2, 2, 0, 15, { hr: 4, d2: 10, d3: 2, s1: 19, bb: 12, k: 6 }, { hr: 4, d2: 10, d3: 2, s1: 19, bb: 12, k: 6 }),
      mkB("cn2", "Ken Griffey Sr.", "RF", "L", 17, 2, 2, 0, 15, { hr: 3, d2: 6, d3: 2, s1: 15, bb: 8, k: 11 }, { hr: 5, d2: 8, d3: 3, s1: 19, bb: 10, k: 9 }),
      mkB("cn3", "Joe Morgan", "2B", "L", 19, 1, 1, -1, 16, { hr: 8, d2: 8, d3: 3, s1: 17, bb: 16, k: 9 }, { hr: 11, d2: 9, d3: 3, s1: 19, bb: 17, k: 8 }),
      mkB("cn4", "Johnny Bench", "C", "R", 11, 1, 1, -3, 8, { hr: 15, d2: 8, d3: 1, s1: 16, bb: 12, k: 13 }, { hr: 12, d2: 7, d3: 1, s1: 14, bb: 11, k: 14 }),
      mkB("cn5", "Tony Perez", "1B", "R", 10, 2, 2, 0, 9, { hr: 13, d2: 8, d3: 1, s1: 17, bb: 9, k: 13 }, { hr: 10, d2: 7, d3: 1, s1: 15, bb: 8, k: 14 }),
      mkB("cn6", "George Foster", "LF", "R", 13, 2, 2, -1, 9, { hr: 14, d2: 8, d3: 2, s1: 17, bb: 9, k: 14 }, { hr: 12, d2: 7, d3: 1, s1: 15, bb: 8, k: 14 }),
      mkB("cn7", "Dave Concepcion", "SS", "R", 17, 1, 2, -2, 16, { hr: 4, d2: 7, d3: 2, s1: 16, bb: 8, k: 10 }, { hr: 3, d2: 6, d3: 1, s1: 14, bb: 7, k: 11 }),
      mkB("cn8", "Cesar Geronimo", "CF", "L", 15, 1, 1, -3, 15, { hr: 2, d2: 5, d3: 1, s1: 12, bb: 7, k: 14 }, { hr: 4, d2: 7, d3: 2, s1: 15, bb: 9, k: 12 }),
      mkB("cn9", "Dan Driessen", "DH", "L", 14, 3, 3, 0, 12, { hr: 3, d2: 6, d3: 1, s1: 13, bb: 9, k: 12 }, { hr: 7, d2: 8, d3: 2, s1: 17, bb: 11, k: 10 }),
    ],
    bench: [
      mkB("cnb1", "Ed Armbrister", "OF", "R", 17, 2, 2, -1, 15, { hr: 4, d2: 6, d3: 2, s1: 15, bb: 8, k: 13 }, { hr: 2, d2: 4, d3: 1, s1: 12, bb: 7, k: 14 }),
      mkB("cnb2", "Merv Rettenmund", "OF", "R", 14, 2, 2, 0, 14, { hr: 5, d2: 7, d3: 1, s1: 16, bb: 13, k: 10 }, { hr: 3, d2: 5, d3: 1, s1: 13, bb: 11, k: 11 }),
      mkB("cnb3", "Bill Plummer", "C", "R", 8, 2, 2, -1, 13, { hr: 3, d2: 4, d3: 1, s1: 12, bb: 9, k: 14 }, { hr: 2, d2: 4, d3: 1, s1: 11, bb: 8, k: 15 }),
      mkB("cnb4", "Doug Flynn", "2B", "R", 13, 1, 2, -1, 15, { hr: 1, d2: 4, d3: 1, s1: 14, bb: 6, k: 10 }, { hr: 1, d2: 4, d3: 1, s1: 12, bb: 5, k: 11 }),
    ],
    pitchers: [
      mkP("cnp1", "Don Gullett", "SP", "L", 26, { k: 13, bb: 7, hr: 4, h: 10 }, { k: 11, bb: 8, hr: 5, h: 11 }),
      mkP("cnp2", "Rawly Eastwick", "RP", "R", 10, { k: 12, bb: 6, hr: 4, h: 10 }, { k: 13, bb: 5, hr: 3, h: 9 }),
      mkP("cnp3", "Will McEnaney", "RP", "L", 10, { k: 12, bb: 5, hr: 3, h: 10 }, { k: 9, bb: 7, hr: 5, h: 12 }),
      mkP("cnp4", "Pedro Borbon", "RP", "R", 12, { k: 8, bb: 5, hr: 5, h: 12 }, { k: 10, bb: 4, hr: 4, h: 11 }),
    ],
  },

  negroLeagues: {
    id: "negroLeagues",
    name: "Negro Leagues Legends",
    short: "NLL",
    era: "Negro Leagues",
    color: "#22533e",
    dh: true,
    lineup: [
      mkB("nl1", "Cool Papa Bell", "CF", "S", 20, 1, 2, -1, 17, { hr: 3, d2: 8, d3: 5, s1: 20, bb: 11, k: 7 }, { hr: 3, d2: 8, d3: 5, s1: 20, bb: 11, k: 7 }),
      mkB("nl2", "Pop Lloyd", "SS", "L", 15, 1, 2, -1, 15, { hr: 4, d2: 8, d3: 3, s1: 18, bb: 11, k: 7 }, { hr: 5, d2: 9, d3: 4, s1: 20, bb: 12, k: 6 }),
      mkB("nl3", "Oscar Charleston", "1B", "L", 17, 1, 2, -1, 12, { hr: 13, d2: 9, d3: 3, s1: 19, bb: 13, k: 9 }, { hr: 16, d2: 10, d3: 4, s1: 21, bb: 14, k: 8 }),
      mkB("nl4", "Josh Gibson", "C", "R", 11, 2, 2, -2, 6, { hr: 20, d2: 9, d3: 2, s1: 19, bb: 13, k: 10 }, { hr: 18, d2: 8, d3: 2, s1: 18, bb: 12, k: 11 }),
      mkB("nl5", "Turkey Stearnes", "LF", "L", 17, 1, 2, -1, 12, { hr: 12, d2: 8, d3: 4, s1: 17, bb: 11, k: 10 }, { hr: 15, d2: 9, d3: 5, s1: 19, bb: 12, k: 9 }),
      mkB("nl6", "Cristobal Torriente", "RF", "L", 15, 2, 2, -2, 11, { hr: 9, d2: 8, d3: 3, s1: 18, bb: 10, k: 9 }, { hr: 12, d2: 9, d3: 3, s1: 19, bb: 11, k: 8 }),
      mkB("nl7", "Buck Leonard", "DH", "L", 11, 2, 2, 0, 10, { hr: 11, d2: 8, d3: 2, s1: 17, bb: 14, k: 9 }, { hr: 14, d2: 9, d3: 2, s1: 19, bb: 15, k: 8 }),
      mkB("nl8", "Judy Johnson", "3B", "R", 13, 1, 1, -2, 15, { hr: 4, d2: 8, d3: 2, s1: 18, bb: 9, k: 8 }, { hr: 3, d2: 7, d3: 2, s1: 16, bb: 8, k: 9 }),
      mkB("nl9", "Bingo DeMoss", "2B", "R", 16, 1, 2, -1, 17, { hr: 2, d2: 6, d3: 2, s1: 16, bb: 10, k: 8 }, { hr: 2, d2: 5, d3: 2, s1: 14, bb: 9, k: 9 }),
    ],
    bench: [
      mkB("nlb1", "Biz Mackey", "C", "S", 11, 1, 1, -3, 13, { hr: 7, d2: 8, d3: 2, s1: 18, bb: 11, k: 8 }, { hr: 7, d2: 8, d3: 2, s1: 18, bb: 11, k: 8 }),
      mkB("nlb2", "Mule Suttles", "1B", "R", 11, 3, 3, 0, 7, { hr: 18, d2: 8, d3: 2, s1: 16, bb: 11, k: 15 }, { hr: 15, d2: 7, d3: 2, s1: 15, bb: 10, k: 16 }),
      mkB("nlb3", "Willie Wells", "SS", "R", 15, 1, 1, -2, 15, { hr: 9, d2: 8, d3: 2, s1: 18, bb: 11, k: 8 }, { hr: 8, d2: 7, d3: 2, s1: 17, bb: 10, k: 9 }),
    ],
    pitchers: [
      mkP("nlp1", "Satchel Paige", "SP", "R", 28, { k: 15, bb: 4, hr: 3, h: 9 }, { k: 16, bb: 3, hr: 2, h: 8 }),
      mkP("nlp2", "Smokey Joe Williams", "RP", "R", 14, { k: 15, bb: 5, hr: 3, h: 9 }, { k: 16, bb: 4, hr: 3, h: 9 }),
      mkP("nlp3", "Bullet Rogan", "RP", "R", 14, { k: 13, bb: 6, hr: 3, h: 10 }, { k: 14, bb: 5, hr: 3, h: 9 }),
      mkP("nlp4", "Slim Jones", "RP", "L", 12, { k: 14, bb: 6, hr: 3, h: 9 }, { k: 12, bb: 7, hr: 4, h: 11 }),
    ],
  },

  deadball1908: {
    id: "deadball1908",
    name: "1908 Deadball Legends",
    short: "DBL '08",
    era: "Deadball",
    color: "#6b4226",
    dh: false,
    lineup: [
      mkB("db1", "Billy Hamilton", "CF", "L", 20, 2, 2, 1, 17, { hr: 2, d2: 7, d3: 3, s1: 19, bb: 16, k: 8 }, { hr: 3, d2: 8, d3: 4, s1: 21, bb: 17, k: 7 }),
      mkB("db2", "Johnny Evers", "2B", "L", 16, 1, 2, 0, 17, { hr: 1, d2: 6, d3: 2, s1: 15, bb: 13, k: 7 }, { hr: 2, d2: 7, d3: 2, s1: 18, bb: 15, k: 6 }),
      mkB("db3", "Honus Wagner", "SS", "R", 18, 1, 2, -2, 14, { hr: 8, d2: 11, d3: 5, s1: 21, bb: 12, k: 7 }, { hr: 7, d2: 10, d3: 4, s1: 20, bb: 11, k: 8 }),
      mkB("db4", "Ed Delahanty", "LF", "R", 15, 2, 3, 0, 11, { hr: 9, d2: 10, d3: 4, s1: 20, bb: 11, k: 8 }, { hr: 8, d2: 9, d3: 4, s1: 19, bb: 10, k: 9 }),
      mkB("db5", "Ty Cobb", "RF", "L", 20, 2, 3, -1, 17, { hr: 5, d2: 10, d3: 5, s1: 21, bb: 11, k: 7 }, { hr: 6, d2: 11, d3: 6, s1: 22, bb: 12, k: 6 }),
      mkB("db6", "Frank Chance", "1B", "R", 17, 2, 2, 0, 15, { hr: 3, d2: 7, d3: 2, s1: 18, bb: 13, k: 8 }, { hr: 2, d2: 6, d3: 2, s1: 16, bb: 12, k: 9 }),
      mkB("db7", "Home Run Baker", "3B", "L", 15, 2, 2, -1, 14, { hr: 7, d2: 8, d3: 3, s1: 16, bb: 9, k: 9 }, { hr: 10, d2: 9, d3: 4, s1: 19, bb: 11, k: 8 }),
      mkB("db8", "Roger Bresnahan", "C", "R", 15, 2, 2, -2, 15, { hr: 3, d2: 7, d3: 2, s1: 16, bb: 15, k: 9 }, { hr: 2, d2: 6, d3: 2, s1: 15, bb: 14, k: 10 }),
      mkB("db9", "Joe Tinker", "DH", "R", 15, 1, 2, -2, 16, { hr: 3, d2: 7, d3: 3, s1: 16, bb: 7, k: 8 }, { hr: 2, d2: 6, d3: 2, s1: 14, bb: 6, k: 9 }),
    ],
    bench: [
      mkB("dbb1", "King Kelly", "C", "R", 16, 3, 3, -1, 14, { hr: 5, d2: 8, d3: 3, s1: 18, bb: 11, k: 9 }, { hr: 4, d2: 7, d3: 2, s1: 16, bb: 10, k: 10 }),
      mkB("dbb2", "Nap Lajoie", "2B", "R", 14, 1, 2, -1, 13, { hr: 6, d2: 11, d3: 3, s1: 20, bb: 9, k: 6 }, { hr: 5, d2: 10, d3: 3, s1: 19, bb: 8, k: 7 }),
      mkB("dbb3", "Roy Thomas", "CF", "L", 16, 2, 2, 0, 17, { hr: 1, d2: 4, d3: 1, s1: 15, bb: 16, k: 7 }, { hr: 1, d2: 5, d3: 2, s1: 18, bb: 17, k: 6 }),
    ],
    pitchers: [
      mkP("dbp1", "Mordecai Brown", "SP", "R", 31, { k: 10, bb: 4, hr: 2, h: 9 }, { k: 11, bb: 3, hr: 2, h: 8 }),
      mkP("dbp2", "Christy Mathewson", "RP", "R", 18, { k: 11, bb: 3, hr: 2, h: 9 }, { k: 12, bb: 3, hr: 2, h: 9 }),
      mkP("dbp3", "Eddie Plank", "RP", "L", 16, { k: 11, bb: 5, hr: 2, h: 9 }, { k: 9, bb: 5, hr: 3, h: 10 }),
      mkP("dbp4", "Ed Reulbach", "RP", "R", 14, { k: 10, bb: 6, hr: 2, h: 10 }, { k: 11, bb: 5, hr: 2, h: 9 }),
    ],
  },

  dodgers1955: {
    id: "dodgers1955",
    name: "1955 Brooklyn Dodgers",
    short: "BKN '55",
    era: "Golden Age",
    color: "#144b96",
    dh: false,
    lineup: [
      mkB("bk1", "Jim Gilliam", "2B", "S", 16, 2, 2, 0, 16, { hr: 3, d2: 7, d3: 3, s1: 15, bb: 14, k: 7 }, { hr: 3, d2: 7, d3: 3, s1: 15, bb: 14, k: 7 }),
      mkB("bk2", "Pee Wee Reese", "SS", "R", 15, 1, 2, -1, 16, { hr: 5, d2: 7, d3: 2, s1: 17, bb: 13, k: 9 }, { hr: 4, d2: 6, d3: 2, s1: 15, bb: 12, k: 10 }),
      mkB("bk3", "Duke Snider", "CF", "L", 15, 1, 2, -2, 10, { hr: 14, d2: 8, d3: 2, s1: 16, bb: 13, k: 14 }, { hr: 18, d2: 9, d3: 3, s1: 18, bb: 16, k: 12 }),
      mkB("bk4", "Roy Campanella", "C", "R", 10, 1, 1, -3, 8, { hr: 17, d2: 7, d3: 1, s1: 19, bb: 11, k: 9 }, { hr: 14, d2: 6, d3: 1, s1: 17, bb: 10, k: 10 }),
      mkB("bk5", "Carl Furillo", "RF", "R", 13, 2, 2, -3, 13, { hr: 13, d2: 7, d3: 2, s1: 19, bb: 9, k: 9 }, { hr: 11, d2: 6, d3: 1, s1: 17, bb: 8, k: 10 }),
      mkB("bk6", "Gil Hodges", "1B", "R", 11, 1, 1, -1, 10, { hr: 15, d2: 7, d3: 1, s1: 17, bb: 12, k: 13 }, { hr: 12, d2: 6, d3: 1, s1: 15, bb: 11, k: 14 }),
      mkB("bk7", "Jackie Robinson", "3B", "R", 18, 2, 2, -1, 16, { hr: 6, d2: 7, d3: 2, s1: 17, bb: 15, k: 6 }, { hr: 5, d2: 6, d3: 2, s1: 15, bb: 14, k: 7 }),
      mkB("bk8", "Sandy Amoros", "LF", "L", 17, 2, 2, -1, 13, { hr: 4, d2: 5, d3: 2, s1: 12, bb: 9, k: 14 }, { hr: 8, d2: 7, d3: 3, s1: 16, bb: 13, k: 12 }),
      mkB("bk9", "Don Hoak", "DH", "R", 14, 2, 3, -1, 13, { hr: 5, d2: 7, d3: 2, s1: 16, bb: 10, k: 11 }, { hr: 3, d2: 6, d3: 2, s1: 14, bb: 9, k: 12 }),
    ],
    bench: [
      mkB("bkb1", "George Shuba", "OF", "L", 11, 3, 2, 0, 12, { hr: 4, d2: 5, d3: 1, s1: 12, bb: 9, k: 11 }, { hr: 9, d2: 7, d3: 1, s1: 17, bb: 12, k: 9 }),
      mkB("bkb2", "Rube Walker", "C", "L", 7, 3, 2, -1, 12, { hr: 2, d2: 4, d3: 1, s1: 11, bb: 7, k: 11 }, { hr: 5, d2: 6, d3: 1, s1: 15, bb: 10, k: 9 }),
      mkB("bkb3", "Don Zimmer", "SS", "R", 14, 2, 3, -1, 13, { hr: 10, d2: 6, d3: 1, s1: 14, bb: 7, k: 15 }, { hr: 7, d2: 5, d3: 1, s1: 12, bb: 6, k: 16 }),
      mkB("bkb4", "Frank Kellert", "1B", "R", 8, 3, 2, 0, 10, { hr: 10, d2: 7, d3: 1, s1: 18, bb: 11, k: 10 }, { hr: 6, d2: 5, d3: 1, s1: 14, bb: 9, k: 11 }),
    ],
    pitchers: [
      mkP("bkp1", "Don Newcombe", "SP", "R", 29, { k: 11, bb: 4, hr: 5, h: 10 }, { k: 12, bb: 3, hr: 4, h: 9 }),
      mkP("bkp2", "Johnny Podres", "RP", "L", 16, { k: 12, bb: 6, hr: 4, h: 10 }, { k: 10, bb: 7, hr: 5, h: 12 }),
      mkP("bkp3", "Clem Labine", "RP", "R", 12, { k: 10, bb: 6, hr: 3, h: 10 }, { k: 11, bb: 5, hr: 3, h: 9 }),
      mkP("bkp4", "Don Bessent", "RP", "R", 11, { k: 11, bb: 7, hr: 4, h: 10 }, { k: 12, bb: 6, hr: 3, h: 9 }),
    ],
  },

  yankees1961: {
    id: "yankees1961",
    name: "1961 M&M Boys Yankees",
    short: "NYY '61",
    era: "Golden Age",
    color: "#16243e",
    dh: false,
    lineup: [
      mkB("y61_1", "Bobby Richardson", "2B", "R", 15, 1, 1, -1, 17, { hr: 2, d2: 6, d3: 2, s1: 16, bb: 6, k: 5 }, { hr: 2, d2: 5, d3: 2, s1: 15, bb: 5, k: 6 }),
      mkB("y61_2", "Tony Kubek", "SS", "L", 14, 2, 2, -1, 15, { hr: 3, d2: 6, d3: 2, s1: 14, bb: 6, k: 11 }, { hr: 5, d2: 8, d3: 2, s1: 17, bb: 7, k: 9 }),
      mkB("y61_3", "Roger Maris", "RF", "L", 14, 1, 1, -2, 9, { hr: 15, d2: 5, d3: 1, s1: 13, bb: 12, k: 12 }, { hr: 20, d2: 6, d3: 2, s1: 15, bb: 14, k: 10 }),
      mkB("y61_4", "Mickey Mantle", "CF", "S", 18, 2, 2, -2, 12, { hr: 19, d2: 6, d3: 2, s1: 17, bb: 17, k: 15 }, { hr: 19, d2: 6, d3: 2, s1: 17, bb: 17, k: 15 }),
      mkB("y61_5", "Elston Howard", "C", "R", 9, 1, 1, -3, 9, { hr: 14, d2: 7, d3: 2, s1: 20, bb: 8, k: 11 }, { hr: 11, d2: 6, d3: 1, s1: 18, bb: 7, k: 12 }),
      mkB("y61_6", "Yogi Berra", "LF", "L", 10, 2, 1, -1, 10, { hr: 9, d2: 5, d3: 1, s1: 14, bb: 8, k: 7 }, { hr: 14, d2: 6, d3: 1, s1: 16, bb: 10, k: 6 }),
      mkB("y61_7", "Bill Skowron", "1B", "R", 10, 2, 2, 0, 9, { hr: 15, d2: 7, d3: 1, s1: 16, bb: 8, k: 13 }, { hr: 12, d2: 6, d3: 1, s1: 14, bb: 7, k: 14 }),
      mkB("y61_8", "Clete Boyer", "3B", "R", 13, 1, 1, -3, 14, { hr: 7, d2: 6, d3: 2, s1: 14, bb: 11, k: 14 }, { hr: 5, d2: 5, d3: 1, s1: 12, bb: 10, k: 15 }),
      mkB("y61_9", "Johnny Blanchard", "DH", "L", 8, 3, 2, -1, 8, { hr: 10, d2: 5, d3: 1, s1: 14, bb: 10, k: 10 }, { hr: 17, d2: 7, d3: 1, s1: 17, bb: 12, k: 9 }),
    ],
    bench: [
      mkB("y61b1", "Hector Lopez", "OF", "R", 12, 4, 4, 0, 12, { hr: 6, d2: 6, d3: 1, s1: 15, bb: 9, k: 14 }, { hr: 4, d2: 5, d3: 1, s1: 13, bb: 8, k: 15 }),
      mkB("y61b2", "Bob Cerv", "OF", "R", 9, 4, 3, 0, 8, { hr: 11, d2: 6, d3: 1, s1: 16, bb: 10, k: 14 }, { hr: 8, d2: 5, d3: 1, s1: 14, bb: 9, k: 15 }),
      mkB("y61b3", "Billy Gardner", "2B", "R", 13, 2, 2, 0, 15, { hr: 3, d2: 6, d3: 1, s1: 14, bb: 7, k: 11 }, { hr: 2, d2: 5, d3: 1, s1: 12, bb: 6, k: 12 }),
    ],
    pitchers: [
      mkP("y61p1", "Whitey Ford", "SP", "L", 28, { k: 13, bb: 6, hr: 4, h: 10 }, { k: 11, bb: 7, hr: 5, h: 11 }),
      mkP("y61p2", "Luis Arroyo", "RP", "L", 11, { k: 13, bb: 6, hr: 3, h: 9 }, { k: 11, bb: 7, hr: 4, h: 10 }),
      mkP("y61p3", "Ralph Terry", "RP", "R", 15, { k: 10, bb: 5, hr: 6, h: 10 }, { k: 11, bb: 4, hr: 5, h: 9 }),
      mkP("y61p4", "Bill Stafford", "RP", "R", 14, { k: 11, bb: 6, hr: 4, h: 10 }, { k: 12, bb: 5, hr: 4, h: 9 }),
    ],
  },

  cardinals1968: {
    id: "cardinals1968",
    name: "1968 St. Louis Cardinals",
    short: "STL '68",
    era: "Pitching Era",
    color: "#b71c2b",
    dh: false,
    lineup: [
      mkB("sl1", "Lou Brock", "LF", "L", 20, 3, 4, 1, 15, { hr: 3, d2: 9, d3: 4, s1: 15, bb: 7, k: 15 }, { hr: 5, d2: 11, d3: 5, s1: 18, bb: 8, k: 13 }),
      mkB("sl2", "Curt Flood", "CF", "R", 16, 1, 1, -2, 16, { hr: 4, d2: 7, d3: 2, s1: 20, bb: 8, k: 8 }, { hr: 3, d2: 6, d3: 1, s1: 18, bb: 7, k: 9 }),
      mkB("sl3", "Roger Maris", "RF", "L", 13, 1, 1, -2, 11, { hr: 3, d2: 5, d3: 1, s1: 12, bb: 9, k: 12 }, { hr: 6, d2: 8, d3: 2, s1: 16, bb: 11, k: 10 }),
      mkB("sl4", "Orlando Cepeda", "1B", "R", 11, 2, 2, 0, 8, { hr: 11, d2: 7, d3: 1, s1: 16, bb: 9, k: 13 }, { hr: 9, d2: 6, d3: 1, s1: 14, bb: 8, k: 14 }),
      mkB("sl5", "Tim McCarver", "C", "L", 13, 2, 2, -1, 13, { hr: 3, d2: 5, d3: 1, s1: 13, bb: 8, k: 8 }, { hr: 5, d2: 7, d3: 2, s1: 17, bb: 10, k: 7 }),
      mkB("sl6", "Mike Shannon", "3B", "R", 12, 2, 2, -2, 12, { hr: 10, d2: 8, d3: 1, s1: 16, bb: 10, k: 14 }, { hr: 8, d2: 7, d3: 1, s1: 14, bb: 9, k: 15 }),
      mkB("sl7", "Julian Javier", "2B", "R", 16, 1, 2, -1, 15, { hr: 4, d2: 7, d3: 2, s1: 17, bb: 7, k: 12 }, { hr: 3, d2: 6, d3: 2, s1: 15, bb: 6, k: 13 }),
      mkB("sl8", "Dal Maxvill", "SS", "R", 13, 1, 1, -2, 17, { hr: 1, d2: 4, d3: 2, s1: 14, bb: 10, k: 12 }, { hr: 1, d2: 4, d3: 1, s1: 13, bb: 9, k: 13 }),
      mkB("sl9", "Bobby Tolan", "DH", "L", 17, 2, 2, 0, 14, { hr: 3, d2: 5, d3: 2, s1: 12, bb: 7, k: 12 }, { hr: 6, d2: 7, d3: 3, s1: 16, bb: 9, k: 10 }),
    ],
    bench: [
      mkB("slb1", "Phil Gagliano", "2B", "R", 11, 3, 2, 0, 14, { hr: 2, d2: 6, d3: 1, s1: 15, bb: 11, k: 10 }, { hr: 1, d2: 5, d3: 1, s1: 13, bb: 10, k: 11 }),
      mkB("slb2", "Johnny Edwards", "C", "L", 8, 2, 1, -2, 13, { hr: 2, d2: 4, d3: 1, s1: 11, bb: 8, k: 11 }, { hr: 4, d2: 6, d3: 1, s1: 15, bb: 10, k: 9 }),
      mkB("slb3", "Ron Davis", "OF", "R", 15, 2, 2, -1, 14, { hr: 3, d2: 5, d3: 2, s1: 14, bb: 7, k: 14 }, { hr: 2, d2: 4, d3: 1, s1: 12, bb: 6, k: 15 }),
    ],
    pitchers: [
      mkP("slp1", "Bob Gibson", "SP", "R", 32, { k: 16, bb: 4, hr: 2, h: 7 }, { k: 17, bb: 3, hr: 2, h: 7 }),
      mkP("slp2", "Steve Carlton", "RP", "L", 16, { k: 14, bb: 6, hr: 3, h: 9 }, { k: 12, bb: 7, hr: 4, h: 11 }),
      mkP("slp3", "Joe Hoerner", "RP", "L", 10, { k: 14, bb: 5, hr: 2, h: 8 }, { k: 11, bb: 6, hr: 3, h: 10 }),
      mkP("slp4", "Nelson Briles", "RP", "R", 14, { k: 10, bb: 5, hr: 4, h: 10 }, { k: 11, bb: 4, hr: 3, h: 9 }),
    ],
  },

  tigers1984: {
    id: "tigers1984",
    name: "1984 Detroit Tigers",
    short: "DET '84",
    era: "1980s",
    color: "#1b2e47",
    dh: true,
    lineup: [
      mkB("dt1", "Lou Whitaker", "2B", "L", 15, 1, 1, -1, 16, { hr: 5, d2: 6, d3: 1, s1: 15, bb: 10, k: 11 }, { hr: 9, d2: 8, d3: 2, s1: 18, bb: 13, k: 9 }),
      mkB("dt2", "Alan Trammell", "SS", "R", 16, 1, 1, -2, 16, { hr: 9, d2: 9, d3: 2, s1: 20, bb: 12, k: 9 }, { hr: 7, d2: 8, d3: 2, s1: 18, bb: 11, k: 10 }),
      mkB("dt3", "Kirk Gibson", "RF", "L", 19, 2, 3, -1, 11, { hr: 11, d2: 7, d3: 3, s1: 14, bb: 10, k: 16 }, { hr: 15, d2: 8, d3: 4, s1: 17, bb: 13, k: 14 }),
      mkB("dt4", "Lance Parrish", "C", "R", 9, 1, 1, -3, 7, { hr: 16, d2: 6, d3: 1, s1: 14, bb: 9, k: 15 }, { hr: 14, d2: 5, d3: 1, s1: 12, bb: 8, k: 16 }),
      mkB("dt5", "Darrell Evans", "DH", "L", 9, 3, 2, 0, 8, { hr: 7, d2: 5, d3: 1, s1: 11, bb: 13, k: 13 }, { hr: 12, d2: 7, d3: 1, s1: 14, bb: 16, k: 11 }),
      mkB("dt6", "Chet Lemon", "CF", "R", 14, 1, 1, -2, 12, { hr: 12, d2: 9, d3: 2, s1: 18, bb: 12, k: 13 }, { hr: 10, d2: 8, d3: 2, s1: 16, bb: 11, k: 14 }),
      mkB("dt7", "Larry Herndon", "LF", "R", 15, 2, 2, -2, 11, { hr: 8, d2: 7, d3: 2, s1: 18, bb: 9, k: 14 }, { hr: 5, d2: 6, d3: 2, s1: 15, bb: 8, k: 15 }),
      mkB("dt8", "Dave Bergman", "1B", "L", 13, 1, 1, 0, 14, { hr: 3, d2: 5, d3: 1, s1: 13, bb: 10, k: 10 }, { hr: 7, d2: 7, d3: 2, s1: 17, bb: 13, k: 8 }),
      mkB("dt9", "Tom Brookens", "3B", "R", 14, 2, 2, -2, 14, { hr: 5, d2: 6, d3: 2, s1: 15, bb: 8, k: 12 }, { hr: 3, d2: 5, d3: 2, s1: 13, bb: 7, k: 13 }),
    ],
    bench: [
      mkB("dtb1", "Ruppert Jones", "OF", "L", 16, 2, 2, -1, 12, { hr: 5, d2: 6, d3: 1, s1: 13, bb: 10, k: 15 }, { hr: 11, d2: 8, d3: 2, s1: 16, bb: 12, k: 13 }),
      mkB("dtb2", "Barbaro Garbey", "1B", "R", 13, 3, 3, 0, 12, { hr: 6, d2: 8, d3: 1, s1: 19, bb: 6, k: 10 }, { hr: 4, d2: 6, d3: 1, s1: 16, bb: 5, k: 11 }),
      mkB("dtb3", "Johnny Grubb", "OF", "L", 11, 3, 2, 0, 12, { hr: 4, d2: 5, d3: 1, s1: 12, bb: 10, k: 12 }, { hr: 9, d2: 7, d3: 1, s1: 16, bb: 15, k: 10 }),
      mkB("dtb4", "Marty Castillo", "C", "R", 10, 2, 2, -1, 13, { hr: 6, d2: 5, d3: 1, s1: 14, bb: 8, k: 14 }, { hr: 4, d2: 4, d3: 1, s1: 12, bb: 7, k: 15 }),
    ],
    pitchers: [
      mkP("dtp1", "Jack Morris", "SP", "R", 29, { k: 12, bb: 7, hr: 4, h: 10 }, { k: 13, bb: 6, hr: 4, h: 9 }),
      mkP("dtp2", "Willie Hernandez", "RP", "L", 11, { k: 14, bb: 4, hr: 2, h: 8 }, { k: 12, bb: 5, hr: 3, h: 9 }),
      mkP("dtp3", "Aurelio Lopez", "RP", "R", 11, { k: 13, bb: 6, hr: 4, h: 9 }, { k: 14, bb: 5, hr: 3, h: 8 }),
      mkP("dtp4", "Dan Petry", "RP", "R", 15, { k: 11, bb: 6, hr: 4, h: 10 }, { k: 12, bb: 5, hr: 4, h: 10 }),
    ],
  },

  mets1986: {
    id: "mets1986",
    name: "1986 New York Mets",
    short: "NYM '86",
    era: "1980s",
    color: "#003087",
    dh: false,
    lineup: [
      mkB("mt1", "Lenny Dykstra", "CF", "L", 19, 2, 2, 0, 15, { hr: 3, d2: 6, d3: 2, s1: 14, bb: 11, k: 12 }, { hr: 6, d2: 9, d3: 3, s1: 19, bb: 14, k: 10 }),
      mkB("mt2", "Wally Backman", "2B", "S", 16, 2, 2, 0, 17, { hr: 1, d2: 6, d3: 2, s1: 19, bb: 10, k: 8 }, { hr: 1, d2: 7, d3: 2, s1: 19, bb: 11, k: 8 }),
      mkB("mt3", "Keith Hernandez", "1B", "L", 11, 1, 1, -2, 13, { hr: 5, d2: 8, d3: 1, s1: 18, bb: 14, k: 10 }, { hr: 8, d2: 10, d3: 1, s1: 20, bb: 16, k: 9 }),
      mkB("mt4", "Gary Carter", "C", "R", 8, 1, 1, -2, 8, { hr: 14, d2: 6, d3: 1, s1: 16, bb: 12, k: 11 }, { hr: 11, d2: 5, d3: 1, s1: 14, bb: 11, k: 12 }),
      mkB("mt5", "Darryl Strawberry", "RF", "L", 18, 2, 2, -2, 8, { hr: 11, d2: 6, d3: 2, s1: 13, bb: 12, k: 17 }, { hr: 17, d2: 8, d3: 3, s1: 16, bb: 15, k: 15 }),
      mkB("mt6", "Ray Knight", "3B", "R", 10, 2, 2, -1, 12, { hr: 8, d2: 8, d3: 1, s1: 19, bb: 9, k: 10 }, { hr: 6, d2: 7, d3: 1, s1: 17, bb: 8, k: 11 }),
      mkB("mt7", "Mookie Wilson", "LF", "S", 19, 2, 2, 0, 15, { hr: 6, d2: 7, d3: 3, s1: 18, bb: 8, k: 13 }, { hr: 5, d2: 7, d3: 3, s1: 17, bb: 8, k: 13 }),
      mkB("mt8", "Rafael Santana", "SS", "R", 12, 2, 2, -1, 16, { hr: 1, d2: 4, d3: 1, s1: 14, bb: 8, k: 10 }, { hr: 1, d2: 4, d3: 1, s1: 13, bb: 7, k: 11 }),
      mkB("mt9", "Kevin Mitchell", "DH", "R", 13, 3, 3, -1, 10, { hr: 12, d2: 9, d3: 2, s1: 18, bb: 10, k: 14 }, { hr: 9, d2: 7, d3: 1, s1: 16, bb: 9, k: 15 }),
    ],
    bench: [
      mkB("mtb1", "Howard Johnson", "3B", "S", 16, 3, 3, -1, 12, { hr: 10, d2: 7, d3: 1, s1: 14, bb: 12, k: 15 }, { hr: 10, d2: 7, d3: 1, s1: 14, bb: 12, k: 15 }),
      mkB("mtb2", "Tim Teufel", "2B", "R", 11, 3, 2, 0, 13, { hr: 7, d2: 8, d3: 1, s1: 16, bb: 13, k: 12 }, { hr: 4, d2: 6, d3: 1, s1: 13, bb: 11, k: 13 }),
      mkB("mtb3", "Danny Heep", "OF", "L", 10, 3, 2, 0, 12, { hr: 3, d2: 5, d3: 1, s1: 13, bb: 9, k: 9 }, { hr: 6, d2: 7, d3: 2, s1: 18, bb: 12, k: 8 }),
      mkB("mtb4", "Lee Mazzilli", "1B", "S", 14, 3, 2, 0, 14, { hr: 5, d2: 6, d3: 1, s1: 15, bb: 15, k: 11 }, { hr: 5, d2: 6, d3: 1, s1: 15, bb: 15, k: 11 }),
    ],
    pitchers: [
      mkP("mtp1", "Dwight Gooden", "SP", "R", 29, { k: 14, bb: 6, hr: 3, h: 9 }, { k: 15, bb: 5, hr: 3, h: 9 }),
      mkP("mtp2", "Jesse Orosco", "RP", "L", 10, { k: 15, bb: 6, hr: 3, h: 8 }, { k: 12, bb: 8, hr: 5, h: 11 }),
      mkP("mtp3", "Roger McDowell", "RP", "R", 12, { k: 10, bb: 6, hr: 2, h: 10 }, { k: 11, bb: 5, hr: 2, h: 9 }),
      mkP("mtp4", "Ron Darling", "RP", "R", 16, { k: 13, bb: 7, hr: 4, h: 10 }, { k: 14, bb: 6, hr: 3, h: 9 }),
    ],
  },

  yankees1998: {
    id: "yankees1998",
    name: "1998 New York Yankees",
    short: "NYY '98",
    era: "1990s",
    color: "#132448",
    dh: true,
    lineup: [
      mkB("y98_1", "Chuck Knoblauch", "2B", "R", 18, 2, 2, 0, 16, { hr: 9, d2: 7, d3: 2, s1: 16, bb: 13, k: 10 }, { hr: 7, d2: 6, d3: 2, s1: 15, bb: 12, k: 11 }),
      mkB("y98_2", "Derek Jeter", "SS", "R", 17, 2, 2, -2, 16, { hr: 11, d2: 8, d3: 3, s1: 20, bb: 11, k: 12 }, { hr: 9, d2: 7, d3: 2, s1: 19, bb: 10, k: 13 }),
      mkB("y98_3", "Paul O'Neill", "RF", "L", 14, 2, 1, -2, 10, { hr: 8, d2: 8, d3: 1, s1: 17, bb: 10, k: 11 }, { hr: 13, d2: 10, d3: 1, s1: 20, bb: 12, k: 9 }),
      mkB("y98_4", "Bernie Williams", "CF", "S", 16, 1, 1, 0, 12, { hr: 13, d2: 8, d3: 2, s1: 20, bb: 14, k: 11 }, { hr: 13, d2: 8, d3: 2, s1: 20, bb: 14, k: 11 }),
      mkB("y98_5", "Tino Martinez", "1B", "L", 9, 1, 1, 0, 8, { hr: 10, d2: 7, d3: 1, s1: 14, bb: 10, k: 12 }, { hr: 15, d2: 9, d3: 1, s1: 17, bb: 12, k: 11 }),
      mkB("y98_6", "Darryl Strawberry", "DH", "L", 13, 3, 3, -1, 7, { hr: 12, d2: 5, d3: 1, s1: 12, bb: 12, k: 17 }, { hr: 18, d2: 7, d3: 1, s1: 15, bb: 15, k: 15 }),
      mkB("y98_7", "Scott Brosius", "3B", "R", 14, 1, 1, -2, 13, { hr: 11, d2: 9, d3: 1, s1: 18, bb: 10, k: 13 }, { hr: 9, d2: 8, d3: 1, s1: 16, bb: 9, k: 14 }),
      mkB("y98_8", "Jorge Posada", "C", "S", 8, 2, 2, -2, 8, { hr: 12, d2: 7, d3: 1, s1: 15, bb: 13, k: 15 }, { hr: 12, d2: 7, d3: 1, s1: 15, bb: 13, k: 15 }),
      mkB("y98_9", "Chad Curtis", "LF", "R", 17, 2, 1, -1, 14, { hr: 7, d2: 7, d3: 1, s1: 16, bb: 13, k: 13 }, { hr: 5, d2: 6, d3: 1, s1: 13, bb: 11, k: 14 }),
    ],
    bench: [
      mkB("y98b1", "Tim Raines", "OF", "S", 16, 3, 2, 0, 15, { hr: 4, d2: 7, d3: 1, s1: 17, bb: 16, k: 9 }, { hr: 4, d2: 7, d3: 1, s1: 17, bb: 16, k: 9 }),
      mkB("y98b2", "Chili Davis", "DH", "S", 9, 4, 3, 0, 7, { hr: 9, d2: 6, d3: 1, s1: 17, bb: 14, k: 12 }, { hr: 9, d2: 6, d3: 1, s1: 17, bb: 14, k: 12 }),
      mkB("y98b3", "Joe Girardi", "C", "R", 11, 2, 1, -2, 15, { hr: 3, d2: 6, d3: 2, s1: 17, bb: 7, k: 10 }, { hr: 2, d2: 5, d3: 1, s1: 15, bb: 6, k: 11 }),
      mkB("y98b4", "Shane Spencer", "OF", "R", 12, 2, 2, -1, 10, { hr: 17, d2: 8, d3: 1, s1: 18, bb: 9, k: 14 }, { hr: 13, d2: 7, d3: 1, s1: 15, bb: 8, k: 15 }),
    ],
    pitchers: [
      mkP("y98p1", "David Wells", "SP", "L", 28, { k: 13, bb: 3, hr: 6, h: 10 }, { k: 11, bb: 4, hr: 6, h: 11 }),
      mkP("y98p2", "Mariano Rivera", "RP", "R", 10, { k: 15, bb: 4, hr: 2, h: 7 }, { k: 16, bb: 3, hr: 2, h: 7 }),
      mkP("y98p3", "Mike Stanton", "RP", "L", 10, { k: 14, bb: 5, hr: 4, h: 9 }, { k: 11, bb: 6, hr: 5, h: 11 }),
      mkP("y98p4", "Orlando Hernandez", "RP", "R", 16, { k: 14, bb: 6, hr: 4, h: 9 }, { k: 15, bb: 5, hr: 3, h: 9 }),
    ],
  },

  mariners2001: {
    id: "mariners2001",
    name: "2001 Seattle Mariners",
    short: "SEA '01",
    era: "2000s",
    color: "#005c5c",
    dh: true,
    lineup: [
      mkB("se1", "Ichiro Suzuki", "RF", "L", 20, 1, 1, -3, 17, { hr: 4, d2: 7, d3: 3, s1: 21, bb: 8, k: 7 }, { hr: 5, d2: 8, d3: 3, s1: 22, bb: 9, k: 6 }),
      mkB("se2", "Mark McLemore", "LF", "S", 18, 2, 2, 0, 16, { hr: 4, d2: 6, d3: 3, s1: 17, bb: 14, k: 12 }, { hr: 4, d2: 6, d3: 3, s1: 17, bb: 14, k: 12 }),
      mkB("se3", "Bret Boone", "2B", "R", 14, 1, 1, -2, 11, { hr: 17, d2: 10, d3: 2, s1: 19, bb: 9, k: 13 }, { hr: 14, d2: 9, d3: 1, s1: 17, bb: 8, k: 14 }),
      mkB("se4", "Edgar Martinez", "DH", "R", 8, 4, 3, 0, 7, { hr: 15, d2: 10, d3: 1, s1: 19, bb: 16, k: 12 }, { hr: 12, d2: 9, d3: 1, s1: 17, bb: 15, k: 13 }),
      mkB("se5", "John Olerud", "1B", "L", 9, 1, 1, -1, 10, { hr: 8, d2: 7, d3: 1, s1: 16, bb: 14, k: 9 }, { hr: 12, d2: 9, d3: 1, s1: 19, bb: 16, k: 8 }),
      mkB("se6", "Mike Cameron", "CF", "R", 18, 1, 1, -2, 12, { hr: 14, d2: 8, d3: 2, s1: 15, bb: 12, k: 17 }, { hr: 11, d2: 7, d3: 2, s1: 14, bb: 11, k: 17 }),
      mkB("se7", "David Bell", "3B", "R", 12, 2, 2, -1, 14, { hr: 9, d2: 7, d3: 1, s1: 16, bb: 10, k: 11 }, { hr: 7, d2: 6, d3: 1, s1: 14, bb: 9, k: 12 }),
      mkB("se8", "Dan Wilson", "C", "R", 10, 1, 1, -2, 13, { hr: 7, d2: 7, d3: 1, s1: 17, bb: 8, k: 13 }, { hr: 5, d2: 6, d3: 1, s1: 15, bb: 7, k: 14 }),
      mkB("se9", "Carlos Guillen", "SS", "S", 14, 2, 2, -1, 16, { hr: 4, d2: 7, d3: 2, s1: 16, bb: 11, k: 12 }, { hr: 4, d2: 7, d3: 2, s1: 16, bb: 11, k: 12 }),
    ],
    bench: [
      mkB("seb1", "Stan Javier", "OF", "S", 15, 2, 1, 0, 15, { hr: 3, d2: 6, d3: 1, s1: 18, bb: 13, k: 11 }, { hr: 3, d2: 6, d3: 1, s1: 18, bb: 13, k: 11 }),
      mkB("seb2", "Jay Buhner", "RF", "R", 8, 3, 2, -2, 6, { hr: 15, d2: 6, d3: 1, s1: 13, bb: 14, k: 17 }, { hr: 12, d2: 5, d3: 1, s1: 11, bb: 12, k: 18 }),
      mkB("seb3", "Al Martin", "OF", "L", 15, 3, 3, 0, 12, { hr: 3, d2: 5, d3: 1, s1: 12, bb: 8, k: 15 }, { hr: 7, d2: 7, d3: 2, s1: 16, bb: 11, k: 13 }),
      mkB("seb4", "Tom Lampkin", "C", "L", 10, 3, 2, -1, 13, { hr: 3, d2: 5, d3: 1, s1: 11, bb: 9, k: 14 }, { hr: 7, d2: 7, d3: 1, s1: 15, bb: 11, k: 12 }),
    ],
    pitchers: [
      mkP("sep1", "Freddy Garcia", "SP", "R", 28, { k: 13, bb: 6, hr: 4, h: 10 }, { k: 14, bb: 5, hr: 3, h: 9 }),
      mkP("sep2", "Kazuhiro Sasaki", "RP", "R", 10, { k: 16, bb: 5, hr: 3, h: 8 }, { k: 17, bb: 4, hr: 2, h: 7 }),
      mkP("sep3", "Arthur Rhodes", "RP", "L", 10, { k: 16, bb: 4, hr: 3, h: 7 }, { k: 14, bb: 5, hr: 4, h: 9 }),
      mkP("sep4", "Jamie Moyer", "RP", "L", 15, { k: 11, bb: 4, hr: 5, h: 10 }, { k: 10, bb: 4, hr: 6, h: 11 }),
    ],
  },

  dodgers2024: {
    id: "dodgers2024",
    name: "2024 Los Angeles Dodgers",
    short: "LAD '24",
    era: "Modern",
    color: "#005a9c",
    dh: true,
    lineup: [
      mkB("la1", "Shohei Ohtani", "DH", "L", 20, 3, 2, -2, 8, { hr: 17, d2: 9, d3: 3, s1: 16, bb: 13, k: 15 }, { hr: 20, d2: 10, d3: 3, s1: 18, bb: 15, k: 14 }),
      mkB("la2", "Mookie Betts", "RF", "R", 16, 1, 1, -2, 11, { hr: 14, d2: 9, d3: 2, s1: 18, bb: 15, k: 10 }, { hr: 12, d2: 8, d3: 2, s1: 16, bb: 14, k: 11 }),
      mkB("la3", "Freddie Freeman", "1B", "L", 12, 1, 1, -1, 9, { hr: 10, d2: 9, d3: 1, s1: 17, bb: 13, k: 12 }, { hr: 14, d2: 10, d3: 1, s1: 19, bb: 15, k: 10 }),
      mkB("la4", "Teoscar Hernandez", "LF", "R", 14, 3, 2, -1, 8, { hr: 17, d2: 9, d3: 1, s1: 17, bb: 9, k: 17 }, { hr: 14, d2: 8, d3: 1, s1: 15, bb: 8, k: 17 }),
      mkB("la5", "Max Muncy", "3B", "L", 10, 3, 3, 0, 7, { hr: 10, d2: 6, d3: 1, s1: 11, bb: 14, k: 17 }, { hr: 16, d2: 8, d3: 1, s1: 14, bb: 17, k: 15 }),
      mkB("la6", "Will Smith", "C", "R", 11, 2, 1, -2, 8, { hr: 13, d2: 7, d3: 1, s1: 16, bb: 13, k: 12 }, { hr: 11, d2: 7, d3: 1, s1: 15, bb: 12, k: 13 }),
      mkB("la7", "Tommy Edman", "CF", "S", 17, 1, 1, -1, 15, { hr: 9, d2: 7, d3: 2, s1: 16, bb: 8, k: 13 }, { hr: 6, d2: 6, d3: 2, s1: 14, bb: 8, k: 13 }),
      mkB("la8", "Gavin Lux", "2B", "L", 15, 2, 2, 0, 12, { hr: 4, d2: 6, d3: 1, s1: 13, bb: 9, k: 15 }, { hr: 8, d2: 8, d3: 2, s1: 17, bb: 12, k: 13 }),
      mkB("la9", "Miguel Rojas", "SS", "R", 12, 1, 1, -2, 15, { hr: 5, d2: 8, d3: 1, s1: 18, bb: 9, k: 9 }, { hr: 3, d2: 7, d3: 1, s1: 16, bb: 8, k: 10 }),
    ],
    bench: [
      mkB("lab1", "Kike Hernandez", "CF", "R", 14, 2, 2, -1, 12, { hr: 10, d2: 7, d3: 1, s1: 15, bb: 9, k: 14 }, { hr: 7, d2: 6, d3: 1, s1: 13, bb: 8, k: 15 }),
      mkB("lab2", "Andy Pages", "OF", "R", 14, 2, 2, -2, 10, { hr: 12, d2: 8, d3: 1, s1: 16, bb: 10, k: 15 }, { hr: 9, d2: 7, d3: 1, s1: 14, bb: 8, k: 16 }),
      mkB("lab3", "Austin Barnes", "C", "R", 12, 2, 1, -1, 14, { hr: 2, d2: 5, d3: 1, s1: 15, bb: 11, k: 12 }, { hr: 1, d2: 4, d3: 1, s1: 14, bb: 10, k: 13 }),
      mkB("lab4", "Chris Taylor", "OF", "R", 15, 2, 2, -1, 13, { hr: 7, d2: 6, d3: 1, s1: 13, bb: 11, k: 17 }, { hr: 5, d2: 5, d3: 1, s1: 11, bb: 10, k: 18 }),
    ],
    pitchers: [
      mkP("lap1", "Yoshinobu Yamamoto", "SP", "R", 26, { k: 15, bb: 5, hr: 4, h: 9 }, { k: 16, bb: 4, hr: 3, h: 9 }),
      mkP("lap2", "Evan Phillips", "RP", "R", 10, { k: 15, bb: 5, hr: 4, h: 8 }, { k: 16, bb: 4, hr: 3, h: 8 }),
      mkP("lap3", "Alex Vesia", "RP", "L", 10, { k: 16, bb: 6, hr: 3, h: 7 }, { k: 14, bb: 7, hr: 4, h: 9 }),
      mkP("lap4", "Jack Flaherty", "RP", "R", 16, { k: 15, bb: 5, hr: 5, h: 9 }, { k: 16, bb: 4, hr: 4, h: 9 }),
    ],
  },
};
