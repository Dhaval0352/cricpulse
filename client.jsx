import { playIntro } from "./intro.mjs";
import { Account, Login } from "./account.jsx";
import { extraAnswer, recap } from "./engine.mjs";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Mic,
  CircleHelp,
  MessageSquareText,
  Menu,
  LogOut,
  Users,
  Radio,
  ChartNoAxesColumn,
  Target,
  MessagesSquare,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Activity,
  Trophy,
  ChevronRight,
  LockKeyhole,
  Check,
  Download,
  Send,
  Play,
  Pause,
  X,
  UserRound,
  Timer,
  History,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  bowl,
  squad,
  bowlerFor,
  targetFor,
  points,
  buckets,
} from "./engine.mjs";

const demo = __DEMO__,
  root = "matches/demo/";
const tabs = [
  ["Match", Radio],
  ["Scorecard", ChartNoAxesColumn],
  ["Predict", Target],
  ["Fan chat", MessagesSquare],
  ["Ask AI", Sparkles],
];
const keyFor = (x) => (x ? x.innings + "-" + x.over : "");
const empty = { picks: [], total: 0 };
const sample = () => {
  let balls = [];
  for (const e of [
    1,
    4,
    0,
    1,
    1,
    2,
    0,
    6,
    0,
    0,
    4,
    1,
    0,
    1,
    "W",
    0,
    4,
    2,
    4,
    1,
    0,
    0,
    1,
    0,
    1,
    2,
    4,
    1,
    6,
    0,
    1,
    0,
    1,
    1,
    "W",
    0,
    0,
    1,
    0,
    4,
    1,
    2,
    1,
    4,
    1,
    0,
    0,
    1,
    2,
    1,
    6,
    0,
    4,
    1,
    1,
    0,
    0,
    1,
    1,
    1,
    6,
    0,
    1,
    1,
    "W",
    2,
    4,
    0,
    1,
    6,
  ])
    balls.push(bowl(balls.at(-1), e));
  return balls;
};
const website =
  !__PHONE__ &&
  !matchMedia("(display-mode: standalone)").matches &&
  !navigator.standalone;
let installEvent;
if (!demo) {
  if ("serviceWorker" in navigator && navigator.onLine) {
    const version = new URL(document.currentScript.src).search;
    navigator.serviceWorker
      .register("/sw.js" + version, { updateViaCache: "none" })
      .catch(() => {});
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e;
  });
}
function runs(x) {
  return ["Wd", "Nb"].includes(x.event) ? 1 : Number(x.event) || 0;
}
function overs(n) {
  return Math.floor(n / 6) + "." + (n % 6);
}
function stats(balls) {
  const bats = {},
    bowlers = {},
    totals = [];
  for (const x of balls) {
    const batter = (bats[x.batter] ??= {
      name: x.batter,
      r: 0,
      n: 0,
      fours: 0,
      sixes: 0,
    });
    const bowler = (bowlers[bowlerFor(x)] ??= {
      name: bowlerFor(x),
      r: 0,
      n: 0,
      w: 0,
    });
    if (!["Nb", "Wd"].includes(x.event)) {
      bowler.n++;
      batter.n++;
      batter.r += runs(x);
    }
    if (x.event === 4) batter.fours++;
    if (x.event === 6) batter.sixes++;
    if (x.event === "W") {
      bowler.w++;
      batter.out = true;
    }
    bowler.r += runs(x);
    totals[x.over - 1] = x.overRuns;
  }
  return { bats, bowlers, totals };
}
function Chip({ x }) {
  return <span className={"chip v" + x.event}>{x.event}</span>;
}
function PulseBar({ b, go, page, status }) {
  const target = targetFor(b);
  return (
    <div className="ticker">
      <div className="container">
        <button onClick={() => go(0)}>
          <em>
            <Activity />
            {status}
          </em>
          {b.inning % 2 ? "IND" : "AUS"} {b.runs}/{b.wickets}{" "}
          <small>({b.overs})</small>
        </button>
        <button className="detail" onClick={() => go(1)}>
          <small>Last ball</small>
          <Chip x={b} />
          {bowlerFor(b)} to {b.batter}
        </button>
        <button className="detail" onClick={() => go(2)}>
          <Target />
          {target ? "Predict over " + target.over : "View picks"}
          <ChevronRight />
        </button>
        <button
          className={website ? "detail" : "appFeed"}
          onClick={() => go(8)}
        >
          <Activity />
          {website ? "Commentary" : "Feed"}
        </button>
        <button
          aria-current={page === 7 ? "page" : undefined}
          onClick={() => go(7)}
        >
          <Users /> Squads
        </button>
      </div>
    </div>
  );
}
function Squads({ b, figures, go, back }) {
  const [query, set] = useState("");
  return (
    <section>
      <div className="heading rosterHead">
        <PageTitle back={back}>Match squads</PageTitle>
        <input
          type="search"
          aria-label="Search players"
          placeholder="Search players"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <div className="rosters">
        {["India", "Australia"].map((team, i) => {
          const batting = b.inning % 2 === 1 - i,
            players = squad(i + 1);
          const found = players.filter((n) =>
            n.toLowerCase().includes(query.trim().toLowerCase()),
          );
          return (
            <article key={team}>
              <div className="heading">
                <h2 className="teams">
                  <i className={i ? "aus" : "india"} />
                  {team}
                </h2>
                <small>{batting ? "Batting" : "Bowling"}</small>
              </div>
              {!found.length && <p>No matching players</p>}
              {found.map((n) => {
                const x = figures.bats[n];
                return (
                  <div className="playerLine" key={n}>
                    <small>
                      {String(players.indexOf(n) + 1).padStart(2, "0")}
                    </small>
                    <b>{n}</b>
                    {batting && !b.end && players[b.a] === n && (
                      <em>On strike</em>
                    )}
                    {!batting && !b.end && bowlerFor(b) === n && (
                      <em>Bowling</em>
                    )}
                    {batting && (
                      <small>
                        {x
                          ? x.r + " (" + x.n + ")" + (x.out ? " · out" : "")
                          : b.end
                            ? "Did not bat"
                            : "Yet to bat"}
                      </small>
                    )}
                  </div>
                );
              })}
            </article>
          );
        })}
      </div>
      <button className="more" onClick={() => go(1)}>
        Full scorecard <ArrowRight />
      </button>
    </section>
  );
}

function Hero({ b, balls, online, paused }) {
  const india = b.inning % 2,
    items = balls.filter((x) => x.over === b.over);
  const number = b.legal % 6 || (b.complete ? 6 : 0);
  return (
    <section className="hero">
      <div className="field">
        <div className="matchType">
          <span className={"live " + (!online || paused ? "off" : "")}>
            <i />
            {!online
              ? "Connecting"
              : paused
                ? "Paused"
                : demo
                  ? "Demo"
                  : "Live"}
          </span>
          T20 Simulation <s /> Innings {b.inning}
        </div>
        <div className="teams">
          <i className={india ? "india" : "aus"} />
          {india ? "India" : "Australia"}
          <small>vs</small>
          <i className={india ? "aus" : "india"} />
          {india ? "Australia" : "India"}
        </div>
        <div className="score">
          <strong key={b.runs + "-" + b.wickets}>
            {b.runs}
            <span>/</span>
            {b.wickets}
          </strong>
          <div>
            <b>{b.overs}</b> / 20 overs
          </div>
        </div>
        <div className="metrics">
          Run rate <b>{b.rate}</b>
          <s />{" "}
          {b.end ? (
            "Innings complete"
          ) : (
            <>
              Balls left <b>{120 - b.legal}</b>
            </>
          )}
        </div>
      </div>
      <div className="strip">
        <b>Over {b.over}</b>
        <div className="chips">
          {items.map((x) => (
            <Chip key={x.seq} x={x} />
          ))}
          {!b.end &&
            Array.from({ length: 6 - number }, (_, i) => (
              <i className="chip dot" key={i} />
            ))}
        </div>
        <strong>
          {b.overRuns} {b.overRuns === 1 ? "run" : "runs"}
        </strong>
      </div>
    </section>
  );
}
function CricketBat() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="m3 16 10-10 5 5-10 10Z M15.5 8.5 22 2" />
      <circle cx="19" cy="19" r="2.6" />
    </svg>
  );
}
function Batting({ b, stats, full, go }) {
  const [strike, second] = [squad(b.inning)[b.a], squad(b.inning)[b.b]];
  const active = [strike, second].filter(Boolean);
  const names =
    full || b.end
      ? [...new Set([...Object.keys(stats.bats), ...active])]
      : active;
  const bowling = full ? Object.keys(stats.bowlers) : [bowlerFor(b)];
  return (
    <article>
      <div className="heading">
        <h2>
          <CricketBat />
          {full ? "Batting" : "At the crease"}
        </h2>
        {!full && (
          <button className="more" onClick={() => go(1)}>
            Scorecard <ChevronRight />
          </button>
        )}
      </div>
      <table>
        <thead>
          <tr>
            {["Batter", "R", "B", "4s", "6s", "SR"].map((n) => (
              <th key={n}>{n}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((name) => {
            const x = stats.bats[name] || { r: 0, n: 0, fours: 0, sixes: 0 };
            return (
              <tr key={name}>
                <td>
                  {name}
                  {!b.end && name === strike && (
                    <em aria-label="on strike"> *</em>
                  )}
                  {x.out && <small> out</small>}
                </td>
                <td>
                  <b>{x.r}</b>
                </td>
                <td>{x.n}</td>
                <td>{x.fours}</td>
                <td>{x.sixes}</td>
                <td>{x.n ? ((x.r * 100) / x.n).toFixed(1) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <table>
        <thead>
          <tr>
            {["Bowler", "O", "R", "W", "Econ"].map((n) => (
              <th key={n}>{n}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bowling.map((name) => {
            const x = stats.bowlers[name];
            return (
              <tr key={name}>
                <td>{name}</td>
                <td>{overs(x.n)}</td>
                <td>{x.r}</td>
                <td>
                  <b>{x.w}</b>
                </td>
                <td>{x.n ? ((x.r * 6) / x.n).toFixed(2) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </article>
  );
}
function Chart({ totals }) {
  const peak = Math.max(...totals, 1);
  return (
    <article>
      <h2>
        <ChartNoAxesColumn />
        Runs by over
      </h2>
      <div className="bars">
        {totals.map((r, i) => (
          <div key={i}>
            <b>{r}</b>
            <meter
              min="0"
              max={peak}
              value={r}
              aria-label={"Over " + (i + 1)}
            />
            <small>{i + 1}</small>
          </div>
        ))}
      </div>
    </article>
  );
}
function describeBall(x) {
  const line =
    {
      W: "Out! " + x.batter + " departs for " + x.bat[x.batter] + ".",
      Wd: "Wide. One extra and another delivery to come.",
      Nb: "No ball. One extra, the ball must be bowled again.",
      0: "Dot ball. No change to the score.",
      1: "A single for " + x.batter + ".",
      2: "Two runs for " + x.batter + ".",
      4: "Four! " + x.batter + " finds the boundary.",
      6: "Six! " + x.batter + " clears the rope.",
    }[x.event] || runs(x) + " runs.";
  return (
    line +
    (x.end
      ? " Innings over."
      : x.complete
        ? " End of over " + x.over + " · " + x.overRuns + " runs."
        : "")
  );
}
function Feed({ balls }) {
  const [filter, setFilter] = useState("All"),
    [more, expand] = useState(false);
  const list = balls
    .filter(
      (x) =>
        filter === "All" ||
        (filter === "Wickets" ? x.event === "W" : [4, 6].includes(x.event)),
    )
    .reverse();
  return (
    <article>
      <div className="heading">
        <h2>
          <Activity />
          Ball by ball
        </h2>
        <small>Latest first</small>
      </div>
      <div className="filters">
        {["All", "Boundaries", "Wickets"].map((f) => (
          <button
            key={f}
            aria-pressed={f === filter}
            onClick={() => {
              setFilter(f);
              expand(false);
            }}
          >
            {f}
          </button>
        ))}
      </div>
      {!list.length && <p>No {filter.toLowerCase()} so far.</p>}
      {list.slice(0, more ? undefined : 6).map((x) => (
        <div className="row" key={x.seq}>
          <small>{x.overs}</small>
          <Chip x={x} />
          <div>
            <b>
              {bowlerFor(x)} to {x.batter}
            </b>
            <div>
              {x.commentary ? (
                <>
                  <em>AI · </em>
                  {x.commentary}
                </>
              ) : (
                describeBall(x)
              )}
            </div>
          </div>
          <small>
            {x.runs}/{x.wickets}
          </small>
        </div>
      ))}
      {list.length > 6 && (
        <button className="more center" onClick={() => expand(!more)}>
          {more ? "Show recent" : "Full innings"}
          {more ? <ChevronUp /> : <ChevronDown />}
        </button>
      )}
    </article>
  );
}
function HistoryRows({ mine, b, short, includeNext }) {
  return mine.picks
    .filter((p) => includeNext || keyFor(p) !== keyFor(targetFor(b)))
    .slice(0, short ? 2 : 20)
    .map((p) => (
      <div className="result" key={keyFor(p)}>
        <div>
          <b>Over {p.over}</b> <small>· Innings {p.innings}</small>
          <div>
            Your pick {p.bucket}
            {p.actual != null ? " · Actual " + p.actual : ""}
          </div>
        </div>
        <em>
          {p.voided
            ? "Voided"
            : p.score != null
              ? "+" + p.score + " pts"
              : b.inning === p.innings && b.over === p.over
                ? "In play · " + b.overRuns + " runs"
                : "Saved"}
        </em>
      </div>
    ));
}
function Prediction({
  controls,
  b,
  mine,
  auth,
  submit,
  busy,
  online,
  go,
  short,
}) {
  const [choice, choose] = useState(null);
  const target = targetFor(b),
    key = keyFor(target);
  const pick = mine.picks.find((p) => keyFor(p) === key);
  const active = pick?.bucket || (choice?.key === key && choice.bucket);
  const remaining = b.complete || b.end ? 0 : 6 - (b.legal % 6);
  return (
    <article className="prediction">
      <div className="heading">
        <h2>
          <Target />
          Predict runs
        </h2>
        <span className="pts">
          <Trophy />
          {mine.total} pts
        </span>
      </div>
      {target ? (
        <>
          <h3>
            How many runs in <em>over {target.over}?</em>
          </h3>
          <div className="timer">
            <Timer />
            {b.end
              ? "Next innings starts shortly"
              : remaining
                ? "Over " +
                  b.over +
                  " in play · " +
                  remaining +
                  " legal ball" +
                  (remaining > 1 ? "s" : "") +
                  " left"
                : "Closes on the next delivery"}
          </div>
          <div className="choices">
            {buckets.map((bucket) => (
              <button
                key={bucket}
                disabled={!!pick || busy || !online}
                aria-pressed={active === bucket}
                onClick={() => choose({ key, bucket })}
              >
                {active === bucket && <Check aria-hidden="true" />}
                {bucket.replace("-", "–")}
              </button>
            ))}
          </div>
          <button
            className="primary wide"
            disabled={!online || busy || !!pick || (!active && !!auth)}
            onClick={() => submit(target, active)}
          >
            {pick ? (
              <>
                <Check />
                Saved for over {pick.over} · {pick.bucket}
              </>
            ) : !auth ? (
              <>
                <UserRound />
                Sign in to predict
              </>
            ) : (
              <>
                <LockKeyhole />
                Lock prediction
              </>
            )}
          </button>
          <div className="rules">
            Exact pick <b>+10</b>
            <s /> One range away <b>+3</b>
          </div>
        </>
      ) : (
        <p>Final over in progress. Picks reopen at the innings break.</p>
      )}
      {controls}
      {short && <HistoryRows mine={mine} b={b} short />}
      {short && mine.picks.length > 0 && (
        <button className="more center" onClick={() => go(2)}>
          My predictions <ArrowRight />
        </button>
      )}
    </article>
  );
}
function Ranks({ leaders, auth }) {
  return (
    <article>
      <h2>
        <Trophy />
        Leaderboard
      </h2>
      {!leaders.length ? (
        <p>Rankings appear after a predicted over ends.</p>
      ) : (
        leaders.map((x, i) => (
          <div className="rank" key={x.uid}>
            <span>{i + 1}</span>
            <b>
              {x.name}
              {auth?.user.id === x.uid ? " (you)" : ""}
            </b>
            <em>{x.points} pts</em>
          </div>
        ))
      )}
    </article>
  );
}
function Voice({ ask, notify }) {
  const recognition = useRef(null);
  const [active, setActive] = useState(false);
  useEffect(
    () => () => {
      const r = recognition.current;
      if (r) {
        r.onresult = r.onerror = r.onend = null;
        r.abort();
      }
    },
    [],
  );
  const API = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!API) return null;
  function start() {
    if (active) {
      recognition.current?.stop();
      return;
    }
    try {
      const r = new API();
      recognition.current = r;
      r.lang = "en-IN";
      r.onresult = (e) => ask(e.results[0][0].transcript.slice(0, 300));
      r.onerror = () =>
        notify("Voice unavailable. Type your question instead.");
      r.onend = () => setActive(false);
      r.start();
      setActive(true);
    } catch {
      notify("Voice unavailable. Type your question instead.");
    }
  }
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={active ? "Stop listening" : "Dictate question"}
      onClick={start}
      className="voice"
    >
      <Mic />
    </button>
  );
}
// A chat POST and its WebSocket echo can arrive in either order.
function mergeMessage(list, msg) {
  if (list.some((x) => x.id === msg.id)) return list;
  return [...list, msg].sort((a, b) => a.id - b.id).slice(-40);
}
function PageTitle({ back, children }) {
  return (
    <div className="pageTitle">
      <button
        type="button"
        className="pageBack"
        aria-label="Go back"
        title="Go back"
        onClick={back}
      >
        <ArrowLeft aria-hidden="true" />
        <span>Back</span>
      </button>
      <h1>{children}</h1>
    </div>
  );
}
const questions = [
  [
    "Is this a real match?",
    "CricPulse simulates a T20 innings. A new delivery arrives every few seconds. Both teams and all match statistics belong to the simulation.",
  ],
  [
    "Why can't I change my prediction?",
    "Sign in and lock one run range before the next over starts. A saved pick is final. The first delivery closes that over, even if it’s a wide or no-ball.",
  ],
  [
    "How do I score points?",
    "An exact range earns 10 points. A neighbouring range earns 3. For example, if you picked 6–10 and the over ends on 12, you get 3 points.",
  ],
  [
    "What can I ask about the match?",
    "Try “Who is the top scorer?” or “What is the run rate?” Answers use the current innings. Details outside the recorded match may be unavailable.",
  ],
  [
    "Why has the score stopped updating?",
    "Check your connection. The app reconnects automatically and catches up on missed balls. If the score stays frozen, reopen CricPulse. The offline score is the last one saved on this device.",
  ],
  [
    "How do I install CricPulse?",
    "In Android Chrome, open the browser menu and choose Install app or Add to Home screen. In iPhone Safari, choose Share, then Add to Home Screen.",
  ],
  [
    "Where can I edit my profile or sign out?",
    "On the website, open the menu in the top right. In the installed app, tap your initials to open the dashboard, then choose Edit profile or Sign out.",
  ],
];
function SupportLinks({ go }) {
  return (
    <div className="supportLinks">
      <button onClick={() => go(9)}>
        <CircleHelp />
        Help
      </button>
      <button onClick={() => go(10)}>
        <MessageSquareText />
        Contact us
      </button>
    </div>
  );
}
function ContactForm({ user, request }) {
  const [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (busy || demo) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      await request("feedback", data);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <article role="status">
        <h2>
          <Check />
          Feedback received
        </h2>
        <p>Your message is in the private CricPulse inbox.</p>
        <button className="more" onClick={() => setSent(false)}>
          Send another message <ArrowRight />
        </button>
      </article>
    );
  return (
    <article>
      <h2>
        <MessageSquareText />
        Send feedback
      </h2>
      <p>
        Only CricPulse admins can read your message in the app. Messages are
        kept for up to 30 days. Leave out passwords, codes and account secrets.
      </p>
      <form className="contactForm" onSubmit={submit}>
        <label>
          Name or nickname
          <input
            name="name"
            required
            maxLength={60}
            defaultValue={user?.name || ""}
            autoComplete="nickname"
          />
        </label>
        <label>
          Email (optional, for replies)
          <input
            type="email"
            name="email"
            maxLength={254}
            autoComplete="email"
          />
        </label>
        <label>
          Category
          <select name="category">
            <option>Bug report</option>
            <option>Suggestion</option>
            <option>Account help</option>
            <option>Other</option>
          </select>
        </label>
        <label>
          Message
          <textarea
            name="message"
            required
            minLength={5}
            maxLength={1500}
            rows={5}
            placeholder="How can we help?"
          />
        </label>
        <input type="hidden" name="website" defaultValue="" />
        {error && <p role="alert">{error}</p>}
        {demo && <p>Open the live app to send feedback.</p>}
        <button disabled={busy || demo} className="primary wide">
          <Send />
          {busy ? "Sending…" : "Send feedback"}
        </button>
      </form>
    </article>
  );
}
function Inbox({ request }) {
  const [items, setItems] = useState([]),
    [next, setNext] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function load(cursor) {
    setBusy(true);
    setError("");
    try {
      const data = await request(
        "admin/feedback" + (cursor ? "?before=" + cursor : ""),
      );
      setItems((old) => (cursor ? [...old, ...data.items] : data.items));
      setNext(data.next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    load(null);
  }, []);
  async function toggle(item) {
    setBusy(true);
    setError("");
    try {
      await request("admin/feedback/" + item.id, { resolved: !item.resolved });
      setItems((old) =>
        old.map((x) =>
          x.id === item.id ? { ...x, resolved: !x.resolved } : x,
        ),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="feedbackInbox">
      <div className="heading">
        <h2>Private inbox</h2>
        <button className="more" disabled={busy} onClick={() => load(null)}>
          Refresh
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!busy && !error && !items.length && <p>No messages yet.</p>}
      {items.map((x) => (
        <section key={x.id}>
          <strong>
            {x.category} · {x.resolved ? "Resolved" : "Open"}
          </strong>
          <p>
            {x.name} · {new Date(x.created).toLocaleString()}
          </p>
          {x.email && <small>Reply address (unverified) · {x.email}</small>}
          <p className="feedbackBody">{x.message}</p>
          <button className="more" disabled={busy} onClick={() => toggle(x)}>
            {x.resolved ? "Reopen" : "Mark resolved"}
          </button>
        </section>
      ))}
      {busy && <p role="status">Updating inbox…</p>}
      {next && (
        <button className="action" disabled={busy} onClick={() => load(next)}>
          Load older messages
        </button>
      )}
    </article>
  );
}
function Support({ page, back, go, user, request }) {
  const contact = page === 10;
  const [inbox, showInbox] = useState(false);
  const admin = user?.role === "admin";
  return (
    <section className="supportPage">
      <PageTitle back={back}>{contact ? "Contact us" : "Help"}</PageTitle>
      <div className="layout">
        {contact ? (
          admin && inbox ? (
            <Inbox request={request} />
          ) : (
            <ContactForm user={user} request={request} />
          )
        ) : (
          <article>
            {questions.map(([q, a]) => (
              <details key={q} name="help">
                <summary>
                  {q}
                  <ChevronDown />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </article>
        )}
        <aside className="stack">
          {contact && admin && (
            <article>
              <h2>Admin tools</h2>
              <button className="more" onClick={() => showInbox(!inbox)}>
                {inbox ? "Back to form" : "Open private inbox"}
                <ArrowRight />
              </button>
            </article>
          )}
          <article>
            <h2>
              {contact ? "Looking for a quick answer?" : "Still need help?"}
            </h2>
            <p>
              {contact
                ? "Find answers about scoring, sign-in, installation and offline access."
                : "Report a problem with a delivery, a prediction or the app."}
            </p>
            <button className="more" onClick={() => go(contact ? 9 : 10)}>
              {contact ? "Browse help" : "Contact us"}
              <ArrowRight />
            </button>
          </article>
        </aside>
      </div>
    </section>
  );
}

function App() {
  const [summary, setSummary] = useState(null);
  const [step, advance] = useState(0),
    [page, setPage] = useState(0),
    [balls, B] = useState(() => (demo ? sample() : [])),
    [online, O] = useState(demo),
    [chat, C] = useState([]),
    [leaders, L] = useState([]),
    [ai, M] = useState(false),
    [auth, A] = useState(null),
    [screen, F] = useState(""),
    [notice, N] = useState(""),
    [answer, Q] = useState(""),
    [busy, D] = useState(false),
    [mine, P] = useState(empty),
    [paused, pause] = useState(false),
    [question, ask] = useState(""),
    [error, E] = useState(""),
    [sync, S] = useState(0);
  const mode = screen || (!website && !auth ? "login" : "");
  const latest = useRef(0);
  const b = balls.at(-1);
  const guest = useRef({
    id: 0,
    name: "Demo Fan",
    team: "Neutral",
    email: "fan@example.test",
    role: "fan",
  });
  const [ready, setReady] = useState(demo);
  useEffect(() => {
    const epoch = sessionEpoch.current;
    if (demo) return;
    let disposed = false,
      timer;
    async function restoreSession(attempt = 0) {
      if (disposed || epoch !== sessionEpoch.current) return;
      try {
        const response = await fetch("/api/auth/me", {
          headers: { "X-Pulse": "app" },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 401) return;
        if (!response.ok) throw Error();
        const session = await response.json();
        if (!disposed && epoch === sessionEpoch.current) A(session);
      } catch {
        if (!disposed && epoch === sessionEpoch.current)
          timer = setTimeout(
            () => restoreSession(attempt + 1),
            Math.min(60000, 1500 * 2 ** Math.min(attempt, 6)),
          );
      } finally {
        if (!disposed) setReady(true);
      }
    }
    restoreSession();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, []);
  const drawer = useRef(null);
  const navigationId = useRef(null);
  useEffect(() => {
    navigationId.current = Date.now();
    history.replaceState(
      { pulse: navigationId.current, index: 0, page: 0 },
      "",
    );
    function restore(event) {
      const state = event.state;
      drawer.current?.close();
      F("");
      E("");
      setPage(state?.pulse === navigationId.current ? state.page : 0);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  function go(i) {
    drawer.current?.close();
    if (i !== page) {
      const index =
        history.state?.pulse === navigationId.current ? history.state.index : 0;
      history.pushState(
        { pulse: navigationId.current, index: index + 1, page: i },
        "",
      );
      setPage(i);
    }
    window.scrollTo(0, 0);
  }
  function back() {
    if (
      history.state?.pulse === navigationId.current &&
      history.state.index > 0
    )
      history.back();
    else go(0);
  }
  const sessionEpoch = useRef(0);
  function clearSession(destination = page === 5 || page === 6 ? 0 : page) {
    sessionEpoch.current++;
    setPage(destination);
    navigationId.current++;
    history.replaceState(
      {
        pulse: navigationId.current,
        index: 0,
        page: destination,
      },
      "",
    );
    latest.current++;
    A(null);
    P(empty);
    ask("");
    Q("");
  }
  async function request(path, data) {
    const epoch = sessionEpoch.current;
    const r = await fetch("/api/" + path, {
      signal: AbortSignal.timeout(path === "matches" ? 10000 : 20000),
      method: data ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Pulse": "app",
      },
      body: JSON.stringify(data),
      cache: "no-store",
    });
    if (
      r.status === 401 &&
      epoch === sessionEpoch.current &&
      path !== "auth/login" &&
      path !== "auth/signup"
    )
      clearSession();
    if (r.status === 503) throw Error("CricPulse is temporarily unavailable. Please try again shortly.");
    const x = await r.json().catch(() => null);
    if (!x) throw Error("Server unavailable. Please try again.");
    if (!r.ok) {
      throw Error(x.error || "Request failed");
    }
    if (epoch !== sessionEpoch.current && path !== "matches")
      throw Error("Session changed. Please retry.");
    return x;
  }
  useEffect(() => {
    if (demo) return;
    let seq = 0,
      socket,
      retry,
      watchdog,
      failures = 0,
      disposed = false,
      fetching = false;
    // Ignore late events from a replaced socket, even while close is pending.
    function reset() {
      clearTimeout(watchdog);
      const old = socket;
      socket = null;
      old?.close();
    }
    function reconnect() {
      if (disposed) return;
      reset();
      O(false);
      clearTimeout(retry);
      const delay = Math.min(6000, 500 * 2 ** Math.min(failures++, 4));
      retry = setTimeout(connect, delay + Math.random() * 350);
    }
    function arm(ms) {
      clearTimeout(watchdog);
      watchdog = setTimeout(reconnect, ms);
    }
    function resume() {
      if (!disposed && !fetching && !socket && !document.hidden) connect();
    }
    async function connect() {
      if (disposed || fetching || socket) return;
      clearTimeout(retry);
      fetching = true;
      try {
        const m = await request("matches");
        if (disposed) return;
        M(m.ai);
        setSummary(m.summary);
        C((list) => m.chat.reduce(mergeMessage, list));
        L(m.leaders);
        const head = m.recent[0].seq;
        // Keep the cursor across HTTP failures so replay always starts at the first missing ball.
        if (!seq || head < seq) {
          B(m.deliveries);
          seq = head;
        } else {
          const rows = new Map(m.deliveries.map((x) => [x.seq, x]));
          B((list) => list.map((d) => rows.get(d.seq) || d));
        }
        const current = new WebSocket(
          (location.protocol === "https:" ? "wss://" : "ws://") +
            location.host +
            "/ws?matchId=demo&since=" +
            seq,
        );
        socket = current;
        arm(12000);
        current.onopen = () => {
          if (socket !== current) return;
          arm(8500);
          if (seq === head) O(true);
          S((x) => x + 1);
        };
        current.onclose = current.onerror = () => {
          if (socket === current) reconnect();
        };
        current.onmessage = (e) => {
          if (socket !== current) return;
          let x;
          try {
            x = JSON.parse(e.data);
          } catch {
            return reconnect();
          }
          if (x.type === "ball" && x.seq > seq) {
            if (x.seq !== seq + 1) return reconnect();
            seq = x.seq;
            arm(8500);
            if (seq >= head) {
              failures = 0;
              O(true);
            }
            B((list) =>
              list.at(-1)?.inning === x.inning ? [...list, x] : [x],
            );
          }
          if (x.type === "summary") setSummary(x.summary);
          if (x.type === "chat") C((list) => mergeMessage(list, x));
          if (x.type === "leaderboard") {
            L(x.leaders);
            S((n) => n + 1);
          }
          if (x.type === "commentary")
            B((list) =>
              list.map((y) =>
                y.seq === x.seq ? { ...y, commentary: x.commentary } : y,
              ),
            );
        };
      } catch {
        reconnect();
      } finally {
        fetching = false;
      }
    }
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    connect();
    return () => {
      disposed = true;
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
      clearTimeout(retry);
      reset();
    };
  }, []);
  useEffect(() => {
    if (!demo) return;
    const nextBall = () => {
      const x = bowl(b);
      if (x.end) setSummary(recap([...balls, x]));
      B((a) => (b.end ? [x] : [...a, x]));
      if (x.complete || x.end) {
        let total = mine.total;
        const picks = mine.picks.map((p) => {
          if (p.innings !== x.inning) return p;
          if (x.end && p.over > x.over) return { ...p, voided: 1 };
          if (p.over !== x.over) return p;
          const score = points(p.bucket, x.overRuns);
          total += score;
          L([{ uid: 0, name: guest.current.name, points: total }]);
          return { ...p, score, actual: x.overRuns };
        });
        P({ total, picks });
      }
    };
    if (step) {
      advance(0);
      nextBall();
      return;
    }
    if (paused) return;
    const timer = setTimeout(nextBall, 2500);
    return () => clearTimeout(timer);
  }, [b, paused, mine, step]);
  useEffect(() => {
    if (!demo && b)
      try {
        localStorage.setItem("score", JSON.stringify(b));
      } catch {}
  }, [b]);
  useEffect(() => {
    if (demo || !auth) return;
    const id = ++latest.current;
    request(root + "predictions/me")
      .then((x) => {
        if (id === latest.current) P(x);
      })
      .catch(() => {
        if (id === latest.current)
          N("Could not refresh your picks. Reconnect or sign in again.");
      });
    return () => {
      latest.current++;
    };
  }, [auth, sync, b?.over, b?.inning]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => N(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);
  async function run(fn) {
    D(true);
    E("");
    try {
      await fn();
    } catch (e) {
      if (mode) E(e.message);
      else N(e.message);
    } finally {
      D(false);
    }
  }
  function open(mode) {
    E("");
    F(mode);
    window.scrollTo(0, 0);
  }
  function predict(target, bucket) {
    if (!auth) {
      open("login");
      return;
    }
    if (!bucket) return;
    run(async () => {
      const data = { ...target, bucket };
      try {
        const saved = demo ? data : await request(root + "predictions", data);
        latest.current++;
        P((a) => ({
          ...a,
          picks: [
            saved,
            ...a.picks.filter((p) => keyFor(p) !== keyFor(saved)),
          ].slice(0, 20),
        }));
        N("Saved · Over " + target.over + " · " + bucket + " runs");
      } finally {
        S((i) => i + 1);
      }
    });
  }
  function submit(e, form) {
    e.preventDefault();
    const f = form || e.currentTarget;
    if (!f.reportValidity()) return;
    const data = Object.fromEntries(new FormData(f));
    run(async () => {
      if (demo) {
        if (mode === "signup" && data.name?.trim())
          guest.current.name = data.name.trim();
        A({ user: { ...guest.current } });
      } else {
        const loggedIn = await request("auth/" + mode, data);
        sessionEpoch.current++;
        A(loggedIn);
      }
      open("");
      if (!website) go(0);
      if (!demo && mode === "signup") N("Account created.");
    });
  }
  function save(e, form) {
    e.preventDefault();
    const f = form || e.currentTarget;
    if (!f.reportValidity()) return;
    const data = Object.fromEntries(new FormData(f));
    run(async () => {
      if (!data.name.trim()) throw Error("Enter a name");
      if (demo) {
        guest.current = { ...guest.current, ...data, name: data.name.trim() };
        A({ user: guest.current });
        L((a) => a.map((x) => ({ ...x, name: guest.current.name })));
      } else A(await request("profile", data));
      N("Profile saved");
      go(5);
    });
  }
  function logout() {
    drawer.current?.close();
    run(async () => {
      if (!demo) await request("auth/logout", {});
      clearSession(0);
      N("Signed out");
      if (demo) {
        L([]);
        C([]);
      }
      window.scrollTo(0, 0);
    });
  }
  function sendMessage(container) {
    if (busy || !online) return;
    const field = container.querySelector("input");
    const value = field.value.trim();
    if (!value) {
      N(page === 3 ? "Enter a message" : "Enter a question");
      field.focus();
      return;
    }
    const data = { [field.name]: value };
    run(async () => {
      if (page === 3) {
        if (demo)
          C((a) => [...a, { id: Date.now(), name: "You", text: data.text }]);
        else {
          const message = await request(root + "chat", data);
          C((a) => mergeMessage(a, message));
        }
        if (field.value.trim() === value) field.value = "";
      } else {
        let top = Math.max(...Object.values(b.bat));
        const response = demo
          ? {
              answer:
                extraAnswer(question, balls) ||
                new Map([
                  [
                    "score",
                    b.runs + "/" + b.wickets + " after " + b.overs + " overs",
                  ],
                  ["wickets", b.wickets + " wickets"],
                  ["rate", b.rate + " runs per over"],
                  ["last", b.batter + " • " + b.event],
                  [
                    "top scorer",
                    Object.keys(b.bat)
                      .filter((k) => b.bat[k] === top)
                      .join(", ") +
                      " — " +
                      top +
                      " runs",
                  ],
                ]).get(question.trim().toLowerCase().replace("?", "")) ||
                "Try one of the available questions in this offline demo.",
              seq: b.seq,
            }
          : await request(root + "ask", data);
        Q({ ...response, question: value });
        ask((current) => (current.trim() === value ? "" : current));
      }
    });
  }
  if (!website && !ready) return <main role="status">Opening CricPulse…</main>;
  if (!website && !auth && (b || navigator.onLine))
    return <Login {...{ mode, open, submit, busy, error, demo }} app />;
  if (!b) {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem("score"));
    } catch {}
    return (
      <main>
        <h1>CricPulse</h1>
        {saved && (
          <>
            <h2>Saved score · {saved.inning % 2 ? "India" : "Australia"}</h2>
            <h1>
              {saved.runs}/{saved.wickets} • {saved.overs} overs
            </h1>
            <p>{new Date(saved.time).toLocaleString()}</p>
          </>
        )}
        <p role="status">Connecting to the match… Retrying automatically.</p>
      </main>
    );
  }
  if (mode === "login" || mode === "signup")
    return <Login {...{ mode, open, submit, busy, error, demo }} />;
  const figures = stats(balls);
  const controls = demo && (
    <div className="demoControls" role="group" aria-label="Simulator controls">
      <button onClick={() => advance(1)}>
        Next ball <ArrowRight />
      </button>
      <button onClick={() => pause(!paused)}>
        {paused ? <Play /> : <Pause />}
        {paused ? "Resume" : "Pause"}
      </button>
    </div>
  );
  const prediction = {
    controls,
    b,
    mine,
    auth,
    submit: predict,
    busy,
    online,
    go,
  };
  return (
    <>
      <header className={website ? "" : "appShell"}>
        <div className="container">
          <button className="logo" onClick={() => go(0)}>
            <i />
            Cric<span>Pulse</span>
          </button>
          <nav aria-label="Match navigation" className={website ? "" : "dock"}>
            {tabs.map(([name, Icon], i) => (
              <button
                key={name}
                aria-current={page === i ? "page" : undefined}
                onClick={() => go(i)}
              >
                <span className="tabGlyph">
                  <Icon />
                </span>
                {website
                  ? name
                  : ["Match", "Score", "Predict", "Chat", "Ask AI"][i]}
              </button>
            ))}
          </nav>
          <div className="actions">
            {auth ? (
              !website && (
                <button
                  aria-label="Dashboard"
                  title="Dashboard"
                  className="avatar"
                  onClick={() => go(5)}
                >
                  {auth.user.name.slice(0, 2).toUpperCase()}
                </button>
              )
            ) : (
              <button
                className="action"
                disabled={!ready}
                onClick={() => open("login")}
              >
                Sign in
              </button>
            )}
            {website && (
              <button
                className={website ? "menuTrigger webMenu" : "menuTrigger"}
                data-signed-in={!!auth}
                aria-label="Open menu"
                aria-haspopup="dialog"
                onClick={() => drawer.current.showModal()}
              >
                <Menu />
              </button>
            )}{" "}
          </div>
        </div>
        {website && (
          <dialog
            ref={drawer}
            className="drawer"
            aria-label="Match menu"
            onClick={(e) => {
              if (
                e.target === e.currentTarget &&
                e.clientX < e.currentTarget.getBoundingClientRect().left
              )
                e.currentTarget.close();
            }}
          >
            <div className="heading">
              <strong>Match menu</strong>
              <button
                aria-label="Close menu"
                onClick={() => drawer.current.close()}
              >
                <X />
              </button>
            </div>
            <div className="routes">
              {[
                ...(auth ? [["My dashboard", ChartNoAxesColumn, 5]] : []),
                ...tabs.map(([title, Icon], i) => [title, Icon, i]),
                ["Commentary", Activity, 8],
                ["Squads", Users, 7],
                ...(auth ? [["Profile", UserRound, 6]] : []),
                ["Help", CircleHelp, 9],
                ["Contact us", MessageSquareText, 10],
              ].map(([title, Icon, dest]) => {
                return (
                  <button
                    key={title}
                    aria-current={page === dest ? "page" : undefined}
                    onClick={() => go(dest)}
                  >
                    <Icon />
                    {title}
                  </button>
                );
              })}
            </div>
            {website && !auth && (
              <button
                className="action"
                disabled={!ready}
                onClick={() => {
                  drawer.current.close();
                  open("login");
                }}
              >
                <UserRound />
                Sign in
              </button>
            )}
            {auth && (
              <button className="exitFan" onClick={logout} disabled={busy}>
                <LogOut />
                Sign out
              </button>
            )}
          </dialog>
        )}
        {page !== 5 && page !== 6 && (
          <PulseBar
            {...{ b, go, page }}
            status={
              !online ? "Offline" : paused ? "Paused" : demo ? "Demo" : "Live"
            }
          />
        )}
      </header>
      <main key={page} className="matchView">
        {(page === 5 || page === 6) && (
          <div className="sub">
            <PageTitle back={back}>
              {page === 5 ? "Dashboard" : "Profile"}
            </PageTitle>
          </div>
        )}
        {page === 9 || page === 10 ? (
          <Support
            user={auth?.user}
            request={request}
            page={page}
            back={back}
            go={go}
          />
        ) : page === 8 ? (
          <section>
            <PageTitle back={back}>Commentary</PageTitle>
            <p>
              {demo || !ai
                ? "Based on simulated deliveries"
                : "AI lines are labelled when available"}{" "}
              · Innings {b.inning}
            </p>
            <Feed balls={balls} />
          </section>
        ) : page === 7 ? (
          <Squads {...{ b, figures, go, back }} />
        ) : page >= 5 && auth ? (
          <Account
            {...{
              user: auth.user,
              mine,
              leaders,
              go,
              installed: !website,
              save,
              busy,
              verify: (code) =>
                run(async () => {
                  if (code) {
                    A(await request("auth/email/confirm", { code }));
                    N("Email verified");
                  } else {
                    await request("auth/email/send", {});
                    N("Check your inbox. Code valid for 10 minutes.");
                  }
                }),
              profile: page === 6,
              demo,
            }}
          >
            <HistoryRows
              mine={{ ...mine, picks: mine.picks.slice(0, 5) }}
              b={b}
              includeNext
            />
          </Account>
        ) : page >= 5 ? (
          <button onClick={() => open("login")}>Sign in</button>
        ) : page === 0 ? (
          <Hero {...{ b, balls, online, paused }} />
        ) : (
          <div className="sub">
            <PageTitle back={back}>{tabs[page][0]}</PageTitle>
          </div>
        )}
        <div className={"layout page" + page}>
          {page === 0 && (
            <>
              <div className="stack">
                <Batting b={b} stats={figures} go={go} />
                <Feed balls={balls} />
              </div>
              <aside className="stack">
                <Prediction
                  key={auth?.user.id ?? "guest"}
                  {...prediction}
                  short
                />
                {summary && (
                  <article>
                    <small>
                      {summary.ai ? "AI picks" : "Highlights"} · Innings{" "}
                      {summary.inning}
                    </small>
                    <h2>
                      {summary.inning % 2 ? "India" : "Australia"} finished on{" "}
                      {summary.score}
                    </h2>
                    <ul>
                      {summary.lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </article>
                )}
                <Ranks leaders={leaders.slice(0, 5)} auth={auth} />
                <button className="link" onClick={() => go(4)}>
                  <Sparkles />
                  Ask the match
                  <ArrowRight />
                </button>
              </aside>
            </>
          )}
          {page === 1 && (
            <>
              <div className="stack">
                <Batting full b={b} stats={figures} />
                <Chart totals={figures.totals} />
              </div>
              <div className="stack">
                <article>
                  <h2>
                    <Activity />
                    Innings stats
                  </h2>
                  {[
                    ["Runs", b.runs],
                    ["Wickets", b.wickets],
                    [
                      "Extras",
                      balls.filter((x) => ["Wd", "Nb"].includes(x.event))
                        .length,
                    ],
                    ["Fours", balls.filter((x) => x.event === 4).length],
                    ["Sixes", balls.filter((x) => x.event === 6).length],
                    ["Run rate", b.rate],
                  ].map(([n, v]) => (
                    <div className="result" key={n}>
                      {n}
                      <b>{v}</b>
                    </div>
                  ))}
                </article>
              </div>
            </>
          )}
          {page === 2 && (
            <>
              <div className="stack">
                <Prediction key={auth?.user.id ?? "guest"} {...prediction} />
                <article>
                  <h2>
                    <History />
                    My predictions
                  </h2>
                  <p>
                    {mine.picks.length
                      ? "Your latest 20 picks. Results arrive when each over ends."
                      : "Lock a pick to track your results here."}
                  </p>
                  <HistoryRows mine={mine} b={b} />
                  {mine.picks
                    .filter((x) => keyFor(x) === keyFor(targetFor(b)))
                    .map((x) => (
                      <div className="result" key="saved">
                        Over {x.over} · {x.bucket} runs <em>Saved</em>
                      </div>
                    ))}
                </article>
              </div>
              <Ranks leaders={leaders} auth={auth} />
            </>
          )}
          {(page === 3 || page === 4) && (
            <>
              <article className="talk">
                {page === 3 ? (
                  <>
                    <h2>
                      <MessagesSquare />
                      Match room
                    </h2>
                    <p>
                      {demo
                        ? "Preview messages stay on this device."
                        : "Share a reaction with other fans."}
                    </p>
                  </>
                ) : (
                  <>
                    <h2>
                      <Sparkles />
                      Ask the match
                    </h2>
                    <p>
                      {demo || !ai
                        ? "Basic mode • Pick a question about this innings."
                        : "Answers use recorded deliveries from this innings."}
                    </p>
                    <div className="filters">
                      {["Top scorer", "Score", "Wickets", "Rate", "Last"].map(
                        (q) => (
                          <button
                            key={q}
                            onClick={() => ask(q)}
                            aria-pressed={q === question}
                          >
                            {q}
                          </button>
                        ),
                      )}
                    </div>
                    {answer && (
                      <div className="reply" role="status">
                        <p>{answer.question}</p>
                        <strong>{answer.answer}</strong>
                        <p>Through delivery #{answer.seq}</p>
                      </div>
                    )}
                  </>
                )}
                {auth ? (
                  <div
                    className="composer"
                    role="group"
                    aria-label={page === 3 ? "New message" : "Match question"}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        e.target.tagName === "INPUT" &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        if (!e.repeat) sendMessage(e.currentTarget);
                      }
                    }}
                  >
                    {page === 3 ? (
                      <input
                        key="chat"
                        name="text"
                        aria-label="Chat"
                        placeholder="Message…"
                        maxLength="280"
                        required
                      />
                    ) : (
                      <input
                        key="ask"
                        name="question"
                        aria-label="Ask AI"
                        value={question}
                        onChange={(e) => ask(e.target.value)}
                        maxLength="300"
                        placeholder="Ask here…"
                        required
                      />
                    )}
                    {page === 4 && <Voice ask={ask} notify={N} />}
                    <button
                      className="primary"
                      type="button"
                      aria-label="Send"
                      onClick={(e) =>
                        sendMessage(e.currentTarget.parentElement)
                      }
                      disabled={busy || !online}
                    >
                      <Send />
                    </button>
                  </div>
                ) : (
                  <button className="primary" onClick={() => open("login")}>
                    Sign in to participate
                  </button>
                )}
                {page === 3 && (
                  <div className="messages">
                    {!chat.length && <p>Be the first to say hello.</p>}
                    {[...chat].reverse().map((x) => (
                      <div className="message" key={x.id}>
                        <b>{x.name}</b> {x.text}
                      </div>
                    ))}
                  </div>
                )}
              </article>
              <article>
                <h2>
                  <Radio />
                  Latest delivery
                </h2>
                <div className="row">
                  <Chip x={b} />
                  <b>
                    {bowlerFor(b)} to {b.batter}
                  </b>
                </div>
                <button className="more" onClick={() => go(0)}>
                  Back to match <ArrowRight />
                </button>
              </article>
            </>
          )}
        </div>
        {website ? (
          <footer className="aboutSite">
            <section>
              <div className="logo">
                <i />
                Cric<span>Pulse</span>
              </div>
              <p>
                CricPulse brings the scorecard, ball-by-ball commentary and fan
                chat together for a simulated T20 match. Joining halfway
                through? Catch up on the latest wickets and boundaries, or ask
                who’s leading the scoring.
              </p>
              <p>
                Before the next over starts, pick a run range. When the over
                ends, see how close you came and check your place on the
                leaderboard.
              </p>
              <SupportLinks go={go} />
            </section>
            <section className="getApp">
              <h2>
                <Download />
                Get the CricPulse app
              </h2>
              <p>
                Open CricPulse from your home screen and check the last saved
                score even when you’re offline.
              </p>
              <button
                className="action"
                onClick={async () => {
                  const event = installEvent;
                  installEvent = null;
                  if (event) {
                    try {
                      await event.prompt();
                      return;
                    } catch {}
                  }
                  open("install");
                }}
              >
                <Download />
                Install app
              </button>
            </section>
          </footer>
        ) : (
          <footer>
            <SupportLinks go={go} />
            CricPulse · T20 simulator{" "}
            {demo
              ? "· Offline preview"
              : ai
                ? "· AI configured"
                : "· Basic mode"}
            {auth && (page === 5 || page === 6) && (
              <button className="exitFan" onClick={logout} disabled={busy}>
                <LogOut />
                Sign out
              </button>
            )}
          </footer>
        )}
      </main>
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
      {mode === "install" && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => open("")}
        >
          <div className="heading">
            <h2>Install CricPulse</h2>
            <button aria-label="Close" onClick={() => open("")}>
              <X />
            </button>
          </div>
          {demo && (
            <p>
              <em>Offline preview</em> · Installation will be available on the
              hosted website.
            </p>
          )}
          <p>
            CricPulse installs as a web app. On desktop, use the install icon in
            Chrome or Edge when available.
          </p>
          <p>
            In Android Chrome, open the menu and select Install app or Add to
            Home screen.
          </p>
          <p>On iPhone use Safari → Share → Add to Home Screen.</p>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (!demo) playIntro(document.getElementById("root"), !website);
