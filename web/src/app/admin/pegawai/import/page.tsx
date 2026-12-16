import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/ui";
import { MAX_ROWS } from "@/lib/import-pegawai";
import { requireStaff } from "@/lib/session";
import { nowParts } from "@/lib/time";
import { ImportForm, TemplateLink } from "./import-form";

export const metadata: Metadata = { title: "Import Pegawai" };

export default async function ImportPage() {
  await requireStaff();
  return (
    <>
      <PageHead title="Import pegawai dari CSV" desc="Tambah banyak pegawai sekaligus. Hanya admin yang bisa mengunggah.">
        <Link href="/admin/pegawai" className="text-sm font-medium text-brand-700">
          ← Kembali ke daftar
        </Link>
        <TemplateLink />
      </PageHead>

      <section className="card mb-6 space-y-3 p-5 text-sm">
        <h2 className="font-semibold">Cara pakai</h2>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Unduh <b>contoh CSV</b>, buka di Excel / Google Sheets, lalu ganti isinya dengan data pegawai.</li>
          <li>Simpan sebagai <b>CSV</b> (Excel: Simpan Sebagai → CSV).</li>
          <li>Unggah di bawah, klik <b>Periksa file</b>, lihat hasilnya, lalu klik <b>Simpan</b>.</li>
        </ol>
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[560px] text-xs">
            <thead className="bg-surface-2 text-left">
              <tr>
                <th className="px-3 py-2">Kolom</th>
                <th className="px-3 py-2">Wajib?</th>
                <th className="px-3 py-2">Keterangan</th>
              </tr>
            </thead>
            <tbody className="[&_tr]:border-t [&_tr]:border-line">
              <tr><td className="px-3 py-1.5 font-mono">id</td><td className="px-3 py-1.5">Ya</td><td className="px-3 py-1.5">Dipakai untuk login. Password awal = ID.</td></tr>
              <tr><td className="px-3 py-1.5 font-mono">nama</td><td className="px-3 py-1.5">Ya</td><td className="px-3 py-1.5">Nama lengkap</td></tr>
              <tr><td className="px-3 py-1.5 font-mono">jabatan</td><td className="px-3 py-1.5">Tidak</td><td className="px-3 py-1.5">Contoh: Guru Matematika</td></tr>
              <tr><td className="px-3 py-1.5 font-mono">email_notifikasi</td><td className="px-3 py-1.5">Tidak</td><td className="px-3 py-1.5">Untuk email notifikasi gaji/izin. Kosong = notifikasi hanya di aplikasi.</td></tr>
              <tr><td className="px-3 py-1.5 font-mono">bank, no_rekening, nama_pemilik_rekening</td><td className="px-3 py-1.5">Tidak</td><td className="px-3 py-1.5">Rekening gaji (guru juga bisa mengisi sendiri di Profil)</td></tr>
              <tr><td className="px-3 py-1.5 font-mono">role</td><td className="px-3 py-1.5">Tidak</td><td className="px-3 py-1.5"><code>guru</code> (bawaan) atau <code>admin</code></td></tr>
              <tr><td className="px-3 py-1.5 font-mono">unit</td><td className="px-3 py-1.5">Tidak</td><td className="px-3 py-1.5"><code>TK</code>, <code>KB</code>, atau <code>TPQ</code>. Menentukan jam kerja dan warna pegawai.</td></tr>
              <tr><td className="px-3 py-1.5 font-mono">gaji_pokok, tunjangan</td><td className="px-3 py-1.5">Tidak</td><td className="px-3 py-1.5">Nominal gaji bulanan (angka, tanpa Rp). Dicatat untuk <b>bulan gaji</b> yang dipilih; bulan berikutnya menyalin otomatis. Perlu akses gaji (yayasan).</td></tr>
              <tr><td className="px-3 py-1.5 font-mono">finger_id</td><td className="px-3 py-1.5">Tidak</td><td className="px-3 py-1.5">Nomor slot sidik jari (0–161), jika sudah di-enroll</td></tr>
            </tbody>
          </table>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Maksimal {MAX_ROWS} baris per file. ID yang sudah terdaftar dilewati (data lama dan gajinya tidak diubah), kecuali kotak <b>Perbarui pegawai yang ID-nya sudah ada</b> dicentang: nama, jabatan, unit, email, dan rekening yang terisi di CSV akan diperbarui (role, finger ID, password, dan gaji tidak berubah). Nama yang sama dengan pegawai aktif ditolak agar tidak dobel; hapus data lama dulu bila ingin mengganti ID.</li>
          <li><b>Hati-hati Excel:</b> ID panjang bisa berubah jadi <code>1,98701E+17</code>. Ubah format kolom ID dan no. rekening menjadi <b>Teks</b> sebelum mengetik. Sistem menolak baris yang rusak seperti ini.</li>
        </ul>
      </section>

      <ImportForm periode={nowParts().period} />
    </>
  );
}
