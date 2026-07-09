import { NextRequest, NextResponse } from "next/server";
import { getActiveTenant } from "@/lib/tenants";
import { buildSystemPrompt } from "@/lib/ai/systemPrompt";

export const runtime = "nodejs";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const MODEL = process.env.AI_MODEL || "claude-sonnet-5";

export async function POST(req: NextRequest) {
  const tenant = getActiveTenant();

  let messages: ChatMessage[] = [];
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // The Anthropic Messages API requires the first message to be from the user.
  // The UI shows an opening greeting as an assistant turn, so drop any leading
  // assistant messages before forwarding.
  while (messages.length && messages[0].role === "assistant") messages.shift();
  if (!messages.length) {
    return NextResponse.json({ error: "No user message" }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;

  // No key? Fall back to a scripted demo so the site is still fully clickable.
  if (!apiKey) {
    return NextResponse.json({ reply: demoReply(tenant, messages), demo: true });
  }

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 400,
        system: buildSystemPrompt(tenant),
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("Anthropic API error", res.status, detail);
      return NextResponse.json({
        reply:
          "Sorry, I had a hiccup there. Give us a ring on " +
          tenant.business.phone +
          " and we'll sort you out.",
        error: true,
      });
    }

    const data = await res.json();
    const reply =
      data?.content?.find((b: { type: string }) => b.type === "text")?.text ??
      "Sorry, could you say that again?";
    return NextResponse.json({ reply });
  } catch (err) {
    console.error("Chat route failure", err);
    return NextResponse.json({
      reply:
        "Sorry, something went wrong on my end. Call us on " +
        tenant.business.phone +
        " and we'll get you booked in.",
      error: true,
    });
  }
}

/**
 * Deterministic stand-in for the AI when no API key is configured.
 *
 * It walks a realistic capture flow (problem -> suburb -> contact -> time ->
 * booking) so a demo works out of the box. It is NOT the product — the real
 * receptionist is the Claude call above; this just keeps the lights on.
 */
function demoReply(
  tenant: ReturnType<typeof getActiveTenant>,
  messages: ChatMessage[],
): string {
  const userTurns = messages.filter((m) => m.role === "user");
  const turn = userTurns.length;
  const allText = userTurns.map((m) => m.content).join(" ").toLowerCase();
  const owner = tenant.business.ownerName;

  const isEmergency = tenant.ai.emergencyKeywords.some((k) =>
    allText.includes(k.toLowerCase()),
  );
  const suburb = tenant.serviceArea.suburbs.find((s) =>
    allText.includes(s.toLowerCase()),
  );
  const phone = allText.match(/(\+?\d[\d\s-]{7,}\d)/)?.[0]?.trim();

  if (turn <= 1) {
    return isEmergency
      ? `Oh no — that definitely needs sorting fast. The good news is ${owner} does 24/7 emergencies. First up, what suburb are you in?`
      : `Righto, I can help with that. What suburb are you in, so I can check we cover you?`;
  }

  if (turn === 2 || (!suburb && turn < 4)) {
    if (suburb) {
      return `Beauty — we're all over ${suburb} regularly, so that's no worries. What's the best number to reach you on?`;
    }
    return `No dramas. We're based in ${tenant.business.baseSuburb} and cover the inner east — whereabouts are you?`;
  }

  if (turn === 3 || (!phone && turn < 5)) {
    return `Thanks for that. And when suits for ${owner} to come out — are you after the first available, or a particular day and time?`;
  }

  // Enough captured — "book" the job.
  const lines = [
    `Perfect, you're all booked in ✅ Here's what I've passed to ${owner}:`,
    ``,
    `• Job: ${summariseJob(tenant, allText)}`,
    suburb ? `• Suburb: ${suburb}` : `• Suburb: (as provided)`,
    phone ? `• Contact: ${phone}` : `• Contact: (as provided)`,
    isEmergency ? `• Priority: EMERGENCY — call-back ASAP` : `• Preferred time: as discussed`,
    ``,
    `${owner}'s team will text you shortly to confirm the exact time. Anything else I can help with?`,
  ];
  return lines.join("\n");
}

function summariseJob(
  tenant: ReturnType<typeof getActiveTenant>,
  text: string,
): string {
  const match = tenant.services.find((s) =>
    s.name.toLowerCase().split(/[\s&]+/).some((w) => w.length > 3 && text.includes(w)),
  );
  return match ? match.name : "Plumbing enquiry (details captured)";
}
