/** Cek fungsi kalender: npx tsx scripts/cek-kalender.ts */
import { bentuk, geser, gridBulan, potongMinggu, rentang, susunAcara, tambahHari, tanggalSah, tarikUjung, type Acara, type Hari } from "../src/lib/kalender";

let gagal = 0;
const cek = (nama: string, dapat: unknown, harus: unknown) => {
  const ok = JSON.stringify(dapat) === JSON.stringify(harus);
  if (!ok) gagal++;
  console.log(`${ok ? "ok   " : "GAGAL"} ${nama}${ok ? "" : `: dapat ${JSON.stringify(dapat)}, harus ${JSON.stringify(harus)}`}`);
};

cek("Lintas tahun", [tambahHari("2026-12-31", 1), tambahHari("2027-03-01", -1)], ["2027-01-01", "2027-02-28"]);
cek("Tanggal sah", ["2027-02-28", "2027-02-29", "2027-13-01", "1/1/2027"].map(tanggalSah), [true, false, false, false]);
cek("Rentang terbalik", rentang("2027-01-03", "2027-01-01"), ["2027-01-01", "2027-01-02", "2027-01-03"]);
const g = gridBulan("2027-01");
cek("Grid Januari 2027", [g.length, g[0][0], g[4][6]], [5, "2026-12-28", "2027-01-31"]);
cek("Grid Februari 2027 pas 4 minggu", gridBulan("2027-02").length, 4);

const h = (tanggal: string, judul = "Rapat", jenis: Hari["jenis"] = "agenda", api?: boolean): Hari => ({ jenis, judul, tanggal, api });
const a = susunAcara([h("2027-01-05"), h("2027-01-04"), h("2027-01-04"), h("2027-01-07"), h("2027-01-06", "Libur semester", "libur", true)]);
cek("Gabung hari berurutan, buang ganda", a.map((x) => `${x.jenis} ${x.tanggal.join(",")} ${x.api.length}`), ["agenda 2027-01-04,2027-01-05 0", "agenda 2027-01-07 0", "libur 2027-01-06 1"]);

const e: Acara = { jenis: "libur", judul: "Cuti", tanggal: ["2027-01-09", "2027-01-10", "2027-01-11"], api: ["2027-01-10"] };
cek("Geser menghapus tanda internet", geser(e, 2), { ...e, tanggal: ["2027-01-11", "2027-01-12", "2027-01-13"], api: [] });
cek("Geser nol tidak mengubah", geser(e, 0), e);
cek("Tarik akhir", tarikUjung(e, "akhir", "2027-01-12").tanggal.length, 4);
cek("Tarik akhir melewati awal", tarikUjung(e, "akhir", "2027-01-01").tanggal, ["2027-01-09"]);
cek("Tarik awal melewati akhir", tarikUjung(e, "awal", "2027-01-20").tanggal, ["2027-01-11"]);
cek("Ganti jenis membuang tanda internet", bentuk(e, "agenda", "Cuti", e.tanggal).api, []);

const p = potongMinggu([e, { jenis: "agenda", judul: "Rapat", tanggal: ["2027-01-04"], api: [] }, { jenis: "agenda", judul: "Lomba", tanggal: ["2027-01-10"], api: [] }], g[1]);
cek("Potongan minggu dan baris", p.map((x) => [x.acara.judul, x.kolom, x.lebar, x.baris, x.awal, x.akhir]), [["Cuti", 5, 2, 0, true, false], ["Rapat", 0, 1, 0, true, true], ["Lomba", 6, 1, 1, true, true]]);

if (gagal) process.exit(1);
