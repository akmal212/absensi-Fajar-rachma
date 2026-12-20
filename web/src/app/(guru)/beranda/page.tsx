import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CalendarCheck2, CalendarClock, FileText, History, LayoutDashboard, ReceiptText, Send, TrendingDown, TrendingUp, UserRoundCog, Wallet } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { DisplayIcons } from "@/components/ui/display-toggles";
import { ActivityCard, QuickAction } from "@/components/guru/cards";
import { LiveClock } from "@/components/guru/live-clock";
import { getAbsensiHari } from "@/lib/repo/absensi";
import { gajiTerkirim, listGaji, money } from "@/lib/repo/gaji";
import { listIzin } from "@/lib/repo/izin";
import { unreadCount } from "@/lib/repo/notifikasi";
import { getBranding, getSettings, isHariKerja, listUnit, settingsFor } from "@/lib/repo/settings";
import { requireUser } from "@/lib/session";
import { formatTanggal, nowParts, rupiah } from "@/lib/time";
import { fileUrl } from "@/lib/ui";

export const metadata: Metadata = { title: "Beranda" };

export default async function Beranda() {
  const me = await requireUser();
  const n = nowParts();
  const [sg, b, today, unread, izin, gaji] = await Promise.all([
    getSettings(),
    getBranding(),
    getAbsensiHari(me.id, n.date),
    unreadCount(me.id),
    listIzin({ pegawaiId: me.id }),
    listGaji({ pegawaiId: me.id }),
  ]);

  const s = settingsFor(sg, await listUnit(sg), me.unit);
  const menunggu = izin.filter((i) => i.status === "Menunggu").length;
  const gajiTerakhir = gaji.find(gajiTerkirim);
  const hariKerja = isHariKerja(s, n.date, n.isoDay);

  const state = !today ? "masuk" : !today.jam_pulang ? "pulang" : "selesai";
  const telat = today?.status_masuk === "Telat";

  return (
    <main>
      <div className="hero-bg h-36 rounded-b-[2rem] px-5 pt-[max(env(safe-area-inset-top),1rem)] text-white flex items-start justify-between">
        <div className="flex items-center gap-2 pt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.logo} alt="" width={28} height={28} className="size-7 rounded-lg bg-white p-0.5 object-contain" />
          <span className="text-sm font-semibold tracking-tight">{b.name}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {me.role !== "guru" && (
            <Link href="/admin" prefetch={false} className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-white/20 px-3 text-xs font-semibold">
              <LayoutDashboard className="size-4" /> Panel Admin
            </Link>
          )}
          <DisplayIcons />
        </div>
      </div>

      {/* Kartu sapaan + shift hari ini */}
      <section className="card rise -mt-20 mx-4 p-4 relative">
        <div className="flex items-center gap-3">
          <Avatar name={me.nama} src={fileUrl(me.foto_profil)} size={52} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">Halo,</p>
            <p className="font-bold text-lg/6 truncate">
              {me.nama} <span className="text-xs font-normal text-muted">({me.jabatan || (me.role === "yayasan" ? "Yayasan" : me.role === "admin" ? "Admin" : "Guru")})</span>
            </p>
          </div>
          <Link href="/notifikasi" prefetch={false} aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ""}`} className="pressable relative grid place-items-center size-11 rounded-full text-brand-700 bg-brand-50 hover:bg-brand-100">
            <Bell className="size-6" />
            {unread > 0 && (
              <>
                <span aria-hidden className="lite-hide pulse-ring absolute -top-0.5 -right-0.5 size-5 rounded-full bg-red-400" />
                <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-bold grid place-items-center shadow-sm">{unread > 9 ? "9+" : unread}</span>
              </>
            )}
          </Link>
        </div>

        <div className="mt-4 rounded-2xl bg-brand-50 border border-brand-100 p-4">
          <div className="flex items-start justify-between gap-2 text-[13px]">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-brand-700">
                <span className="relative flex size-2" aria-hidden>
                  <span className="lite-hide pulse-ring absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand" />
                </span>
                SHIFT HARI INI
              </p>
              <p className="font-medium mt-0.5">
                {hariKerja ? "Reguler" : s.libur[n.date] ? `Libur: ${s.libur[n.date]}` : "Hari libur"} ({s.jam_masuk} – {s.jam_pulang})
              </p>
            </div>
            <p className="text-right font-medium text-ink/80">{formatTanggal(n.date, true)}</p>
          </div>

          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <LiveClock className="block text-[28px]/8 font-bold tabular-nums text-brand-700" />
              <p className="mt-1 text-[13px] text-muted flex items-center gap-1">
                {today ? (
                  <>
                    Masuk {today.jam_masuk.slice(0, 5)}
                    {today.jam_pulang && <> · Pulang {today.jam_pulang.slice(0, 5)}</>}
                    {telat ? <TrendingDown className="size-4 text-amber-600 dark:text-amber-300" aria-label="Telat" /> : <TrendingUp className="size-4 text-brand" aria-label="Tepat waktu" />}
                  </>
                ) : (
                  "Belum absen hari ini"
                )}
              </p>
            </div>
            {state === "selesai" ? (
              <span className="pop-in rounded-full bg-surface px-4 py-2.5 text-sm font-semibold text-brand-700 border border-brand-200 shadow-xs">Selesai ✓</span>
            ) : state === "masuk" ? (
              <Link href="/absen" prefetch={false} className="pressable rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600">
                Check in
              </Link>
            ) : (
              <Link href="/absen" prefetch={false} className="pressable rounded-full border-2 border-red-400 bg-surface px-5 py-2 text-sm font-semibold text-red-500 shadow-xs hover:bg-red-50 dark:hover:bg-red-500/15">
                Check out
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Aksi cepat */}
      <section className="stagger mt-6 px-4 grid grid-cols-4 gap-1" aria-label="Aksi cepat">
        <QuickAction href="/izin/ajukan" label="Ajukan Izin" icon={Send} tint="#E0891B" />
        <QuickAction href="/gaji" label="Slip Gaji" icon={ReceiptText} tint="#7B5CE6" />
        <QuickAction href="/izin" label="Status Izin" icon={CalendarClock} tint="#1595B8" badge={menunggu} />
        <QuickAction href="/riwayat" label="Riwayat Absen" icon={History} tint="#D9534F" />
      </section>

      {/* Aktivitas */}
      <section className="rise rise-2 mt-7 px-4">
        <h2 className="text-[17px] font-semibold text-brand-700 mb-3">Aktivitas Saya</h2>
        <div className="stagger grid grid-cols-2 gap-3">
          <ActivityCard href="/riwayat" kicker="Rekap" title="Kehadiranku" color="#F5A524" icon={CalendarCheck2} />
          <ActivityCard href="/izin" kicker="Pengajuan" title="Izin" color="#16A9C4" icon={FileText} meta={menunggu ? `${menunggu} menunggu` : undefined} />
          <ActivityCard
            href="/gaji"
            kicker="Gaji"
            title={gajiTerakhir ? rupiah(money(gajiTerakhir.total)) : "Belum ada"}
            color="#9A6BF2"
            icon={Wallet}
            meta={gajiTerakhir ? "Sudah ditransfer" : gaji.length ? "Menunggu yayasan" : undefined}
          />
          <ActivityCard href="/profil" kicker="Profil &" title="Rekening" color="#2DB36F" icon={UserRoundCog} meta={me.no_rekening ? undefined : "Belum diisi"} />
        </div>
      </section>
    </main>
  );
}
