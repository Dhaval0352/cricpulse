import React, { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  LogOut,
  Target,
  Trophy,
  UserRound,
  Radio,
} from "lucide-react";
export function Login({ mode, open, submit, busy, error, demo, app }) {
  const [visible, show] = useState(false);
  const signup = mode === "signup";
  return (
    <main className="login">
      <section className="poster">
        {app ? (
          <strong className="access">T20 • FAN ACCESS</strong>
        ) : (
          <button onClick={() => open("")}>
            <ArrowLeft />
            Match centre
          </button>
        )}
        <div>
          <small>T20 • FAN ACCESS</small>
          <h1>
            Every ball.
            <br />
            <em>Every beat.</em>
          </h1>
          <p>Call the next over. Follow your points. Join the match room.</p>
        </div>
      </section>
      <section className="credentials">
        <div className="logo">
          <i />
          Cric<span>Pulse</span>
        </div>
        <h2>{signup ? "Create your account" : "Welcome back"}</h2>
        <p>
          {demo
            ? "Offline preview • Sample account only."
            : signup
              ? "Pick a name other fans will see."
              : "Sign in to track your predictions."}
        </p>
        <form onSubmit={submit} key={mode}>
          {signup && (
            <label>
              Display name
              <input
                name="name"
                autoComplete="nickname"
                maxLength="32"
                placeholder="Your name"
                required
                defaultValue={demo ? "Demo Fan" : ""}
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              readOnly={demo}
              defaultValue={demo ? "fan@example.test" : ""}
            />
          </label>
          <label>
            Password
            <div className="pwd">
              <input
                name="password"
                required
                minLength="8"
                maxLength="128"
                autoComplete={signup ? "new-password" : "current-password"}
                placeholder="At least 8 characters"
                type={visible ? "text" : "password"}
                readOnly={demo}
                defaultValue={demo ? "demo-only" : ""}
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {error && <p role="alert">{error}</p>}
          <button
            type={demo ? "button" : "submit"}
            onClick={demo ? (e) => submit(e, e.currentTarget.form) : undefined}
            className="primary wide"
            disabled={busy}
          >
            {busy
              ? "Please wait…"
              : demo
                ? "Enter demo"
                : signup
                  ? "Create account"
                  : "Continue"}
            <ArrowRight />
          </button>
        </form>
        <div className="switch">
          {signup ? "Already a fan?" : "New to CricPulse?"}{" "}
          <button
            className="more"
            onClick={() => open(signup ? "login" : "signup")}
          >
            {signup ? "Sign in" : "Create account"}
          </button>
        </div>
      </section>
    </main>
  );
}
export function Account({
  user,
  mine,
  leaders,
  b,
  go,
  logout,
  save,
  busy,
  verify,
  profile,
  children,
  demo,
}) {
  const done = mine.picks.filter((x) => x.score != null);
  const rank = leaders.findIndex((x) => x.uid === user.id);
  return (
    <>
      <div className="accountHead">
        <div className="identity">
          <strong>{user.name.slice(0, 2).toUpperCase()}</strong>
          <div>
            <small>
              {demo ? "LOCAL DEMO" : user.role.toUpperCase()} •{" "}
              {user.team === "Neutral" ? "Cricket fan" : user.team + " fan"}
            </small>
            <h1>{user.name}</h1>
          </div>
        </div>
        {logout && (
          <button className="action" onClick={() => go(profile ? 5 : 6)}>
            <UserRound />
            {profile ? "Dashboard" : "Edit profile"}
          </button>
        )}
      </div>
      <div className={profile ? "layout" : "layout fanBoard"}>
        {profile ? (
          <article>
            <h2>Profile settings</h2>
            {!demo && (
              <section className="emailCheck">
                <strong>
                  {user.emailVerified ? "Email verified" : "Email not verified"}
                </strong>
                {!user.emailVerified &&
                  (user.verificationAvailable ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        verify(e.currentTarget.elements.otp.value);
                      }}
                    >
                      <button
                        className="more"
                        type="button"
                        disabled={busy}
                        onClick={() => verify()}
                      >
                        Send code to {user.email}
                      </button>
                      <label>
                        6-digit email code
                        <input
                          required
                          inputMode="numeric"
                          name="otp"
                          autoComplete="one-time-code"
                          maxLength={6}
                          pattern="[0-9]{6}"
                        />
                      </label>
                      <button className="action" disabled={busy}>
                        Verify email
                      </button>
                    </form>
                  ) : (
                    <p>Email verification is currently unavailable.</p>
                  ))}
              </section>
            )}
            <form onSubmit={save}>
              <label>
                Display name
                <input
                  name="name"
                  maxLength="32"
                  required
                  defaultValue={user.name}
                />
              </label>
              <label>
                Email address
                <input readOnly value={user.email} />
              </label>
              <label>
                Favourite team
                <select name="team" defaultValue={user.team}>
                  {["Neutral", "India", "Australia"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <p>
                {demo
                  ? "Changes last until this preview closes."
                  : "Your display name is public. Your email stays private."}
              </p>
              <button
                type={demo ? "button" : "submit"}
                onClick={
                  demo ? (e) => save(e, e.currentTarget.form) : undefined
                }
                disabled={busy}
                className="primary wide"
              >
                Save changes
              </button>
            </form>
          </article>
        ) : (
          <article>
            <h2>
              <Trophy />
              My dashboard
            </h2>
            <div className="numbers">
              {[
                ["Points", mine.total],
                ["Top 50 rank", rank < 0 ? "—" : "#" + (rank + 1)],
                [
                  "Exact picks",
                  done.filter((x) => x.score === 10).length + "/" + done.length,
                ],
              ].map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <p>
              Exact picks count settled results in your latest 20 predictions.
            </p>
          </article>
        )}
        <div className="stack matchSummary">
          <article>
            <h2>
              <Radio />
              Match centre
            </h2>
            <h3>
              {b.inning % 2 ? "India" : "Australia"} {b.runs}/{b.wickets}{" "}
              <small>{b.overs} overs</small>
            </h3>
            <div className="inningsInfo">
              <span>
                Run rate <b>{b.rate}</b>
              </span>
              <span>
                {b.end ? (
                  "Innings complete"
                ) : (
                  <>
                    <b>{120 - b.legal}</b> balls left
                  </>
                )}
              </span>
            </div>
            <button className="more" onClick={() => go(0)}>
              Watch live <ArrowRight />
            </button>
          </article>
          {logout && (
            <button className="exitFan" onClick={logout} disabled={busy}>
              <LogOut />
              Sign out
            </button>
          )}
        </div>
        {!profile && (
          <article className="pickLog">
            <h2>
              <Target />
              Recent predictions
            </h2>
            {children}
            {!mine.picks.length && (
              <p>
                Your first pick will appear here. Choose a range before the over
                starts.
              </p>
            )}
            <button className="more" onClick={() => go(2)}>
              Open predictions <ArrowRight />
            </button>
          </article>
        )}
      </div>
    </>
  );
}
