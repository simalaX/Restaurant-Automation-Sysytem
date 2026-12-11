import Link from "next/link";

const errorMessages: Record<string, string> = {
  configuration: "Owner sign-in is not configured. Check the backend environment variables.",
  credentials: "Email or password is incorrect.",
  request: "The sign-in request was invalid. Please try again.",
  backend: "The backend could not complete sign-in. Please check that it is running and try again.",
};

export default function OwnerLoginPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const error = searchParams.error ? errorMessages[searchParams.error] : undefined;

  return (
    <main className="grid min-h-screen place-items-center px-5 py-20">
      <section className="w-full max-w-md rounded-3xl border border-line bg-paper p-7 shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Lakeside Kitchen</p>
        <h1 className="mt-3 font-serif text-3xl text-ink">Owner sign in</h1>
        <p className="mt-2 text-sm text-muted">Sign in to manage your restaurant dashboard.</p>

        <form action="/api/owner/login" method="post" className="mt-8 space-y-5">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              maxLength={254}
              className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-gold"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Password</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              maxLength={256}
              className="w-full rounded-xl border border-line bg-ivory px-4 py-3 outline-none focus:border-gold"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-900">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-full bg-forest py-3 font-medium text-paper"
          >
            Sign in
          </button>
        </form>

        <Link href="/" className="mt-6 inline-block text-sm text-muted underline underline-offset-4">
          Back to the restaurant
        </Link>
      </section>
    </main>
  );
}
