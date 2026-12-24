"use client";
import { useState } from "react";
import { Brand } from "../art";
import { Destination, MatchCard, Meeting, Breakdown, time } from "../ride-ui";
import { compatible } from "../../matching";
import { split } from "../../money";

const areas = [
  { area: "Gachibowli", km: 32 },
  { area: "HITEC City", km: 34 },
];
const distances = areas.map((x, i) => ({
  from: x.area,
  to: areas[1 - i].area,
  km: 6,
}));
const answers = [
  [
    "How do matches work?",
    "Riders arrive within 45 minutes of each other. A cab takes up to three riders and four bags, with at most 5 km extra travel per rider.",
  ],
  [
    "Where do we meet?",
    "Check the numbered arrivals meeting point and compare PINs in person. The point and PIN here are examples only.",
  ],
  [
    "How is the fare split?",
    "Each person pays in proportion to their direct distance from the airport. The shares add up to the cab fare.",
  ],
  [
    "Who books the cab?",
    "You and your co-riders book the cab and pay each other directly. ab-kar never takes payment.",
  ],
];
function Help() {
  const [question, ask] = useState(-1);
  return (
    <details className="sample-chat">
      <summary>Chat with demo help</summary>
      <p>Choose a question for a fixed sample answer.</p>
      {answers.map(([q], i) => (
        <button
          className="soft"
          key={q}
          aria-pressed={question === i}
          onClick={() => ask(i)}
        >
          {q}
        </button>
      ))}
      <div aria-live="polite">
        {question >= 0 && <div className="note">{answers[question][1]}</div>}
      </div>
    </details>
  );
}
function makeTrip(area: string, clock: string) {
  const now = Date.now();
  const day = new Date(now + 19800000).toISOString().slice(0, 10);
  let arrival = Date.parse(day + "T" + clock + ":00+05:30");
  if (arrival < now) arrival += 86400000;
  const index = areas.findIndex((x) => x.area === area);
  const rider = {
    ...areas[index],
    uid: "you",
    id: "you",
    time: arrival,
    bags: 1,
    name: "You",
  };
  const matches = ["Asha", "Ravi"]
    .map((name, i) => ({
      ...areas[(index + i) % 2],
      uid: name,
      id: name,
      name,
      time: arrival + (i ? 20 : 10) * 60000,
      bags: i + 1,
    }))
    .filter((x) => compatible([rider, x], now, distances, []));
  return { rider, matches };
}
type Trip = ReturnType<typeof makeTrip>;
function Demo({ restart }: { restart: () => void }) {
  const [trip, setTrip] = useState<Trip>();
  const [partner, accept] = useState<Trip["matches"][number]>();
  const [amount, setAmount] = useState(0);
  const step = !trip ? 0 : !partner ? 1 : !amount ? 2 : 3;
  const people = trip && partner ? [trip.rider, partner] : [];
  function top() {
    window.scrollTo(0, 0);
  }
  return (
    <main className="tour">
      <Brand />
      <div className="demo-label">Demo mode: these riders are not real</div>
      <div className="tour-tools">
        <button onClick={restart}>Restart demo</button>
        <a href="/">Exit</a>
      </div>
      <ol aria-label="Demo progress">
        {["Trip", "Matches", "Ride", "Split"].map((label, i) => (
          <li
            key={label}
            aria-current={step === i ? "step" : undefined}
            className={step >= i ? "done" : ""}
          >
            {label}
          </li>
        ))}
      </ol>
      {!trip ? (
        <>
          <h1>Where are you headed?</h1>
          <p>From Hyderabad airport · No sign-up needed</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const v = new FormData(e.currentTarget);
              setTrip(makeTrip(String(v.get("area")), String(v.get("clock"))));
              top();
            }}
          >
            <Destination>
              {areas.map((x) => (
                <option key={x.area}>{x.area}</option>
              ))}
            </Destination>
            <label>
              Arrival time (IST)
              <input type="time" required name="clock" defaultValue="09:40" />
            </label>
            <button>Find co-riders →</button>
          </form>
        </>
      ) : !partner ? (
        <>
          <h1>Matches</h1>
          <p>
            {trip.rider.area} · {time(trip.rider.time)} IST
          </p>
          {trip.matches.map((x) => (
            <MatchCard
              key={x.id}
              people={[x]}
              state="Send request"
              agree={() => {
                accept(x);
                top();
              }}
            />
          ))}
        </>
      ) : (
        <>
          {!amount ? (
            <>
              <h1>My ride</h1>
              <div className="note">
                {partner.name} accepted your sample request automatically.
              </div>
              <section>
                <Meeting point={1} pin="4826">
                  Compare this sample PIN with {partner.name} at arrivals.
                </Meeting>
              </section>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setAmount(
                    Math.round(
                      Number(new FormData(e.currentTarget).get("fare")) * 100,
                    ),
                  );
                  top();
                }}
              >
                <label>
                  Sample cab fare (₹)
                  <input
                    required
                    name="fare"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max="100000"
                    step="0.01"
                    placeholder="e.g. 750"
                  />
                </label>
                <button>Split fare</button>
              </form>
            </>
          ) : (
            <>
              <h1>Your fare split</h1>
              <section>
                <Breakdown
                  people={people}
                  fare={{
                    amount,
                    shares: split(
                      amount,
                      people.map((x) => x.km),
                    ),
                  }}
                />
                <small>Based on sample road distances from the airport.</small>
              </section>
              <a href="/#signup">Sign up for real rides</a>
            </>
          )}
        </>
      )}
      <Help />
      <section className="limits">
        <h2>Demo limits</h2>
        <p>
          <b>ID upload is off.</b> No documents are needed.
        </p>
        <p>
          <b>Contacts are hidden.</b> Sample riders have no phone numbers.
        </p>
        <p>
          <b>UPI is off.</b> The fare is only an example.
        </p>
        <p>
          <b>Calling 112 is off.</b> Practice rides never place emergency calls.
        </p>
      </section>
    </main>
  );
}
export default function DemoPage() {
  const [run, setRun] = useState(0);
  return (
    <Demo
      key={run}
      restart={() => {
        setRun(run + 1);
        window.scrollTo(0, 0);
      }}
    />
  );
}
