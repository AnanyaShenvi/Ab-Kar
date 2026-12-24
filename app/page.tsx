"use client";
import {
  Destination,
  MatchCard,
  Meeting,
  Breakdown,
  money,
  time,
} from "./ride-ui";
import { useState, useEffect } from "react";
import { Brand, Hero, TabIcon } from "./art";
import { api } from "../client";
function image(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
export default function Page() {
  const [d, set] = useState<any>({}),
    [tab, go] = useState(0),
    [msg, say] = useState(""),
    [sent, send] = useState(false);
  async function refresh() {
    const key = new URLSearchParams(location.search).get("family");
    set(await api(key ? "family" : "read", { key }));
  }
  useEffect(() => {
    const load = () => refresh().catch((e) => say(e.message));
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, []);
  async function act(a: string, b: any = {}, next = tab) {
    try {
      say("Please wait…");
      const x = await api(a, b);
      if (a === "send" && x.sent) send(true);
      if (["logout", "delete", "login"].includes(a)) send(false);
      await refresh();
      go(next);
      say(
        x.sent
          ? a === "send" && process.env.NODE_ENV !== "production"
            ? ""
            : "Code requested"
          : a === "report"
            ? "Report submitted"
            : a === "distance"
              ? "Distance saved"
              : "",
      );
      window.scrollTo(0, 0);
    } catch (e: any) {
      say(e.message);
    }
  }
  const { me: m, trip: t, current: r, dashboard: h } = d;
  const areas = d.areas?.map((x: any) => <option key={x.id}>{x.id}</option>);
  const field = (
    title: string,
    name: string,
    type = "text",
    value: any = "",
  ) => (
    <label>
      {title}
      <input
        inputMode={
          name === "amount"
            ? "decimal"
            : ["code", "pin"].includes(name)
              ? "numeric"
              : undefined
        }
        autoComplete={name === "code" ? "one-time-code" : undefined}
        required
        name={name}
        type={type}
        defaultValue={value}
      />
    </label>
  );
  const check = (title: string, name: string, value = false) => (
    <label>
      <input type="checkbox" name={name} defaultChecked={value} />
      {title}
    </label>
  );
  const form = (fn: any) => (e: any) => {
    e.preventDefault();
    Promise.resolve(
      fn(Object.fromEntries(new FormData(e.currentTarget))),
    ).catch((e) => say(e.message));
  };
  const safety = (id: string) => (
    <footer>
      <button
        onClick={() => {
          const reason = prompt("What happened?");
          if (reason) act("report", { id, reason });
        }}
      >
        Report
      </button>
      <button
        className="danger"
        onClick={() =>
          confirm("Block this rider and end any shared ride?") &&
          act("block", { id })
        }
      >
        Block
      </button>
    </footer>
  );
  const privacy = (
    <details>
      <summary>Privacy & safety</summary>
      <p>
        We store your phone, profile, trips, verification results, reports and
        fare details to arrange shared rides. Reviewers see uploaded images
        until review. Only confirmed co-riders see your phone. Anyone with your
        family link can see your destination and status for up to 12 hours.
        Delete your account in Profile to erase active records. Database backups
        may persist.
      </p>
      <p>
        Use a non-Aadhaar ID. Meet in public and check your co-rider PIN. You
        book the cab and pay each other directly.
      </p>
    </details>
  );
  return (
    <main
      className={d.guest ? "welcome" : ""}
      aria-busy={msg === "Please wait…"}
    >
      <Brand />
      {msg && <output onClick={() => say("")}>{msg}</output>}
      {d.family ? (
        <section>
          <h2>{d.family.area}</h2>
          {d.family.status}
        </section>
      ) : d.guest ? (
        <>
          {!sent && <Hero />}
          <form
            id="signup"
            onSubmit={form((v: any) => {
              const digits = v.phone.replace(/[\s()-]/g, "");
              const phone = digits.replace(/^(?:\+?91|0)(?=[6-9]\d{9}$)/, "");
              return act(
                sent ? "login" : "send",
                { ...v, phone, code: v.code?.trim() },
                0,
              );
            })}
          >
            <h2>{sent ? "Verify your phone" : "Sign in with your phone"}</h2>
            <label>
              Mobile number (+91)
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                placeholder="10-digit mobile number"
                readOnly={sent}
              />
            </label>
            {sent && (
              <>
                {field("Your name", "name")}
                {process.env.NODE_ENV !== "production" && (
                  <div className="note" role="status">
                    Local test only. No SMS will arrive. Enter <b>246810</b>{" "}
                    below.
                  </div>
                )}
                {field("One-time code", "code")}
              </>
            )}
            {sent ? (
              <button>Verify & continue</button>
            ) : (
              <div className="entry-actions">
                <button>Find a ride</button>
                <a href="/demo">Try the demo</a>
              </div>
            )}
            {sent && (
              <button
                type="button"
                className="soft"
                onClick={() => {
                  send(false);
                  say("");
                }}
              >
                Change number or resend
              </button>
            )}
            {!sent && process.env.NODE_ENV !== "production" && (
              <div className="note">
                Local test only · No SMS sent · Use code 246810
              </div>
            )}
          </form>
          {privacy}
        </>
      ) : m ? (
        <>
          {m.notice && <div className="note">{m.notice}</div>}
          {tab === 0 && (
            <>
              <h1>
                {t
                  ? "Edit your trip"
                  : "Where to, " + m.name.split(" ")[0] + "?"}
              </h1>
              <p>From Rajiv Gandhi International Airport</p>
              <form
                key={t?.time}
                onSubmit={form((v: any) =>
                  act(
                    "post",
                    {
                      ...v,
                      time: Date.parse(v.date + "T" + v.clock + ":00+05:30"),
                      flight: v.flight.trim().toUpperCase(),
                      bags: +v.bags,
                    },
                    1,
                  ),
                )}
              >
                {field("Flight number", "flight", "text", t?.flight)}
                <article>
                  {field(
                    "Arrival date",
                    "date",
                    "date",
                    t && new Date(t.time + 19800000).toISOString().slice(0, 10),
                  )}
                  {field(
                    "Time (IST)",
                    "clock",
                    "time",
                    t &&
                      new Date(t.time + 19800000).toISOString().slice(11, 16),
                  )}
                </article>
                <Destination value={t?.area}>{areas}</Destination>{" "}
                <label>
                  Bags
                  <select name="bags" defaultValue={t?.bags ?? 1}>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <option key={i}>{i}</option>
                    ))}
                  </select>
                </label>
                {check("Women-only ride", "women", t?.women)}
                <small>Requires verification in Profile.</small>
                {check("Female driver preferred", "driver", t?.driver)}
                {m.domain &&
                  check("Only match with " + m.domain, "private", !!t?.domain)}
                {d.pending && (
                  <p>Editing cancels your pending document review.</p>
                )}
                <button>Find co-riders →</button>
              </form>
            </>
          )}
          {tab === 1 && (
            <>
              <h1>Matches</h1>
              {!t ? (
                <button onClick={() => go(0)}>Post your trip first</button>
              ) : (
                <>
                  <p>
                    {t.area} · {time(t.time)} IST · ±45 min
                  </p>
                  {!r && Date.now() >= t.time - 900000 && (
                    <div className="note">
                      No confirmed match. Consider booking a solo cab now.
                    </div>
                  )}
                  {!m.verified && (
                    <button onClick={() => go(3)}>
                      Verify ID & ticket in Profile
                    </button>
                  )}
                  {!d.matches.length && (
                    <section>
                      {r ? "No additional matches" : "No matching riders yet"}
                    </section>
                  )}
                  {d.matches.map((o: any) => (
                    <MatchCard
                      key={o.id}
                      people={o.people}
                      state={o.state}
                      agree={() => act("agree", { id: o.id })}
                    >
                      {safety(o.id)}
                    </MatchCard>
                  ))}
                  {r && (
                    <button onClick={() => go(2)}>View confirmed ride</button>
                  )}
                </>
              )}
            </>
          )}
          {tab === 2 && (
            <>
              <h1>My ride</h1>
              {!r ? (
                <section>
                  No confirmed ride yet.
                  <button onClick={() => go(1)}>Check matches</button>
                </section>
              ) : (
                <>
                  <section>
                    <Meeting point={r.point} pin={r.pin}>
                      Agree on the exact spot by phone. Check everyone has the
                      same PIN.
                    </Meeting>
                    {!r.confirmed.includes(m.id) ? (
                      <form onSubmit={form((v: any) => act("pin", v))}>
                        {field("Enter co-rider PIN", "pin")}
                        <button>Confirm</button>
                      </form>
                    ) : (
                      <p>
                        {r.started ? "All confirmed" : "Waiting for others"}
                      </p>
                    )}
                    {r.people.map((p: any) => (
                      <div key={p.id}>
                        <hr />
                        <b>
                          {p.name} · {p.area}
                        </b>
                        {p.driver && <p>Female driver preferred</p>}
                        {r.home.includes(p.id) && <p>Reached home</p>}
                        {p.id !== m.id && (
                          <>
                            {p.email ? <a href={"mailto:" + p.email}>{p.email} (unverified)</a> : <a href={"tel:+91" + p.phone}>Call {p.phone}</a>}
                            {safety(p.id)}
                          </>
                        )}
                      </div>
                    ))}
                  </section>
                  <section>
                    <button onClick={() => act("share")}>
                      {r.link ? "Replace family link" : "Create family link"}
                    </button>
                    {r.link && (
                      <input
                        readOnly
                        onFocus={(e) => e.target.select()}
                        value={location.origin + "/?family=" + r.link}
                      />
                    )}
                    {r.started && (
                      <button
                        disabled={r.home.includes(m.id)}
                        onClick={() => act("home")}
                      >
                        I reached home
                      </button>
                    )}
                  </section>
                  {r.started &&
                    (r.fare ? (
                      <section>
                        <Breakdown people={r.people} fare={r.fare} />
                        {m.id !== r.fare.payer && (
                          <a
                            href={
                              "upi://pay?" +
                              new URLSearchParams({
                                pa: r.fare.upi,
                                pn: r.people.find(
                                  (p: any) => p.id === r.fare.payer,
                                ).name,
                                am: (
                                  r.fare.shares[r.ids.indexOf(m.id)] / 100
                                ).toFixed(2),
                                cu: "INR",
                              })
                            }
                          >
                            Pay {r.fare.upi} by UPI
                          </a>
                        )}
                      </section>
                    ) : (
                      <form
                        onSubmit={form((v: any) =>
                          act("fare", {
                            amount: Math.round(+v.amount * 100),
                            upi: v.upi,
                          }),
                        )}
                      >
                        <h2>Paid for the cab?</h2>
                        {field("Total fare ₹", "amount")}
                        {field("Your UPI ID", "upi")}
                        <button>Split fare</button>
                      </form>
                    ))}
                </>
              )}
              <a className="danger" href="tel:112">
                Emergency · Call 112
              </a>
            </>
          )}
          {tab === 3 && (
            <>
              <h1>Profile</h1>
              <section>
                <h2>{m.name}</h2>+91 {m.phone}
                <p>
                  {m.verified
                    ? "Verified"
                    : d.pending
                      ? "Review pending"
                      : "Unverified"}{" "}
                  {m.woman && "· Women-only enabled"}
                </p>
                {!t ? (
                  <button onClick={() => go(0)}>Post trip to verify</button>
                ) : (
                  !m.verified &&
                  !d.pending && (
                    <form
                      onSubmit={form(async (v: any) =>
                        act("submit", {
                          ...v,
                          photo: await image(v.photo),
                          ticket: await image(v.ticket),
                        }),
                      )}
                    >
                      <p>
                        JPG or PNG under 1.3 MB each. Never upload Aadhaar.
                        Images removed after review.
                      </p>
                      {field("Non-Aadhaar photo ID", "photo", "file")}
                      {field("Flight ticket", "ticket", "file")}
                      {check("Verify me for women-only rides", "woman")}
                      <button>Submit for review</button>
                    </form>
                  )
                )}
              </section>
              <details>
                <summary>Private group {m.domain}</summary>
                <form onSubmit={form((v: any) => act("email", v))}>
                  {field("College or company email", "email", "email")}
                  <button>Request email code</button>
                </form>
                {m.challenge && (
                  <form onSubmit={form((v: any) => act("join", v))}>
                    {field("Email code", "code")}
                    <button>Verify domain</button>
                  </form>
                )}
                {process.env.NODE_ENV !== "production" && (
                  <p>Test domain example.edu · OTP 246810 · No email sent</p>
                )}
              </details>
              {h && (
                <details>
                  <summary>Admin dashboard</summary>
                  <p>
                    Current records · {h.trips} trips · {h.rate}% matched ·{" "}
                    {h.completed} completed · {money(h.saved)} estimated savings
                    assuming equal solo fares
                  </p>
                  {h.uploads.map((x: any) => (
                    <form
                      key={x.uid}
                      onSubmit={form((v: any) =>
                        act("review", { ...v, id: x.uid, result: "approve" }),
                      )}
                    >
                      {x.flight} · {time(x.time)}
                      <img src={x.photo} alt="ID" />
                      <img src={x.ticket} alt="Ticket" />
                      {x.woman && check("Verified woman", "woman")}
                      <button>Approve</button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() =>
                          act("review", { id: x.uid, result: "reject" })
                        }
                      >
                        Reject
                      </button>
                    </form>
                  ))}
                  {h.reports.map((x: any, i: number) => (
                    <p key={i}>
                      Reported <code>{x.to}</code> · {x.reason}
                    </p>
                  ))}
                  <form
                    onSubmit={form((v: any) =>
                      act("distance", { ...v, km: +v.km }),
                    )}
                  >
                    <select name="from">{areas}</select>
                    <select name="to">
                      <option value="">Edit airport distance</option>
                      {areas}
                    </select>
                    {field("Road distance (km)", "km")}
                    <button>Save distance</button>
                  </form>
                  <details>
                    <summary>Distances</summary>
                    {[...d.areas, ...h.distances].map((x: any, i: number) => (
                      <p key={i}>
                        {x.id || x.from} · {x.to || "Airport"} · {x.km} km
                      </p>
                    ))}
                  </details>
                </details>
              )}
              {privacy}
              {t && (
                <button
                  className="soft"
                  onClick={() =>
                    confirm("Remove this trip and disband any ride?") &&
                    act("cancel", {}, 0)
                  }
                >
                  Remove trip
                </button>
              )}
              <button className="soft" onClick={() => act("logout")}>
                Sign out
              </button>
              <button
                className="danger"
                onClick={() =>
                  confirm(
                    "Permanently delete your account and end your ride?",
                  ) && act("delete")
                }
              >
                Delete account & data
              </button>
            </>
          )}
          <nav>
            {["Post trip", "Matches", "My ride", "Profile"].map((x, i) => (
              <button
                key={x}
                aria-current={i === tab ? "page" : undefined}
                className={i === tab ? "on" : ""}
                onClick={() => {
                  go(i);
                  say("");
                  window.scrollTo(0, 0);
                }}
              >
                <TabIcon i={i} />
                {x}
              </button>
            ))}
          </nav>
        </>
      ) : (
        !msg && "Loading…"
      )}
    </main>
  );
}
