import "server-only";
import { db, newId } from "../db";
import { renderNotifEmail } from "../email-template";
import { env } from "../google";
import { sendMail } from "../mail";
import { nowParts } from "../time";
import { notifEmail, type Pegawai } from "./pegawai";
import { getBranding } from "./settings";

export type Notifikasi = {
  _row: number;
  id: string;
  pegawai_id: string;
  judul: string;
  isi: string;
  link: string;
  dibaca: string;
  dibuat: string;
  email_terkirim: string;
};

/**
 * Buat notifikasi di aplikasi, lalu kirim email jika pegawai punya email.
 * Tanpa email, notifikasi hanya muncul di akun (lonceng).
 */
export async function notify(p: Pegawai, n: { judul: string; isi: string; link?: string }) {
  const email = notifEmail(p);
  const url = n.link ? new URL(n.link, env.appUrl).toString() : env.appUrl;
  let sent = false;
  if (email) {
    const b = await getBranding();
    const m = renderNotifEmail({ sekolah: b.name, warna: b.color, nama: p.nama, judul: n.judul, isi: n.isi, url });
    sent = await sendMail(email, m.subject, m.text, m.html);
  }
  const t = nowParts();
  await db.append("Notifikasi", {
    id: newId("N"),
    pegawai_id: p.id,
    judul: n.judul,
    isi: n.isi,
    link: n.link ?? "",
    dibaca: "Tidak",
    dibuat: `${t.date} ${t.time}`,
    email_terkirim: sent ? "Ya" : email ? "Gagal" : "Tidak ada email",
  });
}

export async function listNotifikasi(pegawaiId: string) {
  return ((await db.all("Notifikasi")) as unknown as Notifikasi[])
    .filter((n) => n.pegawai_id === pegawaiId)
    .reverse()
    .slice(0, 100);
}

export async function unreadCount(pegawaiId: string) {
  return (await listNotifikasi(pegawaiId)).filter((n) => n.dibaca !== "Ya").length;
}

export async function markAllRead(pegawaiId: string) {
  const rows = (await db.all("Notifikasi", { fresh: true })).filter((n) => n.pegawai_id === pegawaiId && n.dibaca !== "Ya");
  for (const r of rows) await db.update("Notifikasi", r._row, { dibaca: "Ya" });
}
