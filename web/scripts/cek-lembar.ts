/** Cek fungsi tabel mirip Excel: npx tsx scripts/cek-lembar.ts */
import { bacaAngka, bacaTanggal, bacaTempel, barisTarik, sebarTempel, tulisTanggal, tulisTempel } from "../src/app/admin/keuangan/lembar-util";

let gagal = 0;
const cek = (nama: string, dapat: unknown, harus: unknown) => {
  const ok = JSON.stringify(dapat) === JSON.stringify(harus);
  if (!ok) gagal++;
  console.log(`${ok ? "ok   " : "GAGAL"} ${nama}${ok ? "" : `: dapat ${JSON.stringify(dapat)}, harus ${JSON.stringify(harus)}`}`);
};
cek("Angka diterima", ["1.225.000", "1,225,000", " Rp 590.000 ", "Rp1.225.000,00", "1,225,000.00", "725000", "-", "", " Rp - "].map(bacaAngka), [1_225_000, 1_225_000, 590_000, 1_225_000, 1_225_000, 725_000, 0, 0, 0]);
cek("Bukan angka ditolak", ["abc", "-5000", "1.5", "12.34.5", "5/7/2026"].map(bacaAngka), [null, null, null, null, null]);
cek("Tanggal", ["5/7/2026", "05-07-26", "2026-07-05", "31/02/2026", "7/13/2026", ""].map(bacaTanggal), ["2026-07-05", "2026-07-05", "2026-07-05", "", "", ""]);
cek("Tulis tanggal", [tulisTanggal("2026-07-05"), tulisTanggal("")], ["05/07/2026", ""]);
cek("Tempel dari Excel", bacaTempel('1\t2\r\n3\t4\r\n'), [["1", "2"], ["3", "4"]]);
cek("Sel kosong tetap dihitung", bacaTempel("\t5\n\t"), [["", "5"], ["", ""]]);
cek("Sel berkutip", bacaTempel('"a ""b""\nc"\tx'), [['a "b" c', "x"]]);
cek("Salin lalu tempel kembali sama", bacaTempel(tulisTempel([['a "b"', "1"], ["", "2"]])), [['a "b"', "1"], ["", "2"]]);
cek("Satu nilai mengisi seluruh blok", sebarTempel([["9"]], { r1: 1, r2: 2, c1: 0, c2: 1 }, 9, 9).length, 4);
cek("Isi lebih besar dari blok, dipotong di tepi", sebarTempel([["1", "2"], ["3", "4"]], { r1: 8, r2: 8, c1: 8, c2: 8 }, 9, 9), [{ r: 8, c: 8, nilai: "1" }]);
cek("Tarik ke bawah berulang", barisTarik({ r1: 0, r2: 1, c1: 0, c2: 0 }, 4).map((x) => x.dari), [0, 1, 0]);
cek("Tarik ke atas", barisTarik({ r1: 3, r2: 4, c1: 0, c2: 0 }, 1), [{ r: 2, dari: 4 }, { r: 1, dari: 3 }]);
if (gagal) process.exit(1);
