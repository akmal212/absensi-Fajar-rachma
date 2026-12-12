/* eslint-disable @next/next/no-img-element */
export function Avatar({ name, src, size = 48 }: { name: string; src?: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return src ? (
    <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }} className="rounded-full object-cover ring-2 ring-brand-100" loading="lazy" />
  ) : (
    <span
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      className="rounded-full bg-brand-100 text-brand-700 font-bold grid place-items-center ring-2 ring-white shrink-0"
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}
