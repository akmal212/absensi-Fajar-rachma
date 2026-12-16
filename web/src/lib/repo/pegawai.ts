import "server-only";
import bcrypt from "bcryptjs";
import { db, newId, type Row } from "../db";

export type Role = "yayasan" | "admin" | "guru";

export type Pegawai = {
  _row: number;
  id: string;
  id_login: string;
  nama: string;
  jabatan: string;
  email_google: string;
  email_notifikasi: string;
  password_hash: string;
  role: Role;
  foto_profil: string;
  bank: string;
  no_rekening: string;
  nama_pemilik_rekening: string;
  finger_id: string;
  device_id: string;
  aktif: boolean;
  /** Kode unit sekolah (TK / KB / TPQ); kosong = memakai pengaturan global. */
  unit: string;
};

const yes = (v: string) => !/^(tidak|no|false|0|nonaktif)$/i.test((v || "Ya").trim());

function toRole(v: string | undefined): Role {
  const x = (v ?? "").trim().toLowerCase();
  return x === "yayasan" ? "yayasan" : x === "admin" ? "admin" : "guru";
}

export function toPegawai(r: Row): Pegawai {
  return {
    _row: r._row,
    id: r.id,
    id_login: r.id_login ?? r.nip ?? "",
    nama: r.nama,
    jabatan: r.jabatan ?? "",
    email_google: (r.email_google ?? "").toLowerCase(),
    email_notifikasi: (r.email_notifikasi ?? "").toLowerCase(),
    password_hash: PASS_LAMA.includes(r.password_hash) ? "" : (r.password_hash ?? ""),
    role: toRole(r.role),
    foto_profil: r.foto_profil ?? "",
    bank: r.bank ?? "",
    no_rekening: r.no_rekening ?? "",
    nama_pemilik_rekening: r.nama_pemilik_rekening ?? "",
    finger_id: r.finger_id ?? "",
    device_id: r.device_id ?? "",
    aktif: yes(r.aktif),
    unit: (r.unit ?? "").trim().toUpperCase(),
  };
}

export async function listPegawai(opts: { fresh?: boolean } = {}) {
  return (await db.all("Pegawai", opts)).filter((r) => r.id).map(toPegawai);
}

export async function getPegawai(id: string, fresh = false) {
  return (await listPegawai({ fresh })).find((p) => p.id === id) ?? null;
}

export async function findByLoginId(loginId: string) {
  const n = loginId.trim();
  return (await listPegawai()).find((p) => p.id_login === n) ?? null;
}

/** Teks di sel password_hash selama password belum diganti (artinya: password = ID). */
export const PASS_DEFAULT = "(pass masih ID)";
/** Penanda versi lama tetap dikenali sampai sheet dimigrasi. */
const PASS_LAMA = [PASS_DEFAULT, "(pass masih NIP)"];

/** Password kosong / bertanda PASS_DEFAULT di sheet = password default sama dengan ID. */
export async function verifyPassword(p: Pegawai, password: string) {
  if (!p.password_hash) return password === p.id_login;
  return bcrypt.compare(password, p.password_hash);
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);

export async function updatePegawai(id: string, patch: Partial<Record<keyof Pegawai, string>>) {
  const r = await db.updateWhere("Pegawai", (x) => x.id === id, patch);
  return r ? toPegawai(r) : null;
}

export async function createPegawai(data: Partial<Record<keyof Pegawai, string>>) {
  const id = newId("P");
  await db.append("Pegawai", { aktif: "Ya", role: "guru", ...data, password_hash: data.password_hash || PASS_DEFAULT, id });
  return id;
}

/** Email tujuan notifikasi: email_notifikasi, kalau kosong pakai email Google. */
export const notifEmail = (p: Pegawai) => p.email_notifikasi || p.email_google || "";

export const maskRekening = (no: string) => (no ? "•••• " + no.slice(-4) : "");

/** Data aman untuk dikirim ke client (tanpa hash password). */
export function publicPegawai(p: Pegawai, opts: { showRekening?: boolean } = {}) {
  const { password_hash, _row, ...rest } = p;
  void password_hash;
  void _row;
  return {
    ...rest,
    no_rekening: opts.showRekening ? p.no_rekening : maskRekening(p.no_rekening),
    pakai_password_default: !p.password_hash,
  };
}
export type PublicPegawai = ReturnType<typeof publicPegawai>;
