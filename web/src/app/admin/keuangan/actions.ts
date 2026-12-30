"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, newId, type RowInput } from "@/lib/db";
import { driveLink, fileFromForm, saveFile } from "@/lib/files";
import {
  ASAL_KATEGORI,
  bagiPembayaran,
  cariGelombang,
  DAFTAR_ULANG,
  geserTahun,
  hitungTagihan,
  jumlah,
  KATEGORI,
  labelTahun,
  NAMA_KATEGORI,
  NAMA_POS,
  NOL,
  POS,
  salinAturan,
  tahunSah,
  zAturan,
  zDokumen,
  zNominal,
  type Kategori,
  type Nominal,
} from "@/lib/pmb/aturan";
import { ATURAN_BAWAAN, DOKUMEN_BAWAAN, TAHUN_BAWAAN } from "@/lib/pmb/bawaan";
import { audit } from "@/lib/repo/audit";
import { getTahun, KATEGORI_KAS, listBayar, listKas, listMurid, listTahun, PINDAH, sudahBayar } from "@/lib/repo/keuangan";
import { actionYayasan } from "@/lib/session";
import { nowParts, rupiah } from "@/lib/time";

export type Hasil = { ok?: string; error?: string };
type Saya = Awaited<ReturnType<typeof actionYayasan>>;

/** Semua action keuangan khusus yayasan; galat dikembalikan sebagai pesan. */
async function jalankan(fn: (me: Saya) => Promise<Hasil>): Promise<Hasil> {
  try {
    const me = await actionYayasan();
    const h = await fn(me);
    if (h.ok) revalidatePath("/admin/keuangan", "layout");
    return h;
  } catch (e) {
    if (e instanceof z.ZodError) return { error: `${e.issues[0].message}${e.issues[0].path.length ? ` (${e.issues[0].path.join(" > ")})` : ""}` };
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan" };
  }
}
const stempel = () => {
  const n = nowParts();
  return `${n.date} ${n.time}`;
};
const zTahun = z.string().refine(tahunSah, "Tahun ajaran tidak valid");
const zTanggal = z.iso.date("Tanggal tidak valid").refine((d) => d >= "2015-01-01" && d < "2100-01-01", "Tanggal tidak valid");
const bersih = (s: string) => s.replace(/\r\n?/g, "\n").trim();

/* ---------------- Aturan & dokumen per tahun ---------------- */

const MAKS_SEL = 45_000; // batas satu sel Google Sheets 50.000 karakter
function kemas(v: unknown, nama: string) {
  const s = JSON.stringify(v);
  if (s.length > MAKS_SEL) throw new Error(`${nama} terlalu panjang. Pendekkan teksnya.`);
  return s;
}

/** Buat draf tahun baru: salin dari tahun yang ada, atau dari isi bawaan (brosur 2026/2027). */
export async function buatTahun(dari: string, ke: string): Promise<Hasil> {
  return jalankan(async (me) => {
    zTahun.parse(ke);
    const semua = await listTahun({ fresh: true });
    if ((await db.all("PmbTahun", { fresh: true })).some((r) => r.id === ke)) return { error: `PMB ${labelTahun(ke)} sudah ada.` };
    const src = dari ? semua.find((t) => t.id === dari) : { id: TAHUN_BAWAAN, aturan: ATURAN_BAWAAN, dokumen: DOKUMEN_BAWAAN };
    if (!src) return { error: "Tahun asal tidak ditemukan." };
    const aturan = salinAturan(src.aturan, +ke.slice(0, 4) - +src.id.slice(0, 4));
    await db.append("PmbTahun", { id: ke, status: "Draf", aturan: kemas(aturan, "Aturan"), dokumen: kemas(src.dokumen, "Dokumen"), diubah_oleh: me.nama, diubah: stempel() });
    await audit(me, "Buat PMB", labelTahun(ke), null, `disalin dari ${labelTahun(src.id)}`);
    return { ok: `Draf PMB ${labelTahun(ke)} dibuat.` };
  });
}

export async function simpanTahun(id: string, aturan: unknown, dokumen: unknown): Promise<Hasil> {
  return jalankan(async (me) => {
    const a = zAturan.parse(aturan);
    const d = zDokumen.parse(dokumen);
    const lama = await getTahun(id, { fresh: true });
    if (!lama) return { error: "PMB tahun ini tidak ditemukan. Muat ulang halaman." };
    await db.update("PmbTahun", lama._row, { aturan: kemas(a, "Aturan"), dokumen: kemas(d, "Dokumen"), diubah_oleh: me.nama, diubah: stempel() });
    const beda = KATEGORI.flatMap((k) => POS.filter((p) => a.kategori[k].tarif[p] !== lama.aturan.kategori[k].tarif[p]).map((p) => `${NAMA_KATEGORI[k]} ${NAMA_POS[p]}: ${rupiah(lama.aturan.kategori[k].tarif[p])} -> ${rupiah(a.kategori[k].tarif[p])}`));
    await audit(me, "Ubah aturan PMB", labelTahun(id), null, beda.join("; ") || "teks / gelombang / keringanan");
    return { ok: "Aturan PMB tersimpan. Tagihan murid yang sudah terdaftar tidak berubah." };
  });
}

export async function ubahStatusTahun(id: string, status: "Aktif" | "Draf" | "Arsip"): Promise<Hasil> {
  return jalankan(async (me) => {
    z.enum(["Aktif", "Draf", "Arsip"]).parse(status);
    const semua = await listTahun({ fresh: true });
    const t = semua.find((x) => x.id === id);
    if (!t) return { error: "Tahun tidak ditemukan." };
    // Hanya satu tahun yang aktif.
    if (status === "Aktif") for (const x of semua) if (x.id !== id && x.status === "Aktif") await db.update("PmbTahun", x._row, { status: "Arsip" });
    await db.update("PmbTahun", t._row, { status, diubah_oleh: me.nama, diubah: stempel() });
    await audit(me, "Status PMB", labelTahun(id), t.status, status);
    return { ok: `PMB ${labelTahun(id)} sekarang ${status}.` };
  });
}

export async function hapusTahun(id: string): Promise<Hasil> {
  return jalankan(async (me) => {
    const t = await getTahun(id, { fresh: true });
    if (!t) return { error: "Tahun tidak ditemukan." };
    if (t.status !== "Draf") return { error: "Hanya draf yang bisa dihapus." };
    if ((await listMurid({ tahun: id }, { fresh: true })).length) return { error: "Sudah ada murid di tahun ini, jadi tidak bisa dihapus." };
    await db.deleteRows("PmbTahun", [t._row]);
    await audit(me, "Hapus draf PMB", labelTahun(id));
    return { ok: "Draf dihapus." };
  });
}

/* ---------------- Murid ---------------- */

const zTambah = z.object({
  tahun: zTahun,
  kategori: z.enum(KATEGORI),
  tanggal: zTanggal,
  cara: z.enum(["tunai", "cicil"]),
  kuotaPenuh: z.boolean(),
  keringanan: z.string().max(20),
  murid: z.array(z.object({ nama: z.string().trim().min(2, "Nama terlalu pendek").max(80), asal_id: z.string().max(30) })).min(1, "Belum ada nama").max(100, "Maksimal 100 anak sekali simpan"),
  lunas: z.boolean(),
  metode: z.enum(["Tunai", "Transfer"]),
});

const kunciNama = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

async function nomorKuitansi(tahun: string) {
  const awal = `KW-${tahun.slice(2, 4)}${tahun.slice(7, 9)}-`;
  let n = 0;
  for (const r of await db.all("PmbBayar", { fresh: true })) if (r.no_kuitansi?.startsWith(awal)) n = Math.max(n, Number(r.no_kuitansi.slice(awal.length)) || 0);
  return () => awal + String(++n).padStart(4, "0");
}

export async function tambahMurid(input: z.input<typeof zTambah>): Promise<Hasil> {
  return jalankan(async (me) => {
    const v = zTambah.parse(input);
    const t = await getTahun(v.tahun, { fresh: true });
    if (!t) return { error: `Aturan PMB ${labelTahun(v.tahun)} belum dibuat. Buat dulu di menu Aturan & Docs.` };
    if (v.keringanan && !t.aturan.keringanan.some((k) => k.kode === v.keringanan)) return { error: "Keringanan tidak dikenal." };
    const semua = await listMurid({}, { fresh: true });
    const ada = semua.filter((m) => m.tahun === v.tahun);
    const namaAda = new Set(ada.map((m) => kunciNama(m.nama)));
    const asalAda = new Set(ada.map((m) => m.asal_id).filter(Boolean));
    const dobel: string[] = [];
    const baru = v.murid.filter((m) => {
      const k = kunciNama(m.nama);
      if (namaAda.has(k) || (m.asal_id && asalAda.has(m.asal_id))) {
        dobel.push(m.nama);
        return false;
      }
      if (m.asal_id && !semua.some((x) => x.id === m.asal_id && x.tahun === geserTahun(v.tahun, -1) && ASAL_KATEGORI[v.kategori]?.includes(x.kategori))) throw new Error(`Data tahun lalu untuk ${m.nama} tidak cocok.`);
      namaAda.add(k);
      return true;
    });
    if (!baru.length) return { error: `Semua nama sudah terdaftar di ${labelTahun(v.tahun)}: ${dobel.join(", ")}` };
    const h = hitungTagihan(t.aturan, v);
    const baris = baru.map((m) => ({
      id: newId("M"),
      tahun: v.tahun,
      nama: m.nama,
      kategori: v.kategori,
      tgl_daftar: v.tanggal,
      gelombang: h.gelombang,
      cara_bayar: v.cara,
      keringanan: v.keringanan,
      ...h.nominal,
      total: h.total,
      alasan: "",
      catatan: "",
      status: "Aktif",
      asal_id: m.asal_id,
      dibuat_oleh: me.nama,
      dibuat: stempel(),
    }));
    await db.append("PmbMurid", ...baris);
    if (v.lunas && h.total > 0) {
      const no = await nomorKuitansi(v.tahun);
      await db.append("PmbBayar", ...baris.map((m) => barisBayar({ ...m, tahun: v.tahun }, h.nominal, no(), v.tanggal, v.metode, "", me.nama)));
    }
    await audit(me, "Tambah murid PMB", `${NAMA_KATEGORI[v.kategori]} ${labelTahun(v.tahun)}`, null, `${baris.length} anak @ ${rupiah(h.total)}${v.lunas ? ", langsung lunas" : ""}`);
    return { ok: `${baris.length} murid ditambahkan.${dobel.length ? ` Dilewati karena sudah ada: ${dobel.join(", ")}.` : ""}` };
  });
}

const barisBayar = (m: { id: string; nama: string; tahun: string }, n: Nominal, no: string, tanggal: string, metode: string, catatan: string, oleh: string): RowInput => ({
  id: newId("B"),
  no_kuitansi: no,
  murid_id: m.id,
  nama: m.nama,
  tahun: m.tahun,
  tanggal,
  ...n,
  total: jumlah(n),
  metode,
  catatan,
  status: "Sah",
  alasan_batal: "",
  dicatat_oleh: oleh,
  dibuat: stempel(),
});

const zUbah = z.object({
  perubahan: z.array(z.object({ id: z.string(), nama: z.string().trim().min(2, "Nama terlalu pendek").max(80).optional(), nominal: zNominal.partial().optional(), keringanan: z.string().max(20).optional() })).min(1).max(200),
  alasan: z.string().trim().max(300),
});

/** Simpan hasil edit tabel (mirip Excel). Mengubah nominal wajib menyebutkan alasan. */
export async function ubahMurid(input: z.input<typeof zUbah>): Promise<Hasil> {
  return jalankan(async (me) => {
    const v = zUbah.parse(input);
    if (v.perubahan.some((p) => p.nominal) && v.alasan.length < 3) return { error: "Isi alasan perubahan nominal." };
    const [semua, bayar] = await Promise.all([listMurid({}, { fresh: true }), listBayar({}, { fresh: true })]);
    const lunas = sudahBayar(bayar);
    const tahun = v.perubahan.some((p) => p.keringanan !== undefined) ? await listTahun({ fresh: true }) : [];
    const namaKeringanan = (t: string, kode: string) => (kode ? (tahun.find((x) => x.id === t)?.aturan.keringanan.find((k) => k.kode === kode)?.nama ?? kode) : "tanpa keringanan");
    const siap = v.perubahan.map((p) => {
      const m = semua.find((x) => x.id === p.id);
      if (!m) throw new Error("Data murid berubah. Muat ulang halaman.");
      if (p.keringanan && !tahun.find((x) => x.id === m.tahun)?.aturan.keringanan.some((k) => k.kode === p.keringanan)) throw new Error("Keringanan tidak dikenal.");
      const n = { ...m.tagihan, ...p.nominal };
      for (const x of POS) if (n[x] < (lunas.get(m.id)?.[x] ?? 0)) throw new Error(`${m.nama}: ${NAMA_POS[x]} tidak boleh di bawah yang sudah dibayar (${rupiah(lunas.get(m.id)![x])}).`);
      return { m, n, p };
    });
    for (const { m, n, p } of siap) {
      // Ganti status keringanan tidak menghitung ulang tagihan.
      await db.update("PmbMurid", m._row, { ...(p.nama ? { nama: p.nama } : {}), ...(p.keringanan !== undefined ? { keringanan: p.keringanan } : {}), ...(p.nominal ? { ...p.nominal, total: jumlah(n), alasan: v.alasan } : {}) });
      const ket = POS.filter((x) => n[x] !== m.tagihan[x]).map((x) => `${NAMA_POS[x]} ${rupiah(m.tagihan[x])} -> ${rupiah(n[x])}`);
      if (p.nama && p.nama !== m.nama) ket.push(`nama -> ${p.nama}`);
      if (p.keringanan !== undefined && p.keringanan !== m.keringanan) ket.push(`keringanan ${namaKeringanan(m.tahun, m.keringanan)} -> ${namaKeringanan(m.tahun, p.keringanan)}`);
      await audit(me, "Ubah murid PMB", `${m.nama} ${labelTahun(m.tahun)}`, null, `${ket.join("; ")}${v.alasan ? ` (${v.alasan})` : ""}`);
    }
    return { ok: `${siap.length} murid diperbarui.` };
  });
}

export async function statusMurid(id: string, status: "Aktif" | "Mundur"): Promise<Hasil> {
  return jalankan(async (me) => {
    z.enum(["Aktif", "Mundur"]).parse(status);
    const m = (await listMurid({}, { fresh: true })).find((x) => x.id === id);
    if (!m) return { error: "Murid tidak ditemukan." };
    await db.update("PmbMurid", m._row, { status });
    await audit(me, "Status murid PMB", `${m.nama} ${labelTahun(m.tahun)}`, m.status, status);
    return { ok: `${m.nama}: ${status}.` };
  });
}

export async function hapusMurid(ids: string[]): Promise<Hasil> {
  return jalankan(async (me) => {
    const pilih = new Set(z.array(z.string()).max(200).parse(ids));
    const [semua, bayar] = await Promise.all([listMurid({}, { fresh: true }), listBayar({}, { fresh: true })]);
    const rows = semua.filter((m) => pilih.has(m.id));
    if (!rows.length) return { error: "Data tidak ditemukan. Muat ulang halaman." };
    const punya = rows.filter((m) => bayar.some((b) => b.murid_id === m.id && b.status === "Sah"));
    if (punya.length) return { error: `Sudah ada pembayaran: ${punya.map((m) => m.nama).join(", ")}. Batalkan pembayarannya dulu, atau tandai Mundur.` };
    await db.deleteRows("PmbMurid", rows.map((r) => r._row));
    await audit(me, "Hapus murid PMB", `${rows.length} murid`, rows.map((m) => `${m.nama} ${m.tahun} ${rupiah(m.total)}`).join("; "));
    return { ok: `${rows.length} murid dihapus.` };
  });
}

/* ---------------- Pembayaran ---------------- */

const zBayar = z.object({ murid_id: z.string(), tanggal: zTanggal, uang: z.number().int().positive("Nominal harus lebih dari 0").max(1_000_000_000), metode: z.enum(["Tunai", "Transfer"]), catatan: z.string().trim().max(200) });

export async function catatBayar(input: z.input<typeof zBayar>): Promise<Hasil & { id?: string }> {
  let id = "";
  const h = await jalankan(async (me) => {
    const v = zBayar.parse(input);
    const m = (await listMurid({}, { fresh: true })).find((x) => x.id === v.murid_id);
    if (!m) return { error: "Murid tidak ditemukan." };
    const sudah = sudahBayar(await listBayar({ tahun: m.tahun }, { fresh: true })).get(m.id) ?? NOL;
    const sisa = m.total - jumlah(sudah);
    if (v.uang > sisa) return { error: sisa > 0 ? `Melebihi sisa tagihan (${rupiah(sisa)}).` : "Tagihan sudah lunas." };
    const n = bagiPembayaran((await getTahun(m.tahun))?.aturan ?? null, m.tagihan, sudah, v.uang);
    if (jumlah(n) !== v.uang) return { error: "Pembagian pos tidak pas. Periksa tagihan murid ini." };
    const r = barisBayar(m, n, (await nomorKuitansi(m.tahun))(), v.tanggal, v.metode, v.catatan, me.nama);
    await db.append("PmbBayar", r);
    id = String(r.id);
    await audit(me, "Catat pembayaran PMB", `${m.nama} ${labelTahun(m.tahun)}`, null, `${r.no_kuitansi} ${rupiah(v.uang)}`);
    return { ok: v.uang === sisa ? `Lunas. Kuitansi ${r.no_kuitansi}.` : `Tercatat. Sisa ${rupiah(sisa - v.uang)}.` };
  });
  return { ...h, id: h.ok ? id : undefined };
}

export async function batalkanBayar(id: string, alasan: string): Promise<Hasil> {
  return jalankan(async (me) => {
    const a = z.string().trim().min(3, "Isi alasan pembatalan").max(200).parse(alasan);
    const b = (await listBayar({}, { fresh: true })).find((x) => x.id === id);
    if (!b) return { error: "Pembayaran tidak ditemukan." };
    if (b.status === "Batal") return { error: "Sudah dibatalkan." };
    await db.update("PmbBayar", b._row, { status: "Batal", alasan_batal: a });
    await audit(me, "Batalkan pembayaran PMB", `${b.nama} ${b.no_kuitansi}`, rupiah(b.total), a);
    return { ok: `Kuitansi ${b.no_kuitansi} dibatalkan.` };
  });
}

/* ---------------- Kas ---------------- */

const zPosKas = z.enum([...POS, "lain"]);
const zKas = z.object({
  id: z.string().max(30),
  tahun: zTahun,
  tanggal: zTanggal,
  pos: zPosKas,
  jenis: z.enum(["Masuk", "Keluar"]),
  kategori: z.string().refine((k) => KATEGORI_KAS.includes(k), "Jenis transaksi tidak dikenal"),
  keterangan: z.string().trim().min(2, "Isi keterangan").max(300),
  nominal: z.coerce.number().int().positive("Nominal harus lebih dari 0").max(10_000_000_000),
});

export async function simpanKas(form: FormData): Promise<Hasil> {
  return jalankan(async (me) => {
    const v = zKas.parse(Object.fromEntries([...form].filter(([k]) => k !== "nota")));
    const lama = v.id ? (await listKas({}, { fresh: true })).find((k) => k.id === v.id) : null;
    if (v.id && !lama) return { error: "Transaksi tidak ditemukan. Muat ulang halaman." };
    if (lama?.pasangan_id) return { error: "Pindah saldo tidak bisa diubah. Hapus lalu buat lagi." };
    const f = await fileFromForm(form, "nota", 1500);
    const nota = f ? driveLink(await saveFile({ ...f, name: `${v.tanggal}_${v.pos}_${v.nominal}.${f.mime.split("/")[1].replace("jpeg", "jpg")}`, folder: ["Nota Keuangan", v.tahun] })) : undefined;
    const { id, ...isi } = v;
    if (lama) {
      await db.update("KasPmb", lama._row, { ...isi, ...(nota ? { nota } : {}) });
      await audit(me, "Ubah kas", `${NAMA_POS[v.pos]} ${labelTahun(v.tahun)}`, `${lama.tanggal} ${lama.jenis} ${lama.keterangan} ${rupiah(lama.nominal)}`, `${v.tanggal} ${v.jenis} ${v.keterangan} ${rupiah(v.nominal)}`);
      return { ok: "Perubahan tersimpan." };
    }
    await db.append("KasPmb", { ...isi, id: id || newId("K"), nota: nota ?? "", pasangan_id: "", sumber: "Web", dicatat_oleh: me.nama, dibuat: stempel() });
    await audit(me, "Catat kas", `${NAMA_POS[v.pos]} ${labelTahun(v.tahun)}`, null, `${v.jenis} ${v.keterangan} ${rupiah(v.nominal)}`);
    return { ok: "Transaksi tersimpan." };
  });
}

const zUbahKas = z
  .array(zKas.pick({ id: true, jenis: true, keterangan: true, nominal: true }).extend({ tanggal: zTanggal.optional() }))
  .min(1)
  .max(500);

/** Simpan hasil edit tabel kas (mirip Excel). Semua baris diperiksa dulu sebelum ada yang ditulis. */
export async function ubahKas(input: z.input<typeof zUbahKas>): Promise<Hasil> {
  return jalankan(async (me) => {
    const v = zUbahKas.parse(input);
    const semua = new Map((await listKas({}, { fresh: true })).map((k) => [k.id, k]));
    const siap = v.map((p) => {
      const lama = semua.get(p.id);
      if (!lama) throw new Error("Transaksi berubah. Muat ulang halaman.");
      if (lama.pasangan_id) throw new Error("Pindah saldo tidak bisa diubah. Hapus lalu buat lagi.");
      return { lama, baru: { tanggal: p.tanggal ?? lama.tanggal, jenis: p.jenis, keterangan: p.keterangan, nominal: p.nominal } };
    });
    for (const { lama, baru } of siap) {
      await db.update("KasPmb", lama._row, baru);
      await audit(me, "Ubah kas", `${NAMA_POS[lama.pos]} ${labelTahun(lama.tahun)}`, `${lama.tanggal} ${lama.jenis} ${lama.keterangan} ${rupiah(lama.nominal)}`, `${baru.tanggal} ${baru.jenis} ${baru.keterangan} ${rupiah(baru.nominal)}`);
    }
    return { ok: `${siap.length} transaksi diperbarui.` };
  });
}

const zPindah = z.object({ tahun: zTahun, ke_tahun: zTahun, tanggal: zTanggal, dari: zPosKas, ke: zPosKas, nominal: z.number().int().positive("Nominal harus lebih dari 0").max(10_000_000_000), keterangan: z.string().trim().max(200) });

export async function pindahSaldo(input: z.input<typeof zPindah>): Promise<Hasil> {
  return jalankan(async (me) => {
    const v = zPindah.parse(input);
    if (v.dari === v.ke && v.tahun === v.ke_tahun) return { error: "Pos asal dan tujuan sama." };
    const pasangan_id = newId("P");
    const umum = { tanggal: v.tanggal, kategori: PINDAH, nominal: v.nominal, nota: "", pasangan_id, sumber: "Web", dicatat_oleh: me.nama, dibuat: stempel() };
    const nama = (p: string, t: string) => `${NAMA_POS[p as keyof typeof NAMA_POS]}${v.tahun === v.ke_tahun ? "" : ` ${labelTahun(t)}`}`;
    const tambah = v.keterangan ? ` (${v.keterangan})` : "";
    await db.append(
      "KasPmb",
      { id: newId("K"), tahun: v.tahun, pos: v.dari, jenis: "Keluar", keterangan: `Pindah ke ${nama(v.ke, v.ke_tahun)}${tambah}`, ...umum },
      { id: newId("K"), tahun: v.ke_tahun, pos: v.ke, jenis: "Masuk", keterangan: `Pindahan dari ${nama(v.dari, v.tahun)}${tambah}`, ...umum },
    );
    await audit(me, "Pindah saldo", `${nama(v.dari, v.tahun)} ke ${nama(v.ke, v.ke_tahun)}`, null, rupiah(v.nominal));
    return { ok: "Saldo dipindahkan." };
  });
}

export async function hapusKas(ids: string[]): Promise<Hasil> {
  return jalankan(async (me) => {
    const pilih = new Set(z.array(z.string()).max(500).parse(ids));
    const semua = await listKas({}, { fresh: true });
    // Pindah saldo selalu berpasangan: hapus satu berarti hapus keduanya.
    const pasangan = new Set(semua.filter((k) => pilih.has(k.id) && k.pasangan_id).map((k) => k.pasangan_id));
    const rows = semua.filter((k) => pilih.has(k.id) || (k.pasangan_id && pasangan.has(k.pasangan_id)));
    if (!rows.length) return { error: "Data tidak ditemukan. Muat ulang halaman." };
    await db.deleteRows("KasPmb", rows.map((r) => r._row));
    await audit(me, "Hapus kas", `${rows.length} transaksi`, rows.map((r) => `${r.tanggal} ${NAMA_POS[r.pos]} ${r.jenis} ${r.keterangan} ${rupiah(r.nominal)}`).join("; "));
    return { ok: `${rows.length} transaksi dihapus.` };
  });
}

/* ---------------- Notulen ---------------- */

const zNotulen = z.object({
  id: z.string().max(30),
  tahun: zTahun,
  tanggal: zTanggal,
  judul: z.string().trim().min(3, "Isi judul rapat").max(150),
  tempat: z.string().trim().max(150),
  peserta: z.string().trim().max(1000),
  isi: z.string().max(40_000, "Isi terlalu panjang (maks 40.000 huruf). Lampirkan sebagai file.").transform(bersih),
  keputusan: z.string().max(8000).transform(bersih),
});
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export async function simpanNotulen(form: FormData): Promise<Hasil> {
  return jalankan(async (me) => {
    const v = zNotulen.parse(Object.fromEntries([...form].filter(([k]) => k !== "lampiran")));
    const lama = v.id ? (await db.all("Notulen", { fresh: true })).find((r) => r.id === v.id) : null;
    if (v.id && !lama) return { error: "Notulen tidak ditemukan. Muat ulang halaman." };
    const f = form.get("lampiran");
    let lampiran: string | undefined;
    if (f instanceof File && f.size) {
      if (![DOCX, "application/pdf", "image/jpeg", "image/png"].includes(f.type)) return { error: "Lampiran harus Word (.docx), PDF, atau foto." };
      if (f.size > 3.5 * 1024 * 1024) return { error: "Ukuran lampiran maksimal 3,5 MB." };
      lampiran = driveLink(await saveFile({ data: Buffer.from(await f.arrayBuffer()), mime: f.type, name: `${v.tanggal}_${f.name.replace(/[^\w. -]+/g, "_").slice(-80)}`, folder: ["Notulen", v.tahun] }));
    }
    const { id: _id, ...isi } = v;
    if (lama) await db.update("Notulen", lama._row, { ...isi, ...(lampiran ? { lampiran } : {}) });
    else await db.append("Notulen", { ...isi, id: newId("N"), lampiran: lampiran ?? "", dibuat_oleh: me.nama, dibuat: stempel() });
    await audit(me, lama ? "Ubah notulen" : "Tambah notulen", `${v.tanggal} ${v.judul}`);
    return { ok: "Notulen tersimpan." };
  });
}

export async function hapusNotulen(id: string): Promise<Hasil> {
  return jalankan(async (me) => {
    const r = (await db.all("Notulen", { fresh: true })).find((x) => x.id === id);
    if (!r) return { error: "Notulen tidak ditemukan." };
    await db.deleteRows("Notulen", [r._row]);
    await audit(me, "Hapus notulen", `${r.tanggal} ${r.judul}`, r.keputusan);
    return { ok: "Notulen dihapus." };
  });
}

/* ---------------- Unggah Excel (cadangan) ---------------- */

export type BarisMurid = { nama: string; kategori: Kategori; tanggal: string; cara: "" | "tunai" | "cicil"; keringanan: string; lunas: boolean; nominal: Nominal };
export type BarisKas = { tanggal: string; pos: (typeof POS)[number]; jenis: "Masuk" | "Keluar"; keterangan: string; nominal: number };
/** `ada` = sudah tercatat di web, jadi dilewati saat disimpan. */
export type Pratinjau = { error?: string; murid: (BarisMurid & { status: string; beda: string; ada: boolean })[]; kas: (BarisKas & { ada: boolean })[]; masalah: string[] };

const kunciMurid = (m: { nama: string; kategori: string }) => `${kunciNama(m.nama)}|${m.kategori}`;
function tandaiMurid<T extends { nama: string; kategori: string }>(baru: T[], tercatat: { nama: string; kategori: string }[]) {
  const ada = new Set(tercatat.map(kunciMurid));
  return baru.map((m) => {
    const k = kunciMurid(m);
    const sudah = ada.has(k);
    ada.add(k); // nama yang sama dua kali di satu file hanya disimpan sekali
    return { ...m, ada: sudah };
  });
}
type KunciKas = { tanggal: string; pos: string; jenis: string; keterangan: string; nominal: number };
function tandaiKas<T extends KunciKas>(baru: T[], tercatat: KunciKas[]) {
  const kunci = (k: KunciKas) => [k.tanggal, k.pos, k.jenis, k.keterangan.toLowerCase(), k.nominal].join("|");
  // Dihitung per jumlah: dua transaksi kembar di file, satu sudah tercatat, berarti satu lagi baru.
  const sisa = new Map<string, number>();
  for (const k of tercatat) sisa.set(kunci(k), (sisa.get(kunci(k)) ?? 0) + 1);
  return baru.map((k) => {
    const n = sisa.get(kunci(k)) ?? 0;
    if (n) sisa.set(kunci(k), n - 1);
    return { ...k, ada: n > 0 };
  });
}

/** Baca template Excel dan tampilkan dulu isinya. Belum menyimpan apa pun. */
export async function bacaExcel(tahun: string, form: FormData): Promise<Pratinjau> {
  const kosong: Pratinjau = { murid: [], kas: [], masalah: [] };
  try {
    await actionYayasan();
    zTahun.parse(tahun);
    const f = form.get("file");
    if (!(f instanceof File) || !f.size) return { ...kosong, error: "Pilih file Excel dulu." };
    if (f.size > 2 * 1024 * 1024) return { ...kosong, error: "File terlalu besar (maks 2 MB)." };
    const { bacaTemplate } = await import("@/lib/pmb/excel");
    const p = await bacaTemplate(Buffer.from(await f.arrayBuffer()), (await getTahun(tahun))?.aturan ?? null);
    const [murid, kas] = await Promise.all([listMurid({ tahun }, { fresh: true }), listKas({ tahun }, { fresh: true })]);
    return { ...p, murid: tandaiMurid(p.murid, murid), kas: tandaiKas(p.kas, kas) };
  } catch (e) {
    return { ...kosong, error: e instanceof Error && /Khusus/.test(e.message) ? e.message : "File tidak bisa dibaca. Pakai template .xlsx dari sistem." };
  }
}

const zImpor = z.object({
  murid: z
    .array(z.object({ nama: z.string().trim().min(2).max(80), kategori: z.enum(KATEGORI), tanggal: z.union([z.literal(""), zTanggal]), cara: z.enum(["", "tunai", "cicil"]), keringanan: z.string().max(20), lunas: z.boolean(), nominal: zNominal }))
    .max(300, "Maksimal 300 murid sekali unggah"),
  kas: z.array(z.object({ tanggal: zTanggal, pos: z.enum(POS), jenis: z.enum(["Masuk", "Keluar"]), keterangan: z.string().trim().min(2).max(300), nominal: z.number().int().positive().max(10_000_000_000) })).max(1000),
});

export async function simpanExcel(tahun: string, input: z.input<typeof zImpor>): Promise<Hasil> {
  return jalankan(async (me) => {
    zTahun.parse(tahun);
    const v = zImpor.parse(input);
    const pesan: string[] = [];
    if (v.murid.length) {
      const t = await getTahun(tahun, { fresh: true });
      if (!t) return { error: `Aturan PMB ${labelTahun(tahun)} belum dibuat.` };
      if (v.murid.some((m) => m.keringanan && !t.aturan.keringanan.some((k) => k.kode === m.keringanan))) return { error: "Keringanan tidak dikenal. Unggah ulang filenya." };
      const baru = tandaiMurid(v.murid, await listMurid({ tahun }, { fresh: true })).filter((m) => !m.ada);
      // Angka per pos dipakai apa adanya dari file, bukan dihitung ulang.
      const baris = baru.map((m) => ({
        id: newId("M"),
        tahun,
        nama: m.nama,
        kategori: m.kategori,
        tgl_daftar: m.tanggal,
        gelombang: m.tanggal && !DAFTAR_ULANG.includes(m.kategori) ? (cariGelombang(t.aturan, m.tanggal)?.nama ?? "") : "",
        cara_bayar: m.cara,
        keringanan: m.keringanan,
        ...m.nominal,
        total: jumlah(m.nominal),
        alasan: "",
        catatan: "",
        status: "Aktif",
        asal_id: "",
        dibuat_oleh: me.nama,
        dibuat: stempel(),
      }));
      if (baris.length) await db.append("PmbMurid", ...baris);
      const lunas = baru.map((m, i) => ({ m, id: baris[i].id })).filter(({ m }) => m.lunas && jumlah(m.nominal) > 0);
      if (lunas.length) {
        const no = await nomorKuitansi(tahun);
        await db.append("PmbBayar", ...lunas.map(({ m, id }) => barisBayar({ id, nama: m.nama, tahun }, m.nominal, no(), m.tanggal, "Tunai", "", me.nama)));
      }
      const lewat = v.murid.length - baru.length;
      pesan.push(`${baris.length} murid ditambahkan${lunas.length ? `, ${lunas.length} langsung lunas` : ""}${lewat ? `, ${lewat} dilewati karena sudah ada` : ""}.`);
    }
    if (v.kas.length) {
      const baru = tandaiKas(v.kas, await listKas({ tahun }, { fresh: true })).filter((k) => !k.ada);
      if (baru.length) await db.append("KasPmb", ...baru.map(({ tanggal, pos, jenis, keterangan, nominal }) => ({ tanggal, pos, jenis, keterangan, nominal, id: newId("K"), tahun, kategori: "Umum", nota: "", pasangan_id: "", sumber: "Excel", dicatat_oleh: me.nama, dibuat: stempel() })));
      pesan.push(`${baru.length} transaksi kas ditambahkan${baru.length < v.kas.length ? `, ${v.kas.length - baru.length} dilewati karena sudah ada` : ""}.`);
    }
    await audit(me, "Unggah Excel keuangan", labelTahun(tahun), null, pesan.join(" "));
    return { ok: pesan.join(" ") || "Tidak ada data." };
  });
}
