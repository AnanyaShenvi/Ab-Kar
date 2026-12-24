import { compatible } from "./matching";
import sharp from "sharp";
import { randomBytes, randomInt, createHash, createHmac } from "node:crypto";
import { send } from "./sms";
import { split } from "./money";
export type Query = (sql: string, args?: any[]) => Promise<any[]>;
export class ClientError extends Error {}
function need(value: any, message = "Access denied"): asserts value {
  if (!value) throw new ClientError(message);
}
const token = () => randomBytes(32).toString("hex");
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const digest = (s: string) =>
  createHmac("sha256", process.env.SECRET || "local")
    .update(s)
    .digest("hex");
const validId = (x: any) =>
  typeof x === "string" &&
  /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
function flag(value: any) {
  need([true, false, "on", undefined].includes(value), "Invalid option");
  return !!value;
}
export async function action(
  q: Query,
  b: any,
  key: string,
  now: number,
  live: boolean,
) {
  const one = async (s: string, ...v: any[]) => (await q(s, v))[0];
  need(
    b && typeof b === "object" && typeof b.action === "string",
    "Invalid request",
  );
  const a = b.action;
  if (b.id !== undefined) need(validId(b.id));
  if (a === "register" || a === "refresh") {
    let uid: string;
    if (a === "register") {
      need(typeof b.name === "string" && /^[\p{L}\p{M}][\p{L}\p{M} .'-]{0,49}$/u.test(b.name.trim()), "Enter your name");
      need(typeof b.email === "string" && b.email.length <= 254 && /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(b.email), "Enter an email address");
      // An unverified address is a contact field, never an account lookup.
      uid = (await one("insert into users(name,email) values($1,$2) returning id", b.name.trim(), b.email.toLowerCase())).id;
    } else {
      const old = await one("delete from sessions where refresh_digest=$1 and refresh_until>$2 returning uid",hash(key),now);
      if (!old) return {guest:true};
      uid = old.uid;
    }
    const access = token(), refresh = token();
    await q("insert into sessions(digest,uid,expires,refresh_digest,refresh_until) values($1,$2,$3,$4,$5)",[hash(access),uid,now+3600000,hash(refresh),now+2592000000]);
    return {access,refresh};
  }
  if (a === "family") {
    need(typeof b.key === "string" && b.key.length === 64);
    const family = await one(
      "select area,case when home then 'Reached home' when started then 'On the way' else 'Meeting at arrivals' end status from members m join rides r on m.ride=r.id join trips using(uid) where link=$1 and expires>$2",
      b.key,
      now,
    );
    need(family, "Link expired");
    return { family };
  }
  async function challenge(
    subject: string,
    recipient: string,
    domain: string | null = null,
  ) {
    const c = await one(
      "select created from challenges where subject=$1 for update",
      subject,
    );
    need(
      !c || now - Number(c.created) >= 60000,
      "Wait a minute before resending",
    );
    const code = await send(recipient);
    await q(
      "insert into challenges(subject,digest,created,domain) values($1,$2,$3,$4) on conflict(subject) do update set digest=excluded.digest,created=excluded.created,tries=0,domain=excluded.domain",
      [subject, digest(subject + code), now, domain],
    );
    return { sent: true };
  }
  async function verify(subject: string) {
    const c = await one(
      "select * from challenges where subject=$1 for update",
      subject,
    );
    need(
      c && now - Number(c.created) < 300000 && c.tries < 5,
      "Request a new code",
    );
    if (typeof b.code !== "string" || digest(subject + b.code) !== c.digest) {
      await q("update challenges set tries=tries+1 where subject=$1", [
        subject,
      ]);
      return null;
    }
    await q("update challenges set tries=5 where subject=$1", [subject]);
    return c;
  }
  if (a === "send" || a === "login") {
    const phone = b.phone;
    need(
      typeof phone === "string" && /^[6-9]\d{9}$/.test(phone),
      "Enter a valid 10-digit mobile number",
    );
    if (a === "send") return challenge(phone, "+91" + phone);
    if (!(await verify(phone))) return { error: "Incorrect code" };
    let u = await one("select id from users where phone=$1", phone);
    if (!u) {
      need(
        typeof b.name === "string" &&
          b.name.trim() &&
          b.name.length <= 50 &&
          !/[\d@+]/.test(b.name),
        "Use your name without contact details",
      );
      u = await one(
        "insert into users(phone,name) values($1,$2) returning id",
        phone,
        b.name.trim(),
      );
    }
    if (!live && phone === process.env.ADMIN_PHONE)
      await q("insert into admins values($1) on conflict do nothing", [u.id]);
    const cookie = token();
    await q("insert into sessions values($1,$2,$3)", [
      hash(cookie),
      u.id,
      now + 604800000,
    ]);
    return { cookie };
  }
  const me = await one(
    "select u.*,exists(select 1 from admins where uid=u.id) as admin from sessions s join users u on u.id=s.uid where digest=$1 and expires>$2",
    hash(key),
    now,
  );
  if (!me) return { guest: true };
  const uid = me.id;
  if (a === "logout") {
    await q("delete from sessions where digest=$1", [hash(key)]);
    return { guest: true };
  }
  if (a === "email") {
    need(typeof b.email === "string");
    const email = b.email.toLowerCase(),
      domain = email.split("@")[1];
    need(
      /^[a-z0-9._+-]+@[a-z0-9.-]+$/.test(email) &&
        (process.env.GROUP_DOMAINS || "").split(",").includes(domain),
      "Domain unavailable",
    );
    return challenge(uid, email, domain);
  }
  if (a === "join") {
    const c = await verify(uid);
    if (!c) return { error: "Incorrect email code" };
    await q("update users set domain=$1 where id=$2", [c.domain, uid]);
    await q("delete from challenges where subject=$1", [uid]);
    return {};
  }
  if (a === "review") {
    need(me.admin && uid !== b.id && ["approve", "reject"].includes(b.result));
    const x = await one(
      "delete from uploads where uid=$1 returning woman",
      b.id,
    );
    need(x, "Review is no longer pending");
    const ok = b.result === "approve";
    await q("update trips set verified=$1 where uid=$2", [ok, b.id]);
    await q("update users set woman=woman or $1,notice=$2 where id=$3", [
      ok && x.woman && flag(b.woman),
      ok ? "Verification approved" : "Verification declined. Submit again.",
      b.id,
    ]);
    return {};
  }
  if (a === "distance") {
    need(
      me.admin &&
        typeof b.from === "string" &&
        typeof b.to === "string" &&
        b.from !== b.to &&
        Number.isFinite(b.km) &&
        b.km > 0 &&
        b.km < 500,
      "Check areas and distance",
    );
    need(
      !(await one("select 1 from rides where not started limit 1")),
      "Wait until confirmed rides start",
    );
    if (!b.to)
      need(
        await one(
          "update areas set km=$1 where id=$2 returning id",
          b.km,
          b.from,
        ),
      );
    else
      await q(
        "insert into distances values($1,$2,$3) on conflict(origin,destination) do update set km=excluded.km",
        [b.from, b.to, b.km],
      );
    return {};
  }
  const trip = await one(
    "select uid,flight,arrival::float8 as time,area,bags,women,driver,domain,verified from trips where uid=$1",
    uid,
  );
  const ride = await one(
    "select r.*,m.link from members m join rides r on r.id=m.ride where m.uid=$1",
    uid,
  );
  const rid = ride?.id;
  if (a === "submit") {
    need(trip && !ride && !trip.verified);
    need(!live, "Live verification uploads disabled pending secure storage");
    for (const x of [b.photo, b.ticket]) {
      const message = "Use a valid JPG or PNG under 1.3 MB each";
      need(typeof x === "string" && x.length < 1800000, message);
      const match =
        /^data:image\/(jpeg|png);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(x);
      need(match, message);
      const bytes = Buffer.from(match[2], "base64");
      need(
        bytes.toString("base64") === match[2] &&
          (match[1] === "png"
            ? bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
            : bytes.subarray(0, 3).toString("hex") === "ffd8ff"),
        message,
      );
      try {
        const decoder = sharp(bytes, {
          limitInputPixels: 20000000,
          failOn: "warning",
        });
        const info = await decoder.metadata();
        need(info.format === match[1] && (info.pages ?? 1) === 1, message);
        await decoder.resize({ width: 64 }).toBuffer();
      } catch {
        throw new ClientError(message);
      }
    }
    await q("insert into uploads values($1,$2,$3,$4)", [
      uid,
      b.photo,
      b.ticket,
      flag(b.woman),
    ]);
    return {};
  }
  if (a === "pin") {
    need(ride && ride.pin === b.pin, "Check the group PIN");
    await q("update members set confirmed=true where uid=$1", [uid]);
    await q(
      "update rides set started=true where id=$1 and not exists(select 1 from members where ride=$1 and not confirmed)",
      [rid],
    );
    return {};
  }
  if (a === "share") {
    need(ride);
    await q("update members set link=$1,expires=$2 where uid=$3", [
      token(),
      now + 43200000,
      uid,
    ]);
    return {};
  }
  if (a === "home") {
    need(ride?.started);
    await q("update members set home=true where uid=$1", [uid]);
    await q(
      "update users set notice=$1 where id in(select uid from members where ride=$2)",
      [me.name + " reached home", rid],
    );
    return {};
  }
  if (a === "fare") {
    need(
      ride?.started &&
        Number.isSafeInteger(b.amount) &&
        b.amount > 0 &&
        b.amount <= 10000000 &&
        typeof b.upi === "string" &&
        /^[\w.-]{2,100}@[a-zA-Z]{2,40}$/.test(b.upi),
      "Check fare, confirmation and UPI ID",
    );
    const members = await q(
      "select uid,km from members where ride=$1 order by seat",
      [rid],
    );
    const shares = split(
      b.amount,
      members.map((x) => x.km),
    );
    need(
      await one(
        "insert into fares values($1,$2,$3,$4) on conflict do nothing returning ride",
        rid,
        uid,
        b.upi,
        b.amount,
      ),
      "Fare already entered",
    );
    for (const [i, x] of members.entries())
      await q("insert into shares values($1,$2,$3)", [rid, x.uid, shares[i]]);
    return {};
  }
  async function clear(id: string) {
    await q(
      "update users set notice='Trip changed. Check matches again.' where id in(select uid from consents where proposal in(select proposal from consents where uid=$1))",
      [id],
    );
    await q(
      "delete from proposals where id in(select proposal from consents where uid=$1)",
      [id],
    );
  }
  async function dissolve() {
    if (!ride) return;
    await q(
      "update users set notice='Ride changed. Check your ride again.' where id in(select uid from members where ride=$1)",
      [rid],
    );
    await q("delete from rides where id=$1", [rid]);
  }
  if (a === "cancel" || a === "delete") {
    await clear(uid);
    await dissolve();
    await q("delete from trips where uid=$1", [uid]);
    if (a === "delete") {
      await q("delete from challenges where subject in ($1,$2)", [
        uid,
        me.phone,
      ]);
      await q("delete from users where id=$1", [uid]);
      return { guest: true };
    }
    return {};
  }
  const areas = await q("select * from areas order by id");
  const distances = await q(
    'select origin as "from",destination as "to",km from distances',
  );
  if (a === "post") {
    need(!ride?.started, "Already riding");
    need(
      areas.some((x) => x.id === b.area) &&
        Number.isInteger(b.bags) &&
        b.bags >= 0 &&
        b.bags <= 4,
      "Select area and 0–4 bags",
    );
    need(
      typeof b.flight === "string" &&
        /^[A-Z0-9]{2,3} ?\d{1,4}[A-Z]?$/.test(b.flight),
      "Check flight number",
    );
    need(
      Number.isSafeInteger(b.time) &&
        b.time > now - 7200000 &&
        b.time < now + 31536000000,
      "Check arrival date",
    );
    need(!flag(b.women) || me.woman, "Women-only requires admin verification");
    need(!flag(b.private) || me.domain);
    const valid =
      !!trip?.verified &&
      trip.flight === b.flight &&
      Math.abs(trip.time - b.time) < 86400000;
    await q(
      "insert into trips values($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict(uid) do update set flight=$2,arrival=$3,area=$4,bags=$5,women=$6,driver=$7,domain=$8,verified=$9",
      [
        uid,
        b.flight,
        b.time,
        b.area,
        b.bags,
        flag(b.women),
        flag(b.driver),
        b.private ? me.domain : null,
        valid,
      ],
    );
    await q("delete from uploads where uid=$1", [uid]);
    await clear(uid);
    if (!ride) return { saved: true };
  }
  need(
    ["post", "read", "agree", "report", "block"].includes(a),
    "Unknown action",
  );
  const target = a === "post" ? b.time : trip?.time;
  // Load eligible trip fields only, including whole groups to prevent partial matches.
  const pool =
    target && !ride?.started
      ? await q(
          `with candidates as (
 select t.uid,m.ride from trips t left join members m using(uid)
 where t.arrival between $1 and $2 or m.ride=$3)
 select t.*,t.arrival::float8 as time,u.woman,split_part(u.name,' ',1) as name,ar.km,m.ride,r.started
 from trips t join users u on u.id=t.uid join areas ar on ar.id=t.area left join members m on m.uid=t.uid left join rides r on r.id=m.ride
 where t.uid in(select uid from candidates) or m.ride in(select ride from candidates) order by t.uid`,
          [target - 2700000, target + 2700000, rid ?? null],
        )
      : [];
  const blocked = await q(
    "select sender,target from blocks where sender in(select uid from trips) and target in(select uid from trips)",
  );
  const own = pool.filter((x) => (rid ? x.ride === rid : x.uid === uid));
  if (a === "post") {
    if (
      !compatible(own, now, distances, blocked) ||
      own.some((t) => !t.verified)
    )
      await dissolve();
    else {
      await q("update members set km=$1,confirmed=false where uid=$2", [
        own.find((t) => t.uid === uid).km,
        uid,
      ]);
      await q(
        "update users set notice='Trip updated. Match still valid.' where id in(select uid from members where ride=$1)",
        [rid],
      );
    }
    return { saved: true };
  }
  const pending = await q(
    "select signature,accepted from proposals p join consents c on c.proposal=p.id where c.uid=$1",
    [uid],
  );
  const matches: any[] = [];
  for (const t of pool) {
    if (!own.length || t.uid === uid || (rid && t.ride)) continue;
    const others = t.ride ? pool.filter((x) => x.ride === t.ride) : [t];
    if (others[0] !== t) continue;
    const group = [...own, ...others].sort((x, y) =>
      x.uid.localeCompare(y.uid),
    );
    if (!compatible(group, now, distances, blocked)) continue;
    const signature = group.map((x) => x.uid).join(",");
    const proposal = pending.find((x) => x.signature === signature);
    matches.push({
      id: t.uid,
      people: others.map(({ name, area, time, bags, driver, women }) => ({
        name,
        area,
        time,
        bags,
        driver,
        women,
      })),
      state: proposal ? (proposal.accepted ? "Waiting" : "Accept") : "Request",
    });
    if (a !== "agree" || b.id !== t.uid) continue;
    need(!proposal?.accepted, "Already accepted");
    need(
      group.every((x) => x.verified),
      "Everyone needs ID and ticket approval first",
    );
    const p = await one(
      "insert into proposals(signature) values($1) on conflict(signature) do update set signature=excluded.signature returning id",
      signature,
    );
    for (const x of group)
      await q(
        "insert into consents values($1,$2,$3) on conflict(proposal,uid) do update set accepted=consents.accepted or excluded.accepted",
        [p.id, x.uid, x.uid === uid],
      );
    if (
      await one(
        "select 1 from consents where proposal=$1 and not accepted",
        p.id,
      )
    ) {
      await q(
        "update users set notice='Ride request updated' where id in(select uid from consents where proposal=$1)",
        [p.id],
      );
      return {};
    }
    for (const x of group) await clear(x.uid);
    if (rid || t.ride)
      await q("delete from rides where id=$1 and not started", [rid || t.ride]);
    const next = await one(
      "insert into rides(point,pin) values(1,$1) returning id",
      String(randomInt(1000, 10000)),
    );
    for (const [i, x] of group.entries()) {
      await q("insert into members(ride,uid,seat,km) values($1,$2,$3,$4)", [
        next.id,
        x.uid,
        i + 1,
        x.km,
      ]);
      await q("update users set notice='Ride confirmed' where id=$1", [x.uid]);
    }
    return {};
  }
  need(a !== "agree", "Match unavailable");
  if (a === "report" || a === "block") {
    const same =
      rid &&
      (await one("select 1 from members where ride=$1 and uid=$2", rid, b.id));
    need(b.id !== uid && (same || matches.some((x) => x.id === b.id)));
    if (a === "report") {
      need(
        typeof b.reason === "string" &&
          b.reason.trim() &&
          b.reason.length <= 500,
        "Describe the problem",
      );
      await q("insert into reports(sender,target,reason) values($1,$2,$3)", [
        uid,
        b.id,
        b.reason,
      ]);
    } else {
      await q("insert into blocks values($1,$2) on conflict do nothing", [
        uid,
        b.id,
      ]);
      await clear(uid);
      if (same) await dissolve();
    }
    return {};
  }
  let current, dashboard;
  if (ride) {
    const people = await q(
      `select u.id,u.name,u.phone,u.email,t.area,t.driver,m.km,m.confirmed,m.home,s.amount from members m join users u on u.id=m.uid join trips t on t.uid=m.uid left join shares s on s.uid=m.uid and s.ride=m.ride where m.ride=$1 order by seat`,
      [rid],
    );
    const fare = await one(
      "select amount,payer,upi from fares where ride=$1",
      rid,
    );
    const ids = (field: string) =>
      people.filter((x) => x[field]).map((x) => x.id);
    current = {
      ...ride,
      people,
      ids: ids("id"),
      confirmed: ids("confirmed"),
      home: ids("home"),
      fare: fare && { ...fare, shares: people.map((x) => x.amount) },
    };
  }
  if (me.admin) {
    const counts = await one(
      `select (select count(*)::int from trips) trips,(select count(*)::int from members) matched,count(*)::int completed,coalesce(sum(f.amount*(n-1)),0)::float8 saved from (select ride,count(*) n from members group by ride having bool_and(home)) completed left join fares f using(ride)`,
    );
    dashboard = {
      ...counts,
      rate: Math.round((100 * counts.matched) / (counts.trips || 1)),
      distances,
      reports: await q(
        'select sender as "from",target as "to",reason from reports',
      ),
      uploads: await q(
        "select x.*,flight,arrival::float8 as time from uploads x join trips using(uid)",
      ),
    };
  }
  return {
    me: {
      ...me,
      verified: !!trip?.verified,
      challenge: !!(await one(
        "select 1 from challenges where subject=$1",
        uid,
      )),
    },
    trip,
    matches,
    current,
    dashboard,
    areas,
    pending: !!(await one("select 1 from uploads where uid=$1", uid)),
  };
}
