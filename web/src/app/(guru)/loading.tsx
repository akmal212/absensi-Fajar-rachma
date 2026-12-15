export default function GuruLoading() {
  return (
    <main>
      <div className="hero-bg h-36 rounded-b-[2rem] px-5 pt-[max(env(safe-area-inset-top),1rem)]" />
      <div className="card -mt-20 mx-4 p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="skeleton size-[52px] rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-16 rounded-full" />
            <div className="skeleton h-5 w-44 rounded-full" />
          </div>
          <div className="skeleton size-11 rounded-full shrink-0" />
        </div>
        <div className="skeleton h-28 w-full rounded-2xl" />
      </div>

      <div className="stagger mt-6 px-4 grid grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col items-center gap-2">
            <div className="skeleton size-[60px] rounded-full" />
            <div className="skeleton h-3 w-12 rounded-full" />
          </div>
        ))}
      </div>

      <div className="mt-7 px-4 space-y-3">
        <div className="skeleton h-5 w-32 rounded-full" />
        <div className="stagger grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[118px] rounded-[1.25rem]" />
          ))}
        </div>
      </div>
    </main>
  );
}
