import { NextRequest, NextResponse } from "next/server";
import {
  buildLocalFallbackReply,
  buildSystemPrompt,
  resolveLlmProvider,
  selectSuggestedEvents,
  type ChatTurn,
} from "@/lib/ai-concierge";
import { getPublicSiteKnowledge } from "@/lib/server-events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  messages?: Array<{ role?: string; content?: string }>;
}

function sanitizeMessages(raw?: Array<{ role?: string; content?: string }>): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is { role: "user" | "assistant"; content: string } =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-10)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 1200),
    }));
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const messages = sanitizeMessages(body.messages);
    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");

    if (!lastUserMessage) {
      return NextResponse.json(
        { error: "Please enter a message to ask Krishna AI." },
        { status: 400 }
      );
    }

    const knowledge = await getPublicSiteKnowledge();
    const suggestedEvents = selectSuggestedEvents(
      knowledge.events,
      lastUserMessage.content
    );
    const providerConfig = resolveLlmProvider();

    if (!providerConfig) {
      return NextResponse.json({
        reply: buildLocalFallbackReply(lastUserMessage.content, knowledge),
        provider: "fallback",
        suggestedEvents,
      });
    }

    const systemPrompt = buildSystemPrompt(knowledge);

    for (const model of providerConfig.models) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);

      try {
        const res = await fetch(providerConfig.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${providerConfig.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              ...messages,
            ],
            temperature: 0.4,
            max_tokens: 650,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!res.ok) {
          console.warn(
            `[Krishna AI] ${providerConfig.provider} (${model}) returned HTTP ${res.status}`
          );
          // If the primary model is unavailable/decommissioned, try the next fallback model
          if (res.status === 400 || res.status === 404) {
            continue;
          }
          break;
        }

        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content?.trim();

        if (content) {
          return NextResponse.json({
            reply: content,
            provider: providerConfig.provider,
            model,
            suggestedEvents,
          });
        }
      } catch {
        clearTimeout(timeoutId);
      }
    }

    // Graceful fallback if upstream LLM call fails or times out
    return NextResponse.json({
      reply: buildLocalFallbackReply(lastUserMessage.content, knowledge),
      provider: "fallback",
      suggestedEvents,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process your question right now. Please try again." },
      { status: 500 }
    );
  }
}
