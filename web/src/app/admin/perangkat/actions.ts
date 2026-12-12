"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { db, newId } from "@/lib/db";
import { audit } from "@/lib/repo/audit";
import { getPegawai, listPegawai } from "@/lib/repo/pegawai";
import { commands, hashToken, listPerangkat, newToken } from "@/lib/repo/perangkat";
import { currentUser } from "@/lib/session";

async function admin() {
  const p = await currentUser();
  if (!p || p.role !== "admin") throw new Error("Khusus admin");
  return p;
}

const Claim = z.object({
  kode: z.string().regex(/^\d{6}$/, "Kode harus 6 angka"),
  nama: z.string().trim().min(2, "Beri nama perangkat").max(60),
  lokasi: z.string().trim().max(80).default(""),
});

/** Admin memasukkan kode 6 digit yang tampil di LCD ESP32. */
export async function klaimPerangkat(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const r = Claim.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const rows = await db.all("Pairing", { fresh: true });
  const row = rows.find((x) => x.kode === r.data.kode && x.status === "Menunggu");
  if (!row) return { error: "Kode tidak ditemukan atau sudah dipakai. Tekan tombol pairing di perangkat untuk kode baru." };
  if (Date.parse(row.kadaluarsa) < Date.now()) return { error: "Kode sudah kedaluwarsa (10 menit). Minta kode baru dari perangkat." };

  const deviceId = newId("D");
  const token = newToken();
  // Satu serial = satu perangkat: pairing ulang menggantikan token lama.
  const old = (await listPerangkat(true)).find((d) => d.serial === row.serial);
  if (old) await db.update("Perangkat", old._row, { nama: r.data.nama, lokasi: r.data.lokasi, token_hash: hashToken(token), status: "Aktif", perintah: "" });
  const id = old?.device_id ?? deviceId;
  if (!old) await db.append("Perangkat", { device_id: id, nama: r.data.nama, lokasi: r.data.lokasi, serial: row.serial, token_hash: hashToken(token), status: "Aktif" });
  await db.update("Pairing", row._row, { status: "Diklaim", device_id: id, token_sekali: token });
  await audit(me, old ? "Pairing ulang perangkat" : "Hubungkan perangkat", `${r.data.nama} (${id})`, null, { serial: row.serial, lokasi: r.data.lokasi });
  revalidatePath("/admin/perangkat");
  return { ok: `Perangkat "${r.data.nama}" terhubung. Perangkat akan menerima akses dalam beberapa detik.` };
}

export async function ubahStatusPerangkat(deviceId: string, status: "Aktif" | "Nonaktif") {
  const me = await admin();
  const d = (await listPerangkat(true)).find((x) => x.device_id === deviceId);
  if (!d) return { error: "Perangkat tidak ditemukan" };
  await db.update("Perangkat", d._row, { status });
  await audit(me, status === "Aktif" ? "Aktifkan perangkat" : "Nonaktifkan perangkat", `${d.nama} (${deviceId})`, d.status, status);
  revalidatePath("/admin/perangkat");
  return { ok: "Tersimpan" };
}

export async function cabutPerangkat(deviceId: string) {
  const me = await admin();
  const d = (await listPerangkat(true)).find((x) => x.device_id === deviceId);
  if (!d) return { error: "Perangkat tidak ditemukan" };
  // Token dicabut: perangkat harus pairing ulang dengan kode baru.
  await db.update("Perangkat", d._row, { token_hash: "", status: "Nonaktif", perintah: "" });
  await audit(me, "Cabut akses perangkat", `${d.nama} (${deviceId})`, "Aktif", "Token dicabut");
  revalidatePath("/admin/perangkat");
  return { ok: "Akses dicabut" };
}

/** Antre perintah enroll sidik jari; finger_id kosong berikutnya dipilih otomatis. */
export async function antreEnroll(deviceId: string, pegawaiId: string) {
  const me = await admin();
  const [d, p, semua] = await Promise.all([listPerangkat(true).then((l) => l.find((x) => x.device_id === deviceId)), getPegawai(pegawaiId, true), listPegawai({ fresh: true })]);
  if (!d || d.status !== "Aktif") return { error: "Perangkat tidak aktif" };
  if (!p) return { error: "Pegawai tidak ditemukan" };
  const q = commands(d);
  if (q.some((c) => c.cmd === "enroll" && c.pegawai_id === pegawaiId)) return { error: "Perintah enroll untuk pegawai ini sudah menunggu di perangkat." };
  const used = new Set([...semua.filter((x) => x.finger_id !== "").map((x) => Number(x.finger_id)), ...q.filter((c) => c.finger_id !== undefined).map((c) => c.finger_id!)]);
  let fid = 1;
  while (used.has(fid) && fid <= 161) fid++;
  if (fid > 161) return { error: "Slot sidik jari penuh (maksimal 162)." };
  q.push({ id: newId("C"), cmd: "enroll", finger_id: fid, pegawai_id: pegawaiId, nama: p.nama });
  await db.update("Perangkat", d._row, { perintah: JSON.stringify(q) });
  await audit(me, "Antre enroll sidik jari", `${p.nama} → ${d.nama}`, null, { finger_id: fid });
  revalidatePath("/admin/perangkat");
  return { ok: `Perintah dikirim. ${p.nama} akan memakai slot #${fid}; minta ${p.nama} menempelkan jari di perangkat.` };
}

export async function batalkanPerintah(deviceId: string, commandId: string) {
  await admin();
  const d = (await listPerangkat(true)).find((x) => x.device_id === deviceId);
  if (!d) return { error: "Perangkat tidak ditemukan" };
  const q = commands(d).filter((c) => c.id !== commandId);
  await db.update("Perangkat", d._row, { perintah: q.length ? JSON.stringify(q) : "" });
  revalidatePath("/admin/perangkat");
  return { ok: "Dibatalkan" };
}
