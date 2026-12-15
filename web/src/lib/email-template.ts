// Template email notifikasi: HTML inline sederhana plus teks setara. Tanpa gambar eksternal, pelacak, atau penyingkat tautan.

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const safeColor = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#01AF67");

export function renderNotifEmail(o: { sekolah: string; warna: string; nama: string; judul: string; isi: string; url: string }) {
  const warna = safeColor(o.warna);
  const subject = `${o.sekolah}: ${o.judul}`;
  const text = [
    o.sekolah,
    "",
    `Halo ${o.nama},`,
    "",
    o.judul,
    o.isi,
    "",
    `Buka aplikasi: ${o.url}`,
    "",
    `Email otomatis dari Sistem Absensi ${o.sekolah}. Jangan dibalas.`,
  ].join("\n");
  const html = `<!doctype html>
<html lang="id"><body style="margin:0;padding:24px 12px;background:#f4f6f5;font-family:Arial,Helvetica,sans-serif;color:#1b2b24">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;border:1px solid #e3e8e5">
<tr><td style="padding:20px 24px;border-bottom:3px solid ${warna};font-size:16px;font-weight:bold;color:${warna}">${esc(o.sekolah)}</td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.6">
<p style="margin:0 0 12px">Halo ${esc(o.nama)},</p>
<p style="margin:0 0 6px;font-size:17px;font-weight:bold">${esc(o.judul)}</p>
<p style="margin:0 0 20px">${esc(o.isi).replace(/\n/g, "<br>")}</p>
<p style="margin:0 0 20px"><a href="${esc(o.url)}" style="display:inline-block;background:${warna};color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold">Buka aplikasi</a></p>
<p style="margin:0;font-size:12px;color:#6b7a73">Atau salin tautan ini: ${esc(o.url)}</p>
</td></tr>
<tr><td style="padding:14px 24px;border-top:1px solid #e3e8e5;font-size:12px;color:#6b7a73">Email otomatis dari Sistem Absensi ${esc(o.sekolah)}. Jangan dibalas.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
