export default function Loading() {
  return (
    <div className="w-full px-5 pt-10 sm:px-8 lg:px-10" aria-busy="true" aria-label="Loading">
      <div className="h-3 w-32 animate-pulse rounded-xs bg-white/[0.06]" />
      <div className="mt-4 h-9 w-72 animate-pulse rounded-sm bg-white/[0.05]" />
      <div className="mt-8 grid gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-md bg-white/[0.035]" />
        ))}
      </div>
    </div>
  );
}
