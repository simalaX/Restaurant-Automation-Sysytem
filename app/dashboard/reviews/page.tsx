"use client";

import { useEffect, useState } from "react";
import { Button, Notice, PageHeader } from "@/components/ui";

type Review = {
  id: string;
  slug: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
};

function reviewDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/reviews", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as
          | { reviews?: Review[]; error?: string; detail?: string }
          | null;
        if (!response.ok) throw new Error(data?.error ?? data?.detail ?? "Could not load reviews.");
        return Array.isArray(data?.reviews) ? data.reviews : [];
      })
      .then((data) => {
        if (active) setReviews(data);
      })
      .catch((cause: Error) => {
        if (active) setError(cause.message);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const removeReview = async (review: Review) => {
    const author = review.name || "this guest";
    if (!window.confirm(`Delete the review from ${author}? This cannot be undone.`)) return;

    setDeletingId(review.id);
    setError(null);
    try {
      const response = await fetch(`/api/reviews?id=${encodeURIComponent(review.id)}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string; detail?: string } | null;
        throw new Error(data?.error ?? data?.detail ?? "Could not delete the review.");
      }
      setReviews((current) => current.filter((item) => item.id !== review.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the review.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader title="Guest reviews" description="Read guest feedback and remove reviews when needed." />

      {error && <Notice>{error}</Notice>}
      {!loaded ? (
        <p className="text-muted">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-8 text-center text-muted">
          There are no guest reviews yet.
        </p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => (
            <li key={review.id}>
              <article className="space-y-4 rounded-2xl border border-line bg-paper p-5 sm:p-6">
                <header className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-medium">{review.name || "Guest"}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {review.slug} · {reviewDate(review.createdAt)}
                    </p>
                    <p className="mt-2 text-sm text-gold" aria-label={`Rated ${review.rating} out of 5`}>
                      {review.rating} / 5 stars
                    </p>
                  </div>
                  <Button
                    variant="danger"
                    disabled={deletingId !== null}
                    onClick={() => removeReview(review)}
                  >
                    {deletingId === review.id ? "Deleting..." : "Delete review"}
                  </Button>
                </header>
                <p className="whitespace-pre-wrap leading-relaxed">{review.comment}</p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
