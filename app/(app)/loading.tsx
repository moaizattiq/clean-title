export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-8">
      <span className="sr-only">Loading</span>
      <div className="h-10 w-56 rounded-md bg-ground" />
      <div className="h-72 rounded-lg bg-ground" />
      <div className="flex flex-col gap-3">
        <div className="h-5 w-full rounded bg-ground" />
        <div className="h-5 w-4/5 rounded bg-ground" />
        <div className="h-5 w-3/5 rounded bg-ground" />
      </div>
    </div>
  );
}
