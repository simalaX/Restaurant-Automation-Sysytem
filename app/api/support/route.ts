import { NextResponse } from "next/server";

const messages: Array<Record<string, unknown>> = [];

const backendBase = () => (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL)?.replace(/\/+$/, "");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "The request was not valid." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const contact = typeof body.contact === "string" ? body.contact.trim() : "";
  if (message.length < 10) {
    return NextResponse.json({ error: "Describe the problem in at least 10 characters." }, { status: 400 });
  }
  if (!contact) {
    return NextResponse.json({ error: "Add a phone number or email so our team can reply." }, { status: 400 });
  }

  const base = backendBase();
  if (base) {
    const response = await fetch(`${base}/api/support`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const result = (await response.json().catch(() => ({}))) as { reference?: unknown; detail?: unknown };
    if (!response.ok) {
      const error = typeof result.detail === "string" ? result.detail : "We could not save your message.";
      return NextResponse.json({ error }, { status: response.status });
    }
    if (typeof result.reference !== "string") {
      return NextResponse.json({ error: "The support service returned an invalid response." }, { status: 502 });
    }
    return NextResponse.json({ reference: result.reference }, { status: 201 });
  }

  const reference = `SUP-${Date.now().toString(36).toUpperCase()}`;
  messages.push({ reference, ...body, receivedAt: new Date().toISOString() });
  return NextResponse.json({ reference });
}
