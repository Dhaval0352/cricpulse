export const buckets = ["0-5", "6-10", "11+"];
export const points = (pick, runs) =>
  [10, 3][
    Math.abs(buckets.indexOf(pick) - (runs <= 5 ? 0 : runs <= 10 ? 1 : 2))
  ] ?? 0;
export function bowl(
  prev,
  event = [0, 0, 1, 1, 1, 2, 4, 4, 6, "W", "Wd", "Nb"][
    Math.floor(Math.random() * 11)
  ],
) {
  const fresh = !prev || prev.end;
  const s = fresh
    ? {
        inning: (prev?.inning || 0) + 1,
        runs: 0,
        wickets: 0,
        legal: 0,
        a: 0,
        b: 1,
        bat: {},
        overRuns: 0,
      }
    : structuredClone(prev);
  const over = Math.floor(s.legal / 6) + 1,
    extra = ["Wd", "Nb"].includes(event),
    r = extra ? 1 : Number(event) || 0;
  if (!s.legal || s.legal % 6 === 0) {
    if (fresh || prev.complete) s.overRuns = 0;
  }
  const batter = squad(s.inning)[s.a];
  s.bat[batter] = (s.bat[batter] || 0) + (extra ? 0 : r);
  s.runs += r;
  s.overRuns += r;
  if (!extra) s.legal++;
  if (event === "W") s.a = ++s.wickets + 1;
  const complete = !extra && s.legal % 6 === 0;
  if ((!extra && r % 2) ^ complete) [s.a, s.b] = [s.b, s.a];
  return {
    ...s,
    innings: s.inning,
    type: "ball",
    seq: (prev?.seq || 0) + 1,
    event,
    batter,
    over,
    complete,
    end: s.legal === 120 || s.wickets === 10,
    overs: Math.floor(s.legal / 6) + "." + (s.legal % 6),
    rate: s.legal ? ((s.runs * 6) / s.legal).toFixed(2) : "0.00",
    time: Date.now(),
    commentary: null,
  };
}

export function squad(inning) {
  return inning % 2
    ? [
        "Rao",
        "Patel",
        "Singh",
        "Shah",
        "Khan",
        "Roy",
        "Das",
        "Gill",
        "Sen",
        "Dev",
        "Jain",
      ]
    : [
        "Bell",
        "Hall",
        "King",
        "Pope",
        "Wood",
        "Smith",
        "Brown",
        "Lee",
        "Finch",
        "Green",
        "West",
      ];
}
export function targetFor(b) {
  if (b.end) return { innings: b.inning + 1, over: 1 };
  if (b.over === 20) return null;
  return { innings: b.inning, over: b.over + 1 };
}
export function bowlerFor(b) {
  return squad(b.inning + 1)[6 + ((b.over - 1) % 5)];
}
