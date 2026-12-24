import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { execute, mode } from "./db";
import { split } from "./money";
import { ClientError } from "./logic";
async function test() {
  process.env.ABKAR_TEST = "1";
  process.env.ADMIN_PHONE = "9000000000";
  assert.equal(mode(process.env), "test");
  assert.throws(() =>
    mode({ NODE_ENV: "development", DATABASE_URL: "forbidden" }),
  );
  assert.throws(() => mode({ NODE_ENV: "production", ABKAR_TEST: "1" }));
  const now = Date.now();
  const run = (action: string, data: any = {}, key = "", offset = 0) =>
    execute({ action, ...data }, key, now + offset);
  assert.deepEqual(await run("read", {}, "unknown"), { guest: true });
  const denied = (p: Promise<any>) => assert.rejects(p, ClientError);
  const phone = "9000000009";
  await run("send", { phone });
  await denied(run("send", { phone }));
  await denied(run("login", { phone, code: "246810" }, "", 300001));
  for (let i = 0; i < 5; i++)
    assert((await run("login", { phone, code: "000000" })).error);
  await denied(run("login", { phone, code: "246810" }));
  async function client(i: number) {
    const phone = "900000000" + i;
    await run("send", { phone });
    const login = {
      phone,
      name: ["Admin", "Asha", "Ravi", "Sam", "Dia"][i],
      code: "246810",
    };
    const { cookie } = await run("login", login);
    await denied(run("login", login));
    const call = (a = "read", b: any = {}) => run(a, b, cookie);
    const id = (await call()).me.id;
    assert.deepEqual(await run("read", {}, cookie, 604800001), { guest: true });
    return { call, id, phone, cookie };
  }
  const admin = await client(0),
    a = await client(1),
    b = await client(2),
    c = await client(3),
    d = await client(4);
  console.log(
    "PASS environment isolation, OTP expiry, attempts, reuse and sessions",
  );
  const post = {
    area: "Gachibowli",
    flight: "AI123",
    bags: 1,
    time: now + 3600000,
  };
  for (const bad of [
    { bags: 5 },
    { bags: -1 },
    { flight: "" },
    { area: "Fake" },
    { time: 0 },
    { women: true },
    { driver: "false" },
  ])
    await denied(a.call("post", { ...post, ...bad }));
  const photo =
    "data:image/jpeg;base64," +
    readFileSync("public/demo.jpg").toString("base64");
  const review = { id: a.id, result: "approve", woman: true };
  await a.call("post", post);
  for (const invalid of [
    "data:image/png;base64,YQ==",
    photo.replace("jpeg", "png"),
    photo.slice(0, 120),
  ]) {
    await denied(a.call("submit", { photo: invalid, ticket: photo }));
    await denied(a.call("submit", { photo, ticket: invalid }));
  }
  assert.equal((await admin.call()).dashboard.uploads.length, 0);
  await a.call("submit", { photo, ticket: photo, woman: true });
  await denied(b.call("review", review));
  await denied(b.call("distance", { from: "Gachibowli", to: "", km: 2 }));
  await denied(b.call("share", { id: a.id }));
  assert(!(await b.call("read", { uid: a.id, admin: true })).dashboard);
  assert(!(await b.call()).trip);
  assert.equal((await admin.call()).dashboard.uploads.length, 1);
  await admin.call("review", review);
  assert.equal((await admin.call()).dashboard.uploads.length, 0);
  await a.call("post", { ...post, women: true });
  const second = { ...post, flight: "UK456" };
  await b.call("post", second);
  const count = async () => (await a.call()).matches.length;
  assert.equal(await count(), 0);
  await denied(b.call("agree", { id: a.id }));
  await a.call("post", post);
  await denied(b.call("agree", { id: a.id }));
  console.log("PASS ownership, admin authorization, women-only, verification");
  for (const [patch, n] of [
    [{ bags: 4 }, 0],
    [{ bags: 3 }, 1],
    [{ time: post.time + 2700001 }, 0],
    [{ time: post.time + 2700000 }, 1],
    [{ area: "HITEC City" }, 1],
  ] as const) {
    await b.call("post", { ...second, ...patch });
    assert.equal(await count(), n);
  }
  await admin.call("distance", { from: "Gachibowli", to: "HITEC City", km: 8 });
  assert.equal(await count(), 0);
  await admin.call("distance", { from: "Gachibowli", to: "HITEC City", km: 7 });
  assert.equal(await count(), 1);
  console.log("PASS bags, detour and arrival boundaries");
  for (const u of [b, c, d]) {
    await u.call("post", u === b ? second : post);
    await u.call("submit", { photo, ticket: photo });
    await admin.call("review", { id: u.id, result: "approve" });
  }
  const agree = (x: any, y: any) => x.call("agree", { id: y.id });
  await agree(a, b);
  await denied(agree(a, b));
  for (const [x, y] of [
    [a, b],
    [b, a],
  ])
    assert(!JSON.stringify(await x.call()).includes(y.phone));
  await agree(b, a);
  assert(JSON.stringify(await a.call()).includes(b.phone));
  assert(JSON.stringify(await b.call()).includes(a.phone));
  assert(!JSON.stringify(await c.call()).includes(a.phone));
  await a.call("post", { ...post, time: post.time + 2700001 });
  assert(!(await b.call()).current);
  await a.call("post", post);
  await agree(a, b);
  await agree(b, a);
  console.log("PASS mutual consent, outsider privacy, time change");
  for (const u of [c, d]) {
    await agree(a, u);
    await agree(b, u);
    assert(!(await u.call()).current);
  }
  const first = (await a.call()).current.ids[0];
  const result = await Promise.allSettled(
    [c, d].map((x) => x.call("agree", { id: first })),
  );
  assert.equal(result.filter((x) => x.status === "fulfilled").length, 1);
  const r = (await a.call()).current;
  assert.equal(r.ids.length, 3);
  const outsider = r.ids.includes(c.id) ? d : c;
  assert.equal((await outsider.call()).matches.length, 0);
  await denied(outsider.call("pin", { pin: r.pin }));
  await denied(a.call("pin", { pin: "0000" }));
  for (const x of [a, b, c, d])
    if (x !== outsider) await x.call("pin", { pin: r.pin });
  await a.call("share");
  const link = (await a.call()).current.link;
  assert.deepEqual(await run("family", { key: link }), {
    family: { area: post.area, status: "On the way" },
  });
  await denied(run("family", { key: link }, "", 43200001));
  await a.call("fare", { amount: 12345, upi: "demo@bank" });
  await denied(b.call("fare", { amount: 333, upi: "test@bank" }));
  assert.equal((await b.call()).current.fare.amount, 12345);
  assert.deepEqual(split(120000, [30, 35, 35]), [36000, 42000, 42000]);
  assert.deepEqual(split(100, [1, 1, 1]), [34, 33, 33]);
  for (let i = 1; i < 500; i++)
    assert.equal(
      split(i, [30.4, 32, 33]).reduce((a, b) => a + b),
      i,
    );
  for (const x of [a, b, c, d]) if (x !== outsider) await x.call("home");
  assert.equal((await admin.call()).dashboard.completed, 1);
  await b.call("report", { id: a.id, reason: "Test" });
  await a.call("block", { id: b.id });
  assert(!(await b.call()).matches.some((x: any) => x.id === a.id));
  await a.call("delete");
  assert.deepEqual(await a.call(), { guest: true });
  await b.call("logout");
  assert.deepEqual(await b.call(), { guest: true });
  console.log(
    "PASS competing third seats, PIN, sharing, fares, blocking, deletion, logout",
  );
}
test()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await (await (globalThis as any).cab_test)?.close();
  });
