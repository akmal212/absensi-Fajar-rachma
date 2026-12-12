#!/usr/bin/env node
// Simulator ESP32 untuk menguji API perangkat tanpa hardware.
//
//   node scripts/simulate-device.mjs pair                  → minta kode pairing, tunggu admin klaim, simpan token
//   node scripts/simulate-device.mjs scan <finger_id> [ts] → kirim 1 scan (ts opsional: "2026-12-12 07:05:00")
//   node scripts/simulate-device.mjs batch <id@ts,id@ts>   → kirim banyak scan (simulasi log offline)
//   node scripts/simulate-device.mjs heartbeat             → kirim heartbeat, tampilkan perintah (mis. enroll)
//
// Env: BASE (default http://localhost:3000), SERIAL (default SIM-ESP32-0001)
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:3000";
const SERIAL = process.env.SERIAL ?? "SIM-ESP32-0001";
const FILE = new URL("./.device.json", import.meta.url);
const post = async (path, body, token) => {
  const r = await fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const saved = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : null);
const now = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace("T", " "); // WIB
const [cmd, ...args] = process.argv.slice(2);

if (cmd === "pair") {
  const s = await post("/api/device/pair/start", { serial: SERIAL });
  console.log("Kode pairing (tampil di LCD):", s.body.code, "— masukkan di Admin > Hubungkan Perangkat");
  for (let i = 0; i < 200; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const p = await post("/api/device/pair/status", { serial: SERIAL, code: s.body.code });
    process.stdout.write(`status: ${p.body.status}\r`);
    if (p.body.status === "paired") {
      writeFileSync(FILE, JSON.stringify(p.body));
      console.log("\nTerhubung! device_id =", p.body.device_id, "(token disimpan di scripts/.device.json)");
      process.exit(0);
    }
    if (["expired", "unknown"].includes(p.body.status)) break;
  }
  console.log("\nGagal / kedaluwarsa");
  process.exit(1);
}

const d = saved();
if (!d) {
  console.error("Belum pairing. Jalankan: node scripts/simulate-device.mjs pair");
  process.exit(1);
}
if (cmd === "scan") {
  const r = await post("/api/device/attendance", { events: [{ finger_id: Number(args[0]), ts: args[1] ?? now() }] }, d.token);
  console.log(r.status, JSON.stringify(r.body, null, 2));
} else if (cmd === "batch") {
  const events = args[0].split(",").map((x) => {
    const [id, ...ts] = x.split("@");
    return { finger_id: Number(id), ts: ts.join("@") || now() };
  });
  const r = await post("/api/device/attendance", { events }, d.token);
  console.log(r.status, JSON.stringify(r.body, null, 2));
} else if (cmd === "heartbeat") {
  const r = await post("/api/device/heartbeat", { firmware: "sim-1.0" }, d.token);
  console.log(r.status, JSON.stringify(r.body, null, 2));
} else console.log("Perintah: pair | scan <finger_id> [ts] | batch <id@ts,...> | heartbeat");
