import { NextRequest, NextResponse } from "next/server";
import { getActiveTenant } from "@/lib/tenants";
import type { TenantConfig } from "@/lib/tenants/types";
import { buildSystemPrompt } from "@/lib/ai/systemPrompt";
import { newBookingId, saveBooking, type Booking } from "@/lib/bookings";

export const runtime = "nodejs";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const MODEL = process.env.AI_MODEL || "claude-sonnet-5";

/** Fields the AI (or the demo flow) gathers before booking a job. */
interface BookingInput {
  name?: string;
  phone?: string;
  suburb?: string;
  job?: string;
  isEmergency?: boolean;
  preferredTime?: string;
}

function inServiceArea(t: TenantConfig, suburb?: string): boolean | undefined {
  if (!suburb) return undefined;
  const s = suburb.toLowerCase();
  return t.serviceArea.suburbs.some(
    (x) => s.includes(x.toLowerCase()) || x.toLowerCase().includes(s),
  );
}

function toBooking(
  t: TenantConfig,
  input: BookingInput,
  source: Booking["source"],
): Booking {
  return {
    id: newBookingId(),
    createdAt: new Date().toISOString(),
    tenantId: t.id,
    name: input.name,
    phone: input.phone,
    suburb: input.suburb,
    inServiceArea: inServiceArea(t, input.suburb),
    job: input.job || "Enquiry (details captured)",
    isEmergency: Boolean(input.isEmergency),
    preferredTime: input.preferredTime,
    status: "new",
    source,
  };
}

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
  while (messages.length && messages[0].role === "assistant") messages.shift();
  if (!messages.length) {
    return NextResponse.json({ error: "No user message" }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;

  // No key? Scripted demo so the site is still fully clickable.
  if (!apiKey) {
    const { reply, booking } = await demoTurn(tenant, messages);
    return NextResponse.json({ reply, demo: true, booked: Boolean(booking) });
  }

  try {
    const result = await runLiveConversation(tenant, apiKey, messages);
    return NextResponse.json(result);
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

// ---------------------------------------------------------------------------
// Live path — Claude with a save_booking tool so captured jobs reach the tradie
// ---------------------------------------------------------------------------

const SAVE_BOOKING_TOOL = {
  name: "save_booking",
  description:
    "Save a confirmed job to the tradie's Job Inbox. Call this once you have gathered enough to book the job — ideally the customer's name, phone, what the job is, their suburb, and a preferred time. Call it before you send your final confirmation message to the customer.",
  input_schema: {
    type: "object",
    properties: {
      name: { type: "string", description: "Customer's name" },
      phone: { type: "string", description: "Best contact number" },
      suburb: { type: "string", description: "Customer's suburb" },
      job: { type: "string", description: "Short description of the job" },
      isEmergency: {
        type: "boolean",
        description: "True if this needs same-day / urgent attention",
      },
      preferredTime: {
        type: "string",
        description: "Preferred day/time window for the visit",
      },
    },
    required: ["job"],
  },
} as const;

type Block =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: BookingInput }
  | { type: string; [k: string]: unknown };

async function callAnthropic(
  apiKey: string,
  system: string,
  msgs: unknown[],
): Promise<{ stop_reason: string; content: Block[] }> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 500,
      system,
      tools: [SAVE_BOOKING_TOOL],
      messages: msgs,
    }),
  });
  if (!res.ok) {
    throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

async function runLiveConversation(
  tenant: TenantConfig,
  apiKey: string,
  messages: ChatMessage[],
) {
  const system = buildSystemPrompt(tenant);
  const convo: unknown[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let booked = false;

  // Allow a couple of tool round-trips (book -> confirm).
  for (let i = 0; i < 3; i++) {
    const data = await callAnthropic(apiKey, system, convo);

    if (data.stop_reason === "tool_use") {
      convo.push({ role: "assistant", content: data.content });
      const toolResults: unknown[] = [];
      for (const block of data.content) {
        if (block.type === "tool_use" && block.name === "save_booking") {
          const b = toBooking(tenant, block.input as BookingInput, "ai-live");
          await saveBooking(b);
          booked = true;
          toolResults.push({
            type: "tool_result",
            tool_use_id: (block as { id: string }).id,
            content: `Saved to the Job Inbox (ref ${b.id}). Now confirm the details back to the customer warmly.`,
          });
        }
      }
      convo.push({ role: "user", content: toolResults });
      continue;
    }

    const text =
      data.content.find((b): b is { type: "text"; text: string } => b.type === "text")
        ?.text ?? "Sorry, could you say that again?";
    return { reply: text, booked };
  }

  return {
    reply: `All done — I've passed your details to ${tenant.business.ownerName}'s team and they'll be in touch shortly.`,
    booked,
  };
}

// ---------------------------------------------------------------------------
// Demo path — deterministic capture flow (no API key required)
// ---------------------------------------------------------------------------

async function demoTurn(
  tenant: TenantConfig,
  messages: ChatMessage[],
): Promise<{ reply: string; booking?: Booking }> {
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
    return {
      reply: isEmergency
        ? `Oh no — that definitely needs sorting fast. The good news is ${owner} does 24/7 emergencies. First up, what suburb are you in?`
        : `Righto, I can help with that. What suburb are you in, so I can check we cover you?`,
    };
  }

  if (turn === 2 || (!suburb && turn < 4)) {
    if (suburb) {
      return {
        reply: `Beauty — we're all over ${suburb} regularly, so that's no worries. What's the best number to reach you on?`,
      };
    }
    return {
      reply: `No dramas. We're based in ${tenant.business.baseSuburb} and cover the inner east — whereabouts are you?`,
    };
  }

  if (turn === 3 || (!phone && turn < 5)) {
    return {
      reply: `Thanks for that. And when suits for ${owner} to come out — are you after the first available, or a particular day and time?`,
    };
  }

  // Enough captured — book the job (and persist it to the tradie's inbox).
  const job = summariseJob(tenant, allText);
  const booking = toBooking(
    tenant,
    {
      phone,
      suburb,
      job,
      isEmergency,
      preferredTime: userTurns[userTurns.length - 1]?.content,
    },
    "ai-demo",
  );
  await saveBooking(booking);

  const lines = [
    `Perfect, you're all booked in ✅ Here's what I've passed to ${owner}:`,
    ``,
    `• Job: ${job}`,
    suburb ? `• Suburb: ${suburb}` : `• Suburb: (as provided)`,
    phone ? `• Contact: ${phone}` : `• Contact: (as provided)`,
    isEmergency ? `• Priority: EMERGENCY — call-back ASAP` : `• Preferred time: as discussed`,
    ``,
    `${owner}'s team will text you shortly to confirm the exact time. Anything else I can help with?`,
  ];
  return { reply: lines.join("\n"), booking };
}

function summariseJob(tenant: TenantConfig, text: string): string {
  const match = tenant.services.find((s) =>
    s.name
      .toLowerCase()
      .split(/[\s&]+/)
      .some((w) => w.length > 3 && text.includes(w)),
  );
  return match ? match.name : "Plumbing enquiry (details captured)";
}
