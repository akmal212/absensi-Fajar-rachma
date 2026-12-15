export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="skeleton h-7 w-44 rounded-lg" />
        <div className="skeleton h-4 w-64 rounded-lg" />
      </div>
      <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card p-4 space-y-2">
            <div className="skeleton h-3.5 w-20 rounded-full" />
            <div className="skeleton h-8 w-14 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="card p-4 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-10 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
