import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
function App() {
  const [balls, B] = state([]),
    [online, O] = state(false),
    [chat, C] = state([]),
    [leaders, L] = state([]),
    [meta, M] = state({}),
    [tab, T] = state("Predict"),
    [auth, A] = state(null),
    [mode, F] = state(""),
    [notice, N] = state(""),
    [answer, Q] = state(""),
    [busy, D] = state(false),
    [pick, P] = state(null);
  async function post(path, data) {
    const r = await fetch("/api/" + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + auth?.token,
      },
      body: JSON.stringify(data),
    });
    const x = await r.json();
    if (!r.ok) {
      if (r.status === 401) A(null);
      throw Error(x.error);
    }
    return x;
  }
  useEffect(() => {
    let seq = 0,
      ws,
      timer;
    async function connect() {
      try {
        const m = await (await fetch("/api/matches")).json();
        M(m);
        C(m.chat);
        L(m.leaders);
        if (!seq || m.recent[0].seq < seq) {
          B(m.recent);
          seq = m.recent[0].seq;
        }
        ws = new WebSocket(
          (location.protocol === "https:" ? "wss://" : "ws://") +
            location.host +
            "/ws?matchId=demo&since=" +
            seq,
        );
        ws.onopen = () => O(true);
        ws.onclose = () => {
          O(false);
          timer = setTimeout(connect, 1500);
        };
        ws.onmessage = (e) => {
          const x = JSON.parse(e.data);
          if (x.type === "ball" && x.seq > seq) {
            if (x.seq !== seq + 1) {
              ws.close();
              return;
            }
            seq = x.seq;
            B((a) => [x, ...a].slice(0, 30));
          }
          if (x.type === "chat") C((a) => [...a, x].slice(-30));
          if (x.type === "leaderboard") L(x.leaders);
          if (x.type === "commentary")
            B((a) =>
              a.map((b) =>
                b.seq === x.seq ? { ...b, commentary: x.commentary } : b,
              ),
            );
        };
      } catch {
        timer = setTimeout(connect, 2000);
      }
    }
    connect();
    return () => {
      clearTimeout(timer);
      ws?.close();
    };
  }, []);
  async function run(fn) {
    D(true);
    N("");
    try {
      await fn();
    } catch (e) {
      N(e.message);
    } finally {
      D(false);
    }
  }
  const b = balls[0];
  useEffect(() => {
    if (b)
      try {
        localStorage.setItem("score", JSON.stringify(b));
      } catch {}
  }, [b]);
  if (!b) {
    try {
      const saved = JSON.parse(localStorage.getItem("score"));
      if (saved)
        return (
          <main>
            <h1>CricPulse • Saved score</h1>
            <p>
              Reconnecting… Last update {new Date(saved.time).toLocaleString()}
            </p>
            <h2>
              {saved.inning % 2 ? "India" : "Australia"} {saved.runs}/
              {saved.wickets} • {saved.overs} overs
            </h2>
          </main>
        );
    } catch {}
  }
  if (!b)
    return (
      <main role="status">
        Connecting to CricPulse… Retrying automatically.
      </main>
    );
  const over = b.end ? 1 : b.over + 1,
    inning = b.inning + Number(b.end),
    locked = pick?.innings === inning && pick.over === over;
  const current = balls.filter((x) => x.inning === b.inning);
  function chip(x) {
    return (
      <span key={x.seq} className={"ball v" + x.event}>
        {x.event}
      </span>
    );
  }
  function submit(e) {
    e.preventDefault();
    const f = e.currentTarget,
      data = Object.fromEntries(new FormData(f));
    run(async () => {
      if (mode) {
        A(await post("auth/" + mode, data));
        F("");
        return;
      }
      if (tab === "Chat") await post("matches/demo/chat", data);
      else {
        const x = await post("matches/demo/ask", data);
        Q(x.answer + " • Ball #" + x.seq);
      }
      f.reset();
    });
  }
  return (
    <>
      <header>
        <div>
          <strong>
            <svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true">
              <path
                d="M1 15H9L14 4L21 24L26 15H35"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
            </svg>
            CricPulse
          </strong>
          <small>EVERY BALL. EVERY BEAT.</small>
          <button
            disabled={busy}
            onClick={() =>
              auth
                ? run(async () => {
                    await post("auth/logout", {});
                    A(null);
                    P(null);
                    Q("");
                  })
                : (F("login"), N(""))
            }
          >
            {auth ? "Sign out" : "Sign in"}
          </button>
        </div>
      </header>
      <main>
        <div className="line">
          <h1>Match centre</h1>
          <b className={online ? "green" : ""}>
            {online ? "● LIVE" : "Reconnecting…"}
          </b>
        </div>
        <section className="hero">
          <div className="label">T20 SIMULATION　 /　 INNINGS {b.inning}</div>
          <h2>
            {b.inning % 2 ? "India" : "Australia"}{" "}
            <em>vs {b.inning % 2 ? "Australia" : "India"}</em>
          </h2>
          <div className="score">
            {b.runs}
            <i>/</i>
            {b.wickets} <em>{b.overs} overs</em>
          </div>
          <div className="strip">
            <div>
              Run rate <b>{b.rate}</b>
            </div>
            <div>
              This over{" "}
              {current
                .filter((x) => x.over === b.over)
                .reverse()
                .map(chip)}
            </div>
          </div>
        </section>
        <div className="grid">
          <article>
            <nav>
              {["Predict", "Ranks", "Chat", "Ask AI"].map((x) => (
                <button
                  key={x}
                  aria-pressed={tab === x}
                  onClick={() => {
                    T(x);
                    N("");
                  }}
                >
                  {x}
                </button>
              ))}
            </nav>
            <div className="inner">
              {tab === "Predict" &&
                (over > 20 ? (
                  <p>Predictions reopen next innings.</p>
                ) : (
                  <>
                    <div className="label">OVER {over}　 /　 NEXT UP</div>
                    <h2>How many runs?</h2>
                    <div className="choices">
                      {meta.buckets.map((bucket) => (
                        <button
                          key={bucket}
                          disabled={!online || busy || locked}
                          aria-pressed={locked && pick.bucket === bucket}
                          onClick={() =>
                            auth
                              ? run(async () =>
                                  P(
                                    await post("matches/demo/predictions", {
                                      innings: inning,
                                      over,
                                      bucket,
                                    }),
                                  ),
                                )
                              : F("login")
                          }
                        >
                          {bucket}
                        </button>
                      ))}
                    </div>
                    <p>
                      {locked
                        ? "Prediction saved • " + pick.bucket + " runs"
                        : "10 points for an exact pick, 3 for one bucket away."}
                    </p>
                  </>
                ))}
              {tab === "Ranks" && (
                <>
                  <h2>Leaderboard</h2>
                  {!leaders.length && (
                    <p>Results appear after the first predicted over.</p>
                  )}
                  {leaders.map((x, i) => (
                    <p key={x.uid}>
                      {i + 1}. {x.name} • {x.points} pts
                    </p>
                  ))}
                </>
              )}
              {tab === "Chat" && (
                <div className="messages">
                  {!chat.length && <p>Start the conversation.</p>}
                  {[...chat].reverse().map((x) => (
                    <p key={x.id}>
                      <b>{x.name}</b> {x.text}
                    </p>
                  ))}
                </div>
              )}
              {tab === "Ask AI" && (
                <>
                  <h2>Ask the match</h2>
                  <p>Try “Top scorer”, “Score”, “Rate”, “Wickets” or “Last”.</p>
                  <p role="status">{answer}</p>
                </>
              )}
              {["Chat", "Ask AI"].includes(tab) &&
                (auth ? (
                  <form onSubmit={submit}>
                    <input
                      aria-label={tab}
                      name={tab === "Chat" ? "text" : "question"}
                      maxLength="280"
                      placeholder={
                        tab === "Chat"
                          ? "Share a reaction"
                          : "Ask about this innings"
                      }
                      required
                    />
                    <button disabled={busy}>Send</button>
                  </form>
                ) : (
                  <button onClick={() => F("login")}>
                    Sign in to participate
                  </button>
                ))}
              {!mode && <p role="status">{notice}</p>}
              <footer>
                {meta.ai ? "AI configured" : "Basic mode • AI provider offline"}
              </footer>
            </div>
          </article>
          <article className="feed">
            <div className="line">
              <h2>Ball by ball</h2>
              <small>NEWEST FIRST</small>
            </div>
            {current.slice(0, 12).map((x) => (
              <div className="row" key={x.seq}>
                <em>{x.overs}</em>
                {chip(x)}
                <div>
                  <b>{x.batter}</b>
                  <div>
                    {x.commentary ||
                      {
                        W: "Wicket!",
                        Wd: "Wide • one extra",
                        Nb: "No ball • one extra",
                        0: "Dot ball",
                        1: "Single",
                        4: "Four!",
                        6: "Six!",
                      }[x.event] ||
                      x.event + " runs"}
                  </div>
                </div>
              </div>
            ))}
          </article>
        </div>
      </main>
      {mode && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => F("")}
        >
          <div className="line">
            <h2>{mode === "login" ? "Sign in" : "Create account"}</h2>
            <button onClick={() => F("")} aria-label="Close">
              ×
            </button>
          </div>
          <form onSubmit={submit}>
            {mode === "signup" && (
              <label>
                Name
                <input name="name" maxLength="32" required />
              </label>
            )}
            <label>
              Email
              <input type="email" name="email" required />
            </label>
            <label>
              Password
              <input type="password" name="password" minLength="8" required />
            </label>
            <p role="alert">{notice}</p>
            <button disabled={busy}>Continue</button>
          </form>
          <button
            onClick={() => {
              F(mode === "login" ? "signup" : "login");
              N("");
            }}
          >
            {mode === "login" ? "Create account" : "Back to sign in"}
          </button>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
