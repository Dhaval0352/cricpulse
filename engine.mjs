export const buckets = ["0-5", "6-10", "11+"];
export const points = (pick, runs) =>
  [10, 3][
    Math.abs(buckets.indexOf(pick) - (runs <= 5 ? 0 : runs <= 10 ? 1 : 2))
  ] ?? 0;
const outcomes = [0, 0, 1, 1, 1, 2, 4, 4, 6, "W", "Wd", "Nb"];
export function bowl(
  prev,
  event = outcomes[Math.floor(Math.random() * outcomes.length)],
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

export function extraAnswer(q, balls) {
  const clean = q
    .trim()
    .toLowerCase()
    .replace(/[?.!]+$/, "");
  const b = balls.at(-1);
  if (!b) return;
  if (
    /^(what is |what's |show |tell me )?(the )?(current( score)?|live score|score now|score|score kya hai)$/.test(
      clean,
    )
  )
    return b.runs + "/" + b.wickets + " after " + b.overs + " overs";
  if (/^(what is |what's )?(the )?(current )?run rate$/.test(clean))
    return b.rate + " runs per over";
  if (/^how many wickets( have fallen)?$/.test(clean))
    return b.wickets + (b.wickets === 1 ? " wicket" : " wickets");
  if (/^(how many )?balls (are )?(left|remaining)$/.test(clean)) {
    const left = b.end ? 0 : 120 - b.legal;
    return left + (left === 1 ? " ball left" : " balls left");
  }

  const count = clean.match(
    /^(?:how many |total |kitne )?(sixes|6s|chhakke|fours|4s|chauke|boundaries|wides|no[ -]?balls|extras)(?: have been hit| have been bowled| lage hain?)?(?: so far| in this innings)?$/,
  );
  if (count) {
    const stat = count[1]
      .replace(/^(6s|chhakke)$/, "sixes")
      .replace(/^(4s|chauke)$/, "fours")
      .replace(/^no[ -]?balls$/, "no balls");
    const events = {
      sixes: [6], fours: [4], boundaries: [4, 6],
      wides: ["Wd"], "no balls": ["Nb"], extras: ["Wd", "Nb"],
    };
    const total = balls.filter((x) => events[stat].includes(x.event)).length;
    const singular = stat.replace(/ies$/, "y").replace(/xes$/, "x").replace(/s$/, "");
    return total + " " + (total === 1 ? singular : stat);
  }
  if (/^(what is the )?projected( final)? score$/.test(clean))
    return b.end
      ? "Final score: " + b.runs
      : b.legal
        ? "Estimate at current rate: " +
          Math.round((120 * b.runs) / b.legal) +
          " runs"
        : "No legal deliveries yet.";
  if (
    /^(how many runs were scored in the |runs in the )?last (3|three) overs$/.test(
      clean,
    )
  ) {
    const n = Math.floor(b.legal / 6);
    if (n < 3) return "Fewer than three complete overs so far.";
    return (
      balls
        .filter((x) => x.complete && x.over > n - 3)
        .reduce((r, x) => r + x.overRuns, 0) +
      " runs in completed overs " +
      (n - 2) +
      "–" +
      n
    );
  }
}

export function recap(balls, selection = "") {
  const b = balls.at(-1);
  if (!b?.end) return null;
  const top = Math.max(...Object.values(b.bat));
  const best = balls
    .filter((x) => x.complete || x.end)
    .sort((a, b) => b.overRuns - a.overRuns)[0];
  const facts = [
    Object.keys(b.bat)
      .filter((k) => b.bat[k] === top)
      .join(", ") +
      " led with " +
      top +
      " runs.",
    "Over " + best.over + " yielded " + best.overRuns + " runs.",
    balls.filter((x) => x.event === 4).length +
      " fours and " +
      balls.filter((x) => x.event === 6).length +
      " sixes.",
    balls.filter((x) => x.event === 0).length + " dot balls.",
    balls.filter((x) => ["Wd", "Nb"].includes(x.event)).length + " extras.",
  ];
  const ai = /^[0-4]{3}$/.test(selection) && new Set(selection).size === 3;
  return {
    inning: b.inning,
    score: b.runs + "/" + b.wickets,
    ai,
    lines: [...(ai ? selection : "012")].map((i) => facts[i]),
    facts,
  };
}
