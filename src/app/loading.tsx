export default function Loading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading page">
      <div className="skeleton mb-3 h-3 w-24" />
      <div className="skeleton mb-8 h-9 w-72" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="space-y-3">
            <div className="skeleton aspect-[4/5] w-full rounded-2xl" />
            <div className="skeleton h-3 w-1/3" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-9 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
