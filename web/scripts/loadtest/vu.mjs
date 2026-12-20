// Mesin virtual user (VU): cookie jar, login Auth.js, helper request yang mencatat latensi per langkah.
// Dipakai oleh engine.mjs. Skenario di folder scenarios/ hanya memakai objek `ctx` dari createCtx().

const TIMEOUT_MS = 30000;

export class StepFailed extends Error {}

export function createCtx({ base, user, params, onStep, signal }) {
  const jar = new Map();
  const origin = base.replace(/\/+$/, "");
  let loggedIn = false;
  let failed = false;

  const cookieHeader = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const storeCookies = (res) => {
    for (const line of res.headers.getSetCookie?.() ?? []) {
      const [pair, ...attrs] = line.split(";");
      const i = pair.indexOf("=");
      if (i < 1) continue;
      const name = pair.slice(0, i).trim();
      const value = pair.slice(i + 1).trim();
      const dead = value === "" || attrs.some((a) => /^\s*max-age=0\s*$/i.test(a));
      if (dead) jar.delete(name);
      else jar.set(name, value);
    }
  };

  /** Satu request ber-nama. Mengembalikan { status, ms, text, headers, ok } dan mencatat ke onStep. */
  async function req(step, method, path, { headers = {}, body, bytesOut = 0, accept } = {}) {
    const t0 = performance.now();
    let status = 0, text = "", bytesIn = 0, resHeaders = new Headers(), err = "";
    try {
      const res = await fetch(origin + path, {
        method,
        body,
        redirect: "manual",
        headers: { cookie: cookieHeader(), "user-agent": "loadtest-absensi/1.0", ...headers },
        signal: AbortSignal.any([AbortSignal.timeout(TIMEOUT_MS), ...(signal ? [signal] : [])]),
      });
      storeCookies(res);
      status = res.status;
      resHeaders = res.headers;
      const buf = await res.arrayBuffer();
      bytesIn = buf.byteLength;
      const ct = res.headers.get("content-type") ?? "";
      if (/text|json|html/.test(ct)) text = new TextDecoder().decode(buf);
    } catch (e) {
      err = e?.name === "TimeoutError" ? "timeout" : String(e?.message ?? e);
    }
    const ms = Math.round(performance.now() - t0);
    const loc = resHeaders.get("location") ?? "";
    const okDefault = status >= 200 && status < 400 && !(status >= 300 && /\/login|error=/.test(loc));
    const ok = accept ? accept(status, loc) : okDefault;
    if (!ok) failed = true;
    onStep({
      step, method, path, status, ms, ok, bytesIn, bytesOut,
      note: err || (!ok ? (loc ? `-> ${loc}` : text.replace(/\s+/g, " ").slice(0, 160)) : ""),
    });
    return { status, ms, text, headers: resHeaders, ok, err };
  }

  const ctx = {
    user,
    params,
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    get: (step, path, opts) => req(step, "GET", path, opts),
    postJson: (step, path, obj, opts) =>
      req(step, "POST", path, {
        ...opts,
        headers: { "content-type": "application/json", ...(opts?.headers ?? {}) },
        body: JSON.stringify(obj),
        bytesOut: JSON.stringify(obj).length,
      }),
    postForm: (step, path, fields, files = {}, opts) => {
      const fd = new FormData();
      let size = 0;
      for (const [k, v] of Object.entries(fields)) { fd.append(k, String(v)); size += String(v).length; }
      for (const [k, f] of Object.entries(files)) { fd.append(k, new Blob([f.data], { type: f.type }), f.name); size += f.data.length; }
      return req(step, "POST", path, { ...opts, body: fd, bytesOut: size });
    },
    /** Login Auth.js (csrf lalu callback credentials). Dipanggil engine sebelum skenario. */
    async login() {
      const c = await req("csrf", "GET", "/api/auth/csrf", { accept: (s) => s === 200 });
      let csrf = "";
      try { csrf = JSON.parse(c.text).csrfToken; } catch {}
      if (!csrf) throw new StepFailed("csrf gagal");
      const body = new URLSearchParams({ csrfToken: csrf, id: user.id, password: user.password, callbackUrl: origin + "/", json: "true" }).toString();
      await req("login", "POST", "/api/auth/callback/credentials", {
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
        bytesOut: body.length,
        // Auth.js membalas 200 + {url} (atau 302). Berhasil hanya jika cookie sesi terbentuk.
        accept: (s) => s >= 200 && s < 400 && [...jar.keys()].some((k) => k.includes("session-token")),
      });
      loggedIn = [...jar.keys()].some((k) => k.includes("session-token"));
      if (!loggedIn) throw new StepFailed("login gagal");
    },
    get loggedIn() { return loggedIn; },
    get failed() { return failed; },
  };
  return ctx;
}

/** JPEG dummy valid dengan ukuran diatur (KB), untuk POST /api/absen. */
export function dummyJpeg(kb = 150) {
  const head = Buffer.from(
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
    "base64",
  );
  const pad = Math.max(0, Math.min(kb, 390) * 1024 - head.length);
  return Buffer.concat([head, Buffer.alloc(pad)]);
}
