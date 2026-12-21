// Stands in for Cloudflare D1 on this machine: answers the same query address from a local SQLite database, so the
// demo and the tests never reach the live one.
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";

export const DEMO_D1 = { CLOUDFLARE_ACCOUNT_ID: "demo", CLOUDFLARE_D1_DATABASE_ID: "demo", CLOUDFLARE_D1_TOKEN: "demo" };

// Starts it and returns the settings that point the site's code at it. `file` is ":memory:" or a path.
export async function startDemoD1(file = ":memory:") {
  const db = new DatabaseSync(file);
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const answer = (status, data) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));
    try {
      if (req.headers.authorization !== "Bearer demo") return answer(403, { success: false, errors: [{ message: "Authentication error" }], result: null });
      const { batch } = JSON.parse(body);
      db.exec("BEGIN");
      const result = batch.map(({ sql, params = [] }) => ({ success: true, results: db.prepare(sql).all(...params) }));
      db.exec("COMMIT");
      answer(200, { success: true, errors: [], result });
    } catch (err) {
      if (db.isTransaction) db.exec("ROLLBACK");
      answer(400, { success: false, errors: [{ message: String(err.message) }], result: null });
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  server.unref();
  return { ...DEMO_D1, D1_API_BASE: `http://127.0.0.1:${server.address().port}` };
}
