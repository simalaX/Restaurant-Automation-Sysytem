"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LifeBuoy, Phone, Star, X } from "lucide-react";

// Set NEXT_PUBLIC_SUPPORT_EMAIL in the backend .env file and in Render once the team's address is known.
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() ?? "";
const SUPPORT_PHONE = process.env.NEXT_PUBLIC_RESTAURANT_PHONE?.trim() ?? "";
const PHONE_HREF = SUPPORT_PHONE ? `tel:${SUPPORT_PHONE.replace(/[^\d+]/g, "")}` : "";

type Audience = "guest" | "owner";

const faqs: Record<Audience, { q: string; a: string }[]> = {
  guest: [
    {
      q: "Is a dish safe for my allergy?",
      a: "The assistant cannot confirm that. Check the allergens listed on each dish, and ask a member of our team before you order.",
    },
    {
      q: "Can I change my order?",
      a: "Yes. Add or remove dishes before it is sent. Once it is with the kitchen, ask a member of our team.",
    },
    {
      q: "Where is my order?",
      a: "Your order number is shown on the tracker. Quote it to our team, or give your table number.",
    },
    {
      q: "How do I get my starter on my next visit?",
      a: "Save your number on the sign-up box. Ask our team on your next visit and they will look it up.",
    },
  ],
  owner: [
    {
      q: "How do I add a dish?",
      a: "Open Menu, press Add dish, fill in the name, category and price, then press Save dish.",
    },
    {
      q: "How do I mark a dish sold out?",
      a: "On Menu, press the Available button beside the dish. It changes to Sold out.",
    },
    {
      q: "How do I print QR codes?",
      a: "Open QR codes, create a code, then press Open to print.",
    },
    {
      q: "Why do orders reset when I refresh?",
      a: "Data is held in memory until the database is connected. Until then, changes last only while the server runs.",
    },
  ],
};

const topics: Record<Audience, string[]> = {
  guest: ["Allergy or ingredient question", "Problem with my order", "Payment or bill", "Something else"],
  owner: ["Menu or pricing", "Orders or kitchen", "QR codes", "Account or sign-in", "Something else"],
};

const fieldClass =
  "w-full rounded-xl border border-line bg-ivory px-4 py-3 text-sm outline-none focus:border-forest";

type Review = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
};

export function GuestReviews({ slug }: { slug: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/reviews?slug=${encodeURIComponent(slug)}`)
      .then((res) => res.json())
      .then((data: { reviews?: Review[] }) => setReviews(Array.isArray(data.reviews) ? data.reviews : []))
      .catch(() => setReviews([]));
  }, [slug]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      setMessage("Please write a few words about your experience.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, rating, comment }),
      });
      const data = (await res.json().catch(() => ({}))) as { review?: Review; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save your review.");
      if (data.review) setReviews((current) => [data.review as Review, ...current]);
      setName("");
      setComment("");
      setRating(5);
      setMessage("Thank you - your review has been added.");
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : null;

  return (
    <section aria-labelledby="reviews-title" className="mt-10 rounded-2xl border border-line bg-paper p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="reviews-title" className="font-serif text-2xl text-champagne">
            Guest reviews
          </h2>
          {average !== null && (
            <p className="mt-1 flex items-center gap-1 text-sm text-muted">
              <Star size={15} fill="currentColor" className="text-gold" aria-hidden="true" />
              {average.toFixed(1)} average from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
            </p>
          )}
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="mt-5 space-y-3">
          {reviews.slice(0, 3).map((review) => (
            <article key={review.id} className="rounded-xl bg-ivory p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{review.name || "Guest"}</p>
                <p aria-label={`${review.rating} out of 5 stars`} className="flex text-gold">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      size={14}
                      fill={index < review.rating ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  ))}
                </p>
              </div>
              <p className="mt-2 text-sm text-muted">{review.comment}</p>
            </article>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="mt-5 space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Your rating</legend>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {Array.from({ length: 5 }, (_, index) => {
              const value = index + 1;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} star${value === 1 ? "" : "s"}`}
                  onClick={() => setRating(value)}
                  className="text-gold"
                >
                  <Star size={24} fill={value <= rating ? "currentColor" : "none"} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Name (optional)</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            className={fieldClass}
          />
        </label>

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Your review</span>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            maxLength={1000}
            className={fieldClass}
          />
        </label>

        {message && (
          <p role="status" className="text-sm text-muted">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-forest py-3 text-paper disabled:opacity-60"
        >
          {busy ? "Submitting..." : "Leave review"}
        </button>
      </form>
    </section>
  );
}

export function SupportPanel({
  audience,
  tableNumber = null,
  context = "",
  onClose,
}: {
  audience: Audience;
  tableNumber?: string | null;
  context?: string;
  onClose?: () => void;
}) {
  const [topic, setTopic] = useState(topics[audience][0]);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 10) {
      setError("Describe the problem in at least 10 characters.");
      return;
    }
    if (!contact.trim()) {
      setError("Add a phonenumber or email so our team can reply.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience,
          topic,
          name,
          contact,
          message,
          tableNumber: tableNumber ?? "",
          context,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reference?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "We could not send your message. Please try again.");
      setReference(data.reference ?? "saved");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (reference !== null) {
    return (
      <div className="space-y-4 rounded-2xl border border-champagne/40 bg-emerald p-6">
        <p className="font-serif text-2xl text-champagne">Thank you. We have your message.</p>
        <p className="text-sm text-champagne/80">
          Reference {reference}.Keep this if you need to follow up.Our team will reply shortly.
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full bg-champagne py-3 font-medium text-emerald"
          >
            Close
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="faq-title">
        <h3 id="faq-title" className="font-serif text-xl text-champagne">
          Common questions
        </h3>
        <div className="mt-3 divide-y divide-line rounded-2xl border border-line">
          {faqs[audience].map((f) => (
            <details key={f.q} className="px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-ink">{f.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <form onSubmit={submit} className="space-y-4">
        <h3 className="font-serif text-xl text-champagne">Send us a message</h3>

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">What is it about?</span>
          <select value={topic} onChange={(e) => setTopic(e.target.value)} className={fieldClass}>
            {topics[audience].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        {audience === "guest" && tableNumber && (
          <p className="text-sm text-muted">We will include table {tableNumber} with your message.</p>
        )}

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Name (optional)</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={fieldClass} />
        </label>

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">
            {audience === "guest" ? "Phone number" : "Email or phone number"}
          </span>
          <input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            inputMode={audience === "guest" ? "tel" : "email"}
            className={fieldClass}
          />
        </label>

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Your message</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            maxLength={1000}
            className={fieldClass}
          />
        </label>

        {error && (
          <p role="alert" className="text-sm text-red-900">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-forest py-3 text-paper disabled:opacity-60"
        >
          {busy ? "Sending..." : "Send message"}
        </button>

        {SUPPORT_EMAIL && (
          <p className="text-sm text-muted">
            Or email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-champagne underline underline-offset-4">
              {SUPPORT_EMAIL}
            </a>
          </p>
        )}
      </form>
    </div>
  );
}

/** A "Need help?" button for the guest menu, which opens the support panel in a sheet. */
export function GuestHelp({ slug, tableNumber }: { slug: string; tableNumber: string | null }) {
  const [open, setOpen] = useState(false);
  const [callNotice, setCallNotice] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="fixed bottom-5 right-4 z-30 flex items-center gap-2 rounded-full border border-champagne/50 bg-emerald px-4 py-2 text-sm text-champagne shadow-soft sm:right-6"
      >
        <LifeBuoy size={16} aria-hidden="true" />
        Need help?
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-6"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-bronze bg-paper p-6 sm:rounded-3xl sm:border">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 id="help-title" className="font-serif text-2xl text-champagne">
                Need help?
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close help"
                className="grid h-9 w-9 place-items-center rounded-full border border-line"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            {PHONE_HREF ? (
              <a
                href={PHONE_HREF}
                className="mb-6 flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3 text-sm font-medium text-paper"
              >
                <Phone size={17} aria-hidden="true" />
                Call a team member
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setCallNotice("A team member phone number has not been configured yet.")}
                className="mb-6 flex w-full items-center justify-center gap-2 rounded-full border border-line bg-ivory py-3 text-sm font-medium"
              >
                <Phone size={17} aria-hidden="true" />
                Call a team member
              </button>
            )}
            {callNotice && (
              <p role="status" className="mb-4 text-sm text-muted">
                {callNotice}
              </p>
            )}
            <SupportPanel
              audience="guest"
              tableNumber={tableNumber}
              context={`guest menu ${slug}`}
              onClose={() => setOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}