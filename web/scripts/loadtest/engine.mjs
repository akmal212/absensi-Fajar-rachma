// Engine uji beban: penjadwal kedatangan (per detik / per menit + ramp-up), statistik, snapshot.
import { readdir } from "node:fs/promises";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import { createCtx, StepFailed } from "./vu.mjs";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "scenarios");

/** Muat semua skenario (file tidak berawalan "_"). */
export async function loadScenarios() {
  const out = [];
  for (const f of (await readdir(DIR)).filter((x) => x.endsWith(".mjs") && !x.startsWith("_")).sort()) {
    const mod = (await import(pathToFileURL(path.join(DIR, f)).href)).default;
    if (mod?.id && typeof mod.run === "function") out.push(mod);
  }
  return out;
}

/** CSV titik koma/koma/tab. Kolom: id atau id_login, nama, role, unit, (opsional) password. Password default = ID. */
export function parseUsers(csv) {
  const lines = csv.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const sep = [";", "\t", ","].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
  const head = lines[0].split(sep).map((h) => h.trim().toLowerCase());
  const col = (...names) => head.findIndex((h) => names.includes(h));
  const iId = col("id", "id_login"), iNama = col("nama"), iRole = col("role"), iUnit = col("unit"), iPw = col("password");
  if (iId < 0) throw new Error("Kolom id / id_login tidak ada di CSV");
  return lines.slice(1).map((l) => {
    const c = l.split(sep).map((x) => x.trim());
    const id = c[iId];
    return { id, nama: c[iNama] ?? id, role: c[iRole] ?? "guru", unit: c[iUnit] ?? "", password: (iPw >= 0 && c[iPw]) || id };
  }).filter((u) => u.id);
}

const pct = (arr, q) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(arr.length * q))] : 0);

export class Test {
  constructor(cfg, scenarios, emit) {
    this.cfg = cfg;
    this.scenarios = scenarios;
    this.emit = emit; // (type, payload)
    this.ac = new AbortController();
    this.steps = new Map();
    this.errors = [];
    this.timeline = [];
    this.tick = { started: 0, reqs: 0, errs: 0, lat: [] };
    this.t = { started: 0, finished: 0, okUsers: 0, failUsers: 0, dropped: 0, active: 0, reqs: 0, bytesIn: 0, bytesOut: 0, ms: 0 };
    this.startAt = 0;
    this.done = false;
  }

  stop() { this.ac.abort(); }

  record(user, scen, s) {
    const t = this.t;
    t.reqs++; t.bytesIn += s.bytesIn; t.bytesOut += s.bytesOut; t.ms += s.ms;
    let st = this.steps.get(s.step);
    if (!st) this.steps.set(s.step, (st = { n: 0, ok: 0, fail: 0, lat: [], status: {}, max: 0 }));
    st.n++; s.ok ? st.ok++ : st.fail++;
    st.lat.push(s.ms); st.max = Math.max(st.max, s.ms);
    st.status[s.status || "ERR"] = (st.status[s.status || "ERR"] ?? 0) + 1;
    this.tick.reqs++; this.tick.lat.push(s.ms);
    if (!s.ok) {
      this.tick.errs++;
      this.errors.unshift({ at: new Date().toLocaleTimeString("id-ID"), user: user.id, scen, step: s.step, status: s.status || "ERR", ms: s.ms, note: s.note });
      this.errors.length = Math.min(this.errors.length, 60);
    }
    if (this.cfg.dryRun || !s.ok) this.emit("log", `${s.ok ? "OK " : "GAGAL"} ${user.id} [${scen}] ${s.step} ${s.method} ${s.path} -> ${s.status || "ERR"} ${s.ms}ms ${s.note ?? ""}`);
  }

  async runUser(user, scen) {
    this.t.started++; this.t.active++; this.tick.started++;
    const ctx = createCtx({
      base: this.cfg.baseUrl, user, params: this.cfg.params, signal: this.ac.signal,
      onStep: (s) => this.record(user, scen.id, s),
    });
    try {
      if (scen.login !== false) await ctx.login();
      await scen.run(ctx);
    } catch (e) {
      if (!(e instanceof StepFailed)) this.emit("log", `ERROR ${user.id} [${scen.id}] ${e?.message ?? e}`);
    }
    this.t.active--; this.t.finished++;
    ctx.failed ? this.t.failUsers++ : this.t.okUsers++;
  }

  pickScenario() {
    const list = this.cfg.scenarios;
    let r = Math.random() * list.reduce((a, s) => a + s.weight, 0);
    for (const s of list) if ((r -= s.weight) <= 0) return this.scenarios.find((x) => x.id === s.id);
    return this.scenarios.find((x) => x.id === list[0].id);
  }

  snapshot() {
    const steps = {};
    for (const [name, s] of this.steps) {
      const lat = [...s.lat].sort((a, b) => a - b);
      steps[name] = { n: s.n, ok: s.ok, fail: s.fail, p50: pct(lat, 0.5), p95: pct(lat, 0.95), p99: pct(lat, 0.99), max: s.max, status: s.status };
    }
    return { elapsed: Math.round((Date.now() - this.startAt) / 1000), done: this.done, totals: { ...this.t }, steps, errors: this.errors, timeline: this.timeline.slice(-300) };
  }

  async run() {
    const c = this.cfg;
    const { signal } = this.ac;
    this.startAt = Date.now();
    const timer = setInterval(() => {
      const lat = this.tick.lat.sort((a, b) => a - b);
      this.timeline.push({ t: Math.round((Date.now() - this.startAt) / 1000), started: this.tick.started, reqs: this.tick.reqs, errs: this.tick.errs, p95: pct(lat, 0.95), active: this.t.active });
      this.tick = { started: 0, reqs: 0, errs: 0, lat: [] };
      this.emit("snapshot", this.snapshot());
    }, 1000);

    const sleep = (ms) => new Promise((r) => { const h = setTimeout(r, ms); signal.addEventListener("abort", () => { clearTimeout(h); r(); }, { once: true }); });
    const tasks = new Set();
    let i = 0, next = Date.now();
    const total = c.dryRun ? 1 : c.maxUsers || Infinity;
    this.emit("log", `Mulai: ${c.dryRun ? "dry run 1 user" : `${c.rate} orang/${c.mode === "sec" ? "detik" : "menit"}, ${c.durationSec}s, ramp ${c.rampSec}s`}`);

    while (!signal.aborted && this.t.started + this.t.dropped < total && (c.dryRun || Date.now() - this.startAt < c.durationSec * 1000)) {
      const wait = next - Date.now();
      if (wait > 0) { await sleep(Math.min(wait, 200)); continue; }
      const el = (Date.now() - this.startAt) / 1000;
      const factor = c.rampSec > 0 ? Math.min(1, Math.max(0.05, el / c.rampSec)) : 1;
      const perSec = (c.mode === "sec" ? c.rate : c.rate / 60) * factor;
      next = Date.now() + 1000 / perSec;
      if (this.t.active >= c.maxConcurrent) { this.t.dropped++; continue; }
      const user = c.users[i++ % c.users.length];
      const p = this.runUser(user, this.pickScenario()).finally(() => tasks.delete(p));
      tasks.add(p);
      if (c.dryRun) break;
    }
    // Tunggu VU yang masih jalan (maks 40 dtk setelah stop).
    await Promise.race([Promise.allSettled([...tasks]), new Promise((r) => setTimeout(r, signal.aborted ? 5000 : 60000))]);
    clearInterval(timer);
    this.done = true;
    this.emit("snapshot", this.snapshot());
    this.emit("log", signal.aborted ? "Dihentikan." : "Selesai.");
    this.emit("done", null);
  }
}
