/**
 * Postgres clients that outlive one query. node-postgres emits `error` on a client whose connection drops, and an
 * `error` event with no listener is an uncaught exception that ends the process. A pooled client has the pool's
 * listener only while it is idle (pg-pool removes it on checkout and puts it back on release), and a dropped
 * connection emits twice (the socket's error, then "Connection terminated unexpectedly" when it ends), so a handler
 * that removes its own listener on the first one crashes on the second. Every client that waits on anything but its
 * own query (a session lock held around a download, a provider slot held around a model call, a transaction around
 * caller code, a LISTEN connection) goes through these two helpers. test/pg-clients.test.ts holds the rule.
 */
import type pg from "pg";

const ignore = () => {};

/** A checked-out pool client that keeps an `error` listener until it is released. */
interface Checkout {
  client: pg.PoolClient;
  /** The connection's error, once it has dropped (its queries then fail with "not queryable"). */
  broken(): Error | undefined;
  /** Back to the pool, or closed when `destroy` is set or the connection dropped while checked out. */
  release(destroy?: Error | boolean): void;
}

export async function checkout(pool: Pick<pg.Pool, "connect">): Promise<Checkout> {
  const client = await pool.connect();
  let dropped: Error | undefined;
  const onError = (err: Error) => void (dropped ??= err);
  client.on("error", onError);
  let released = false;
  return {
    client,
    broken: () => dropped,
    release(destroy) {
      if (released) return;
      released = true;
      client.removeListener("error", onError);
      client.release(destroy || dropped);
    },
  };
}

/**
 * Stop using a dedicated client (a LISTEN connection that dropped, or one being shut down): drop its listeners but keep
 * one that ignores errors, so the second error of a dropped connection, or one while it ends, cannot escape.
 */
export function retireClient(client: pg.Client): void {
  client.removeAllListeners();
  client.on("error", ignore);
  void client.end().catch(ignore);
}
