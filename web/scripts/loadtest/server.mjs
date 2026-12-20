// Runner uji beban + dashboard. Jalankan:  node scripts/loadtest/server.mjs  lalu buka http://localhost:4000
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Test, loadScenarios, parseUsers } from "./engine.mjs";

const PORT = Number(process.env.PORT ?? 4000);
const HERE = path.dirname(fileURLToPath(import.meta.url));
let scenarios = await loadScenarios();
let current = null;
const clients = new Set();
let lastSnap = null;
const logs = [];

const send = (type, data) => {
  if (type === "log") { logs.push(data); if (logs.length > 300) logs.shift(); }
  if (type === "snapshot") lastSnap = data;
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of clients) c.write(msg);
};
const json = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
const body = (req) => new Promise((ok) => { let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => ok(b)); });

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(await readFile(path.join(HERE, "dashboard.html")));
    }
    if (req.method === "GET" && url.pathname === "/api/scenarios") {
      scenarios = await loadScenarios(); // muat ulang: skenario baru langsung muncul tanpa restart
      return json(res, 200, scenarios.map(({ run, ...m }) => m));
    }
    if (req.method === "POST" && url.pathname === "/api/users") {
      const { path: p, csv } = JSON.parse(await body(req));
      const text = csv ?? (await readFile(path.resolve(process.cwd(), p), "utf8"));
      return json(res, 200, parseUsers(text));
    }
    if (req.method === "GET" && url.pathname === "/api/events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
      res.write(`event: state\ndata: ${JSON.stringify({ running: !!current, snap: lastSnap, logs })}\n\n`);
      clients.add(res);
      return req.on("close", () => clients.delete(res));
    }
    if (req.method === "POST" && url.pathname === "/api/start") {
      if (current) return json(res, 409, { error: "Tes masih berjalan." });
      const cfg = JSON.parse(await body(req));
      if (!/^https?:\/\//.test(cfg.baseUrl ?? "")) return json(res, 400, { error: "Base URL tidak valid." });
      if (!cfg.users?.length) return json(res, 400, { error: "Daftar akun kosong." });
      if (!cfg.scenarios?.length) return json(res, 400, { error: "Pilih minimal satu skenario." });
      scenarios = await loadScenarios();
      for (const s of cfg.scenarios) if (!scenarios.find((x) => x.id === s.id)) return json(res, 400, { error: `Skenario ${s.id} tidak ada.` });
      cfg.scenarios = cfg.scenarios.map((s) => ({ id: s.id, weight: Math.max(1, Number(s.weight) || 1) }));
      cfg.rate = Math.max(0.01, Number(cfg.rate) || 1);
      cfg.durationSec = Math.max(1, Number(cfg.durationSec) || 60);
      cfg.rampSec = Math.max(0, Number(cfg.rampSec) || 0);
      cfg.maxConcurrent = Math.max(1, Number(cfg.maxConcurrent) || 50);
      cfg.maxUsers = Math.max(0, Number(cfg.maxUsers) || 0);
      lastSnap = null; logs.length = 0;
      current = new Test(cfg, scenarios, send);
      current.run().finally(() => { current = null; });
      return json(res, 200, { ok: true });
    }
    if (req.method === "POST" && url.pathname === "/api/stop") {
      current?.stop();
      return json(res, 200, { ok: true });
    }
    res.writeHead(404); res.end("not found");
  } catch (e) {
    json(res, 500, { error: String(e?.message ?? e) });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Dashboard uji beban: http://localhost:${PORT}  (hanya bisa diakses dari komputer ini)`));
