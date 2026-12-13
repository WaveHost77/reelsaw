import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync, readdirSync, statSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkout, retireClient } from "../src/db/clients.js";

// node-postgres against a fake server (no database): it answers the startup and every query with "ready", and
// `drop()` resets every connection, as a restarted or failed-over Postgres does.
const { default: pg } = await import("pg");

function message(type: string, body: Buffer = Buffer.alloc(0)): Buffer {
  const len = Buffer.alloc(4);
  len.writeInt32BE(body.length + 4);
  return Buffer.concat([Buffer.from(type), len, body]);
}
const ready = () => message("Z", Buffer.from("I"));

async function fakePostgres() {
  const sockets = new Set<net.Socket>();
  const server = net.createServer((s) => {
    sockets.add(s);
    s.on("error", () => {});
    let started = false;
    let buf = Buffer.alloc(0);
    s.on("data", (d) => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        if (!started) {
          if (buf.length < 4) return;
          const n = buf.readInt32BE(0);
          if (buf.length < n) return;
          buf = buf.subarray(n);
          started = true;
          s.write(Buffer.concat([message("R", Buffer.from([0, 0, 0, 0])), ready()]));
          continue;
        }
        if (buf.length < 5) return;
        const n = buf.readInt32BE(1) + 1;
        if (buf.length < n) return;
        const type = buf.toString("latin1", 0, 1);
        buf = buf.subarray(n);
        if (type === "Q") s.write(Buffer.concat([message("C", Buffer.from("SELECT 0\0")), ready()]));
      }
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as net.AddressInfo;
  return {
    url: `postgres://u@127.0.0.1:${port}/db`,
    drop: () => {
      for (const s of sockets) s.resetAndDestroy();
      sockets.clear();
    },
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}

/** Fails the test if an `error` event escapes as an uncaught exception (what ends the process in production). */
async function noUncaught(fn: () => Promise<void>) {
  const escaped: Error[] = [];
  const onUncaught = (err: Error) => void escaped.push(err);
  const listeners = process.listeners("uncaughtException");
  process.removeAllListeners("uncaughtException");
  process.on("uncaughtException", onUncaught);
  try {
    await fn();
    await new Promise((r) => setTimeout(r, 100));
  } finally {
    process.removeListener("uncaughtException", onUncaught);
    for (const l of listeners) process.on("uncaughtException", l);
  }
  assert.deepEqual(
    escaped.map((e) => e.message),
    [],
  );
}

test("a checked-out client whose connection drops while it waits does not crash the process, and is closed on release", async () => {
  const db = await fakePostgres();
  const pool = new pg.Pool({ connectionString: db.url, max: 2 });
  pool.on("error", () => {});
  try {
    await noUncaught(async () => {
      const lease = await checkout(pool);
      await lease.client.query("select 1");
      // held across other work (a download under a session lock, a model call under a provider slot)
      db.drop();
      await new Promise((r) => setTimeout(r, 100));
      assert.ok(lease.broken(), "the drop is recorded");
      await assert.rejects(lease.client.query("select 1"));
      lease.release();
      lease.release(); // a second release is a no-op, not pg-pool's "released more than once"
      assert.equal(pool.totalCount, 0, "the broken client left the pool");
    });
  } finally {
    await pool.end();
    await db.close();
  }
});

test("a LISTEN client retired on its first error survives the second one (the drop, then the end)", async () => {
  const db = await fakePostgres();
  const c = new pg.Client({ connectionString: db.url });
  let errors = 0;
  c.on("error", () => {
    errors++;
    retireClient(c);
  });
  await c.connect();
  await c.query("LISTEN x");
  try {
    await noUncaught(async () => {
      db.drop();
      await new Promise((r) => setTimeout(r, 100));
    });
    assert.equal(errors, 1);
  } finally {
    await db.close();
  }
});

test("Postgres clients outside db/clients.ts go through checkout() or retireClient()", () => {
  const src = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src");
  const files = (function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((f) => {
      const p = path.join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : p.endsWith(".ts") ? [p] : [];
    });
  })(src);
  const offenders: string[] = [];
  for (const f of files) {
    const rel = path.relative(src, f).replaceAll("\\", "/");
    if (rel === "db/clients.ts" || rel.startsWith("eval/")) continue; // eval: short-lived scripts, not the server
    const code = readFileSync(f, "utf8");
    // a pool checkout without the helper loses its error listener until release
    if (/\bpool\??\.connect\(/.test(code)) offenders.push(`${rel}: pool.connect() (use checkout())`);
    // removing a client's listeners without leaving one lets its next error crash the process
    if (/\.removeAllListeners\(\)/.test(code) && /new pg\.Client\(/.test(code))
      offenders.push(`${rel}: removeAllListeners() on a pg client (use retireClient())`);
  }
  assert.deepEqual(offenders, []);
});
