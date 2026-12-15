"use client";
import { useActionState, useState } from "react";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { compressImage } from "@/lib/image";
import { ajukanIzin } from "../actions";

export function IzinForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(ajukanIzin, null);
  const [jenis, setJenis] = useState("Sakit");
  const [mulai, setMulai] = useState(today);
  const [file, setFile] = useState<File | Blob | null>(null);
  const [fileInfo, setFileInfo] = useState("");

  return (
    <form
      action={(fd) => {
        fd.delete("lampiran_raw");
        if (file) fd.set("lampiran", file, file instanceof File ? file.name : "lampiran.jpg");
        return action(fd);
      }}
      className="space-y-4"
    >
      <fieldset>
        <legend className="text-sm font-medium">Jenis</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          {["Sakit", "Acara"].map((j) => (
            <label key={j} className={`flex h-12 cursor-pointer items-center justify-center rounded-xl border font-medium ${jenis === j ? "border-brand bg-brand-50 text-brand-700" : "border-line bg-surface"}`}>
              <input type="radio" name="jenis" value={j} checked={jenis === j} onChange={() => setJenis(j)} className="sr-only" />
              {j === "Acara" ? "Izin Acara" : "Izin Sakit"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Dari tanggal">
          <input type="date" name="tgl_mulai" value={mulai} onChange={(e) => setMulai(e.target.value)} required className={inputCls} />
        </Field>
        <Field label="Sampai tanggal">
          <input type="date" name="tgl_selesai" defaultValue={today} min={mulai} required className={inputCls} />
        </Field>
      </div>
      <Field label="Alasan">
        <textarea name="alasan" required rows={3} maxLength={500} className={`${inputCls} h-auto py-3`} placeholder={jenis === "Sakit" ? "Contoh: Demam, istirahat sesuai saran dokter" : "Contoh: Acara keluarga (pernikahan, dll.)"} />
      </Field>
      <Field label={`Lampiran ${jenis === "Sakit" ? "(surat dokter, disarankan)" : "(opsional)"}`} hint="Foto otomatis dikompres. PDF maksimal 800 KB.">
        <input
          name="lampiran_raw"
          type="file"
          accept="image/*,application/pdf"
          className="block w-full text-sm file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:font-medium file:text-brand-700"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return setFile(null);
            if (f.type.startsWith("image/")) {
              const small = await compressImage(f, 1280, 0.65);
              setFile(small);
              setFileInfo(`${Math.round(small.size / 1024)} KB setelah dikompres`);
            } else {
              setFile(f);
              setFileInfo(`${Math.round(f.size / 1024)} KB`);
            }
          }}
        />
      </Field>
      {fileInfo && <p className="-mt-2 text-xs text-muted">{fileInfo}</p>}
      <FormMsg state={state} />
      <SubmitBtn pending={pending}>Kirim pengajuan</SubmitBtn>
    </form>
  );
}
