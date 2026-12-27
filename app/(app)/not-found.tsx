import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex max-w-prose flex-col items-start gap-4">
      <h1>We could not find that</h1>
      <p className="text-lg text-muted">The file or house is not in your list. It may have been cancelled or undone.</p>
      <Link href="/imports" className="button">Go to imports</Link>
    </div>
  );
}
