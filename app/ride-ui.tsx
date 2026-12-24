import type { ReactNode } from "react";
export const money = (n: number) => "₹" + (n / 100).toFixed(2);
export const time = (n: number) =>
  new Date(n).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
export function Destination({
  value,
  children,
}: {
  value?: string;
  children: ReactNode;
}) {
  return (
    <label>
      Destination
      <select name="area" defaultValue={value} required>
        <option value="">Choose an area</option>
        {children}
      </select>
    </label>
  );
}
type Person = {
  name: string;
  area: string;
  time: number;
  bags: number;
  driver?: boolean;
  women?: boolean;
};
export function MatchCard({
  people,
  state,
  agree,
  children,
}: {
  people: Person[];
  state: string;
  agree: () => void;
  children?: ReactNode;
}) {
  return (
    <section>
      {people.map((p, i) => (
        <div key={i}>
          <h2>{p.area}</h2>
          <p>
            {p.name} · {time(p.time)} IST · {p.bags}{" "}
            {p.bags === 1 ? "bag" : "bags"}{" "}
            {p.driver && "· Female driver preferred"}{" "}
            {p.women && "· Women only"}
          </p>
        </div>
      ))}
      <button disabled={state === "Waiting"} onClick={agree}>
        {state}
      </button>
      {children}
    </section>
  );
}
export function Meeting({
  point,
  pin,
  children,
}: {
  point: number;
  pin: string;
  children: ReactNode;
}) {
  return (
    <>
      <h2>Arrivals · Meeting point {point}</h2>
      <p>{children}</p>
      <h1>{pin}</h1>
    </>
  );
}
export function Breakdown({
  people,
  fare,
}: {
  people: { id: string; name: string; km: number }[];
  fare: { amount: number; shares: number[]; payer?: string };
}) {
  return (
    <>
      <h2>Fare · {money(fare.amount)}</h2>
      {people.map((p, i) => (
        <p key={p.id}>
          {p.name} · {p.km} km · {money(fare.shares[i])}
          {p.id === fare.payer && " (paid)"}
        </p>
      ))}
    </>
  );
}
