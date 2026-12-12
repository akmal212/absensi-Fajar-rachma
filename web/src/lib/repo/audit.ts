import "server-only";
import { db } from "../db";
import { nowParts } from "../time";

const short = (v: unknown) => {
  if (v === undefined || v === null || v === "") return "";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 1500 ? s.slice(0, 1500) + "…" : s;
};

export async function audit(admin: { nama: string; id: string }, aksi: string, target: string, sebelum?: unknown, sesudah?: unknown) {
  const n = nowParts();
  await db.append("AuditLog", {
    waktu: `${n.date} ${n.time}`,
    admin: `${admin.nama} (${admin.id})`,
    aksi,
    target,
    sebelum: short(sebelum),
    sesudah: short(sesudah),
  });
}

export async function listAudit(limit = 300) {
  const rows = await db.all("AuditLog");
  return rows.slice(-limit).reverse();
}
