import "server-only";
import { createHash, randomBytes, randomInt } from "crypto";
import { db } from "../db";

export type Perangkat = {
  _row: number;
  device_id: string;
  nama: string;
  lokasi: string;
  serial: string;
  token_hash: string;
  status: string;
  terakhir_online: string;
  firmware: string;
  /** Antrean perintah (JSON array), misal [{"cmd":"enroll","finger_id":3,"pegawai_id":"P.."}] */
  perintah: string;
};

export type Command = { id: string; cmd: "enroll" | "delete" | "sync_time"; finger_id?: number; pegawai_id?: string; nama?: string };

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const newToken = () => randomBytes(24).toString("base64url");
export const pairCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export async function listPerangkat(fresh = false) {
  return ((await db.all("Perangkat", { fresh })) as unknown as Perangkat[]).filter((d) => d.device_id);
}

/** Perangkat dianggap online jika heartbeat terakhir < 7 menit (heartbeat tiap 5 menit + toleransi). */
export function isOnline(d: Perangkat, nowMs = Date.now()) {
  const t = Date.parse(d.terakhir_online);
  return Number.isFinite(t) && nowMs - t < 7 * 60_000;
}

export function commands(d: Perangkat): Command[] {
  try {
    const v = JSON.parse(d.perintah || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Autentikasi perangkat dari header Authorization: Bearer <token>. */
export async function deviceFromRequest(req: Request) {
  const h = req.headers.get("authorization") ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!token) return null;
  const hash = hashToken(token);
  const d = (await listPerangkat()).find((x) => x.token_hash === hash);
  return d && d.status === "Aktif" ? d : null;
}
