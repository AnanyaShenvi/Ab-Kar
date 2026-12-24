import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:3107";
assert((await fetch(url)).ok);
async function client(phone) {
  let cookie = "";
  async function call(action, data = {}) {
    const res = await fetch(url + "/api/v1", {
      method: "POST",
      headers: { cookie, "x-abkar": "1", "content-type": "application/json" },
      body: JSON.stringify({ ...data, action }),
    });
    cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
    const x = await res.json();
    if (x.error) throw Error(x.error);
    return x;
  }
  await call("send", { phone });
  await call("login", { phone, name: "Local test", code: "246810" });
  call.phone = phone;
  return call;
}
const a = await client("9000000000");
const people = [];
try {
  for (let i = 0; i < 2; i++) {
    const u = await client("91" + String(Math.random()).slice(2, 10));
    people.push(u);
    await u("email", { email: "demo@example.edu" });
    await u("join", { code: "246810" });
    await u("post", {
      area: "Madhapur",
      flight: "AI123",
      time: Date.now() + 3600000,
      bags: 1,
      private: true,
    });
    const photo =
      "data:image/jpeg;base64," +
      readFileSync("public/demo.jpg").toString("base64");
    await u("submit", { photo, ticket: photo });
    const id = (await u("read")).me.id;
    await a("review", { id, result: "approve" });
  }
  const [x, y] = people;
  const xId = (await x("read")).me.id,
    yId = (await y("read")).me.id;
  await x("agree", { id: yId });
  assert(!JSON.stringify(await x("read")).includes(y.phone));
  assert(!JSON.stringify(await y("read")).includes(x.phone));
  await y("agree", { id: xId });
  assert(JSON.stringify(await x("read")).includes(y.phone));
  assert(JSON.stringify(await y("read")).includes(x.phone));
  for (const u of people)
    await u("pin", { pin: (await u("read")).current.pin });
  await people[0]("fare", { amount: 12345, upi: "demo@bank" });
  assert.equal((await people[1]("read")).current.fare.amount, 12345);
  for (const u of people) await u("home");
  console.log("HTTP ride passed");
} finally {
  for (const u of people) await u("delete");
  await a("logout");
}
