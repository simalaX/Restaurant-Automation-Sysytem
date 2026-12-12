import { NextResponse } from "next/server";

type MenuItemInput = {
  id: string;
  name: string;
  description: string;
  priceKes: number;
  available: boolean;
  dietary: string[];
  allergens: string[];
};

type ChatMessage = { role: "user" | "assistant"; content: string };

const MAX_MESSAGES = 10;
const MAX_CHARS = 500;
const MAX_ITEMS = 200;

export async function POST(req: Request) {
  const apiKey = process.env.AI_API_KEY;
  const baseUrl = process.env.AI_BASE_URL;
  const model = process.env.AI_MODEL;
  if (!apiKey || !baseUrl || !model) {
    return NextResponse.json(
      {
        error:
          "The menu assistant is not set up yet. Add AI_API_KEY, AI_BASE_URL and AI_MODEL to the backend .env file and restart the servers.",
      },
      { status: 503 },
    );
  }

  let body: { restaurantName?: string; messages?: ChatMessage[]; items?: MenuItemInput[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "The request was not valid." }, { status: 400 });
  }

  const items = (Array.isArray(body.items) ? body.items : []).slice(0, MAX_ITEMS);
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));

  // The conversation must start with a user message.
  while (messages.length > 0 && messages[0].role === "assistant") messages.shift();
  if (messages.length === 0) {
    return NextResponse.json({ error: "Ask a question first." }, { status: 400 });
  }

  const restaurantName = (body.restaurantName ?? "this restaurant").slice(0, 100);
  const menuText = items
    .map(
      (i) =>
        `- id: ${i.id} | ${i.name} | KES ${i.priceKes} | ${i.available ? "available" : "SOLD OUT"} | ${i.description} | dietary labels: ${i.dietary.join(", ") || "none recorded"} | allergens: ${i.allergens.join(", ") || "none recorded"}`,
    )
    .join("\n");

  const system = `You are the menu assistant for ${restaurantName}. Help diners choose dishes from the menu below.

Rules:
- Use only the menu below. Never invent dishes, ingredients, prices or availability.
- Give prices in KES and say whether a dish is available.
- Only put a dish in itemIds if it is on the menu and marked available.
- Allergies: never say a dish is safe for someone with an allergy or free from an allergen. You may list the allergens and dietary labels recorded for a dish, and tell the diner to confirm with the staff.
- Keep replies short, warm and in plain English.
- Reply with a JSON object only, in this shape: {"reply": "<your answer>", "itemIds": ["<id>"]}

MENU:
${menuText}`;

  let res: Response;
  try {
    res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 500,
        messages: [{ role: "system", content: system }, ...messages],
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Could not reach the AI service. Try again." }, { status: 502 });
  }

  if (!res.ok) {
    const detail = await res.text();
    console.error("AI request failed:", res.status, detail);
    return NextResponse.json(
      { error: "The AI service returned an error. Try again in a moment." },
      { status: 502 },
    );
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = (data.choices?.[0]?.message?.content ?? "").trim();

  let reply = raw;
  let itemIds: string[] = [];
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const parsed = JSON.parse(cleaned) as { reply?: unknown; itemIds?: unknown };
    if (typeof parsed.reply === "string") reply = parsed.reply;
    if (Array.isArray(parsed.itemIds)) {
      itemIds = parsed.itemIds.filter((x): x is string => typeof x === "string");
    }
  } catch {
    // The model did not return JSON, so show its text as the reply with no dish cards.
  }

  // Only return dishes that are on this menu and available, whatever the model said.
  const allowed = new Set(items.filter((i) => i.available).map((i) => i.id));
  itemIds = [...new Set(itemIds)].filter((id) => allowed.has(id));

  return NextResponse.json({ reply, itemIds });
}