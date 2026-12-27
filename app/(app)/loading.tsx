export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-8">
      <span className="sr-only">Loading</span>
      <div className="h-10 w-56 rounded-lg bg-street" />
      <div className="h-80 rounded-2xl bg-street" />
      <div className="flex flex-col gap-3">
        <div className="h-5 w-full rounded bg-street" />
        <div className="h-5 w-4/5 rounded bg-street" />
        <div className="h-5 w-3/5 rounded bg-street" />
      </div>
    </div>
  );
}
