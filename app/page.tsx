import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <h1 className="font-serif text-5xl leading-tight">One scan. An ongoing relationship.</h1>
      <p className="mt-6 text-lg text-muted">Explore the menu, place an order, and keep in touch with the restaurant.</p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link href="/m/lakeside-kitchen" className="rounded-full bg-forest px-6 py-3 text-paper">
          Guest menu
        </Link>
      </div>
    </main>
  );
}