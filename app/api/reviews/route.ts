import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isValidOwnerSession, OWNER_SESSION_COOKIE } from "@/lib/owner-auth";

export type Review = {
  id: string;
  slug: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
};

const reviews: Review[] = [];

const backendBase = () => (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL)?.replace(/\/+$/, "");

async function backendError(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { detail?: unknown; error?: unknown } | null;
  if (typeof body?.detail === "string") return body.detail;
  if (typeof body?.error === "string") return body.error;
  return "The review service could not complete the request.";
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug")?.trim() ?? "";
  const base = backendBase();
  if (base) {
    const response = await fetch(`${base}/api/reviews?slug=${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: await backendError(response) }, { status: response.status });
    const data = (await response.json()) as unknown;
    return NextResponse.json({ reviews: Array.isArray(data) ? data : [] });
  }
  return NextResponse.json({
    reviews: reviews
      .filter((review) => !slug || review.slug === slug)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });
}

export async function POST(req: Request) {
  let body: { slug?: unknown; name?: unknown; rating?: unknown; comment?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "The request was not valid." }, { status: 400 });
  }

  const slug = typeof body.slug === "string" ? body.slug.trim().slice(0, 100) : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const comment = typeof body.comment === "string" ? body.comment.trim().slice(0, 1000) : "";
  const rating = typeof body.rating === "number" ? Math.round(body.rating) : 0;

  if (!slug) return NextResponse.json({ error: "A restaurant is required." }, { status: 400 });
  if (rating < 1 || rating > 5) return NextResponse.json({ error: "Choose a rating from 1 to 5." }, { status: 400 });
  if (comment.length < 5) return NextResponse.json({ error: "Please write a few words about your experience." }, { status: 400 });

  const base = backendBase();
  if (base) {
    const response = await fetch(`${base}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, name, rating, comment }),
      cache: "no-store",
    });
    if (!response.ok) return NextResponse.json({ error: await backendError(response) }, { status: response.status });
    const review = (await response.json()) as Review;
    return NextResponse.json({ review }, { status: 201 });
  }

  const review: Review = {
    id: `review-${Date.now().toString(36)}`,
    slug,
    name,
    rating,
    comment,
    createdAt: new Date().toISOString(),
  };
  reviews.unshift(review);
  return NextResponse.json({ review }, { status: 201 });
}

export async function DELETE(req: Request) {
  const token = (await cookies()).get(OWNER_SESSION_COOKIE)?.value;
  if (!(await isValidOwnerSession(token))) {
    return NextResponse.json({ error: "Sign in to manage reviews." }, { status: 401 });
  }

  const id = new URL(req.url).searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "A review ID is required." }, { status: 400 });

  const base = backendBase();
  if (base) {
    const response = await fetch(`${base}/api/reviews/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!response.ok) return NextResponse.json({ error: await backendError(response) }, { status: response.status });
    return new NextResponse(null, { status: 204 });
  }

  const index = reviews.findIndex((review) => review.id === id);
  if (index < 0) return NextResponse.json({ error: "Review not found." }, { status: 404 });
  reviews.splice(index, 1);
  return new NextResponse(null, { status: 204 });
}
