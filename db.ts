import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { action, Query } from "./logic";
const cache = globalThis as any;
export function mode(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV === "production") {
    if (
      env.ABKAR_TEST ||
      !env.DATABASE_URL ||
      !env.SECRET ||
      env.SECRET.length < 32
    )
      throw Error("Missing production configuration");
    return "live";
  }
  if (env.ABKAR_TEST === "1") return "test";
  if (env.DATABASE_URL)
    throw Error("External database forbidden in development");
  return "local";
}
async function embedded(stage: string) {
  const pg = new PGlite(
    stage === "test" ? "memory://" : join(homedir(), ".abkar-v2"),
  );
  if (
    !(await pg.query<any>("select to_regclass('cab.environment') as found"))
      .rows[0].found
  ) {
    const schema = readFileSync(join(process.cwd(), "schema.sql"), "utf8");
    const fixtures = readFileSync(join(process.cwd(), "local.sql"), "utf8");
    await pg.exec(
      schema
        .replace("values ('live')", "values ('" + stage + "')")
        .replace("commit;", fixtures + "\ncommit;"),
    );
  }
  await pg.exec(readFileSync(join(process.cwd(), "mobile.sql"), "utf8"));
  return pg;
}
export async function execute(b: any, key: string, now = Date.now()) {
  const stage = mode(process.env);
  async function run(q: Query) {
    await q("set local search_path=cab,pg_catalog");
    const [env] = await q("select stage from environment");
    if (env?.stage !== stage) throw Error("Database environment mismatch");
    return action(q, b, key, now, stage === "live");
  }
  if (stage !== "live") {
    const pg: PGlite = await (cache["cab_" + stage] ??= embedded(stage));
    return pg.transaction(async (t) =>
      run(async (s, v = []) => (await t.query(s, v)).rows),
    );
  }
  const sql = (cache.cabPool ??= postgres(process.env.DATABASE_URL!, {
    prepare: false,
    max: 4,
    ssl: "verify-full",
  }));
  for (let attempt = 0; ; attempt++) {
    try {
      return await sql.begin("isolation level serializable", async (t: any) =>
        run((s, v = []) => t.unsafe(s, v)),
      );
    } catch (e: any) {
      if (
        !["40001", "40P01"].includes(e.code) ||
        attempt >= 3 ||
        ["send", "email"].includes(b?.action)
      )
        throw e;
    }
  }
}
