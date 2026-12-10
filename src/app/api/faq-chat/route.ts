import { GoogleGenAI, type Content } from "@google/genai";
import { NextResponse } from "next/server";

import { buildSystemPrompt } from "@/lib/faq/buildSystemPrompt";
import { checkRateLimit } from "@/lib/faq/rateLimit";
import { retrieveRelevantKnowledge } from "@/lib/faq/soitKnowledge";

type ChatHistoryItem = {
  role: "user" | "bot";
  content: string;
};

type ChatRequestBody = {
  message: string;
  history?: ChatHistoryItem[];
};

const METHOD_NOT_ALLOWED_STATUS = 405;
const BAD_REQUEST_STATUS = 400;
const RATE_LIMIT_STATUS = 429;
const SERVICE_UNAVAILABLE_STATUS = 503;

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEM_LENGTH = 1500;
const HISTORY_LIMIT = 8;
const REQUEST_TIMEOUT_MS = 25_000;

const MODEL_NAME =
  process.env.GEMINI_AGENT_MODEL?.trim() || "gemini-3.5-flash-lite";

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "anonymous";
}

function methodNotAllowed() {
  return NextResponse.json(
    { error: "Method not allowed" },
    { status: METHOD_NOT_ALLOWED_STATUS },
  );
}

function isValidHistoryItem(value: unknown): value is ChatHistoryItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<ChatHistoryItem>;
  return (
    (candidate.role === "user" || candidate.role === "bot") &&
    typeof candidate.content === "string" &&
    candidate.content.trim().length > 0
  );
}

function toGeminiHistory(history: ChatHistoryItem[]): Content[] {
  return history.slice(-HISTORY_LIMIT).map(({ role, content }) => ({
    role: role === "bot" ? "model" : "user",
    parts: [{ text: content.trim().slice(0, MAX_HISTORY_ITEM_LENGTH) }],
  }));
}

function parseRedirectPayload(rawText: string): { reason: string } | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned.startsWith("{") || !cleaned.endsWith("}")) {
    return null;
  }

  try {
    const parsed = JSON.parse(cleaned) as {
      action?: unknown;
      reason?: unknown;
    };
    if (parsed.action === "redirect") {
      return {
        reason:
          typeof parsed.reason === "string" && parsed.reason.trim()
            ? parsed.reason.trim()
            : "This topic could not be verified from our SOIT RGPV knowledge base.",
      };
    }
  } catch {
    return null;
  }

  return null;
}

function mapGeminiError(errorMessage: string): {
  status: number;
  userMessage: string;
} {
  const lower = errorMessage.toLowerCase();

  if (lower.includes("429") || lower.includes("quota") || lower.includes("resource_exhausted")) {
    return {
      status: 429,
      userMessage:
        "Sarthak is receiving high traffic right now. Please wait a moment and try again.",
    };
  }

  if (lower.includes("api key") || lower.includes("401") || lower.includes("403") || lower.includes("permission")) {
    return {
      status: 503,
      userMessage:
        "The AI assistant is temporarily unavailable due to a configuration issue.",
    };
  }

  if (lower.includes("timeout") || lower.includes("timed out")) {
    return {
      status: 504,
      userMessage:
        "The assistant took too long to respond. Please try asking again.",
    };
  }

  return {
    status: SERVICE_UNAVAILABLE_STATUS,
    userMessage:
      "I couldn't reach the assistant right now. Please try again in a moment.",
  };
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(clientIp);

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many requests. Please wait a moment before sending another message.",
      },
      {
        status: RATE_LIMIT_STATUS,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    );
  }

  let body: ChatRequestBody;

  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: BAD_REQUEST_STATUS },
    );
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!message) {
    return NextResponse.json(
      { error: "Message is required" },
      { status: BAD_REQUEST_STATUS },
    );
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error: `Message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`,
      },
      { status: BAD_REQUEST_STATUS },
    );
  }

  const history = Array.isArray(body.history)
    ? body.history.filter(isValidHistoryItem)
    : [];

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    return NextResponse.json(
      {
        error: "AI assistant is not configured yet.",
        details:
          process.env.NODE_ENV === "development"
            ? "GEMINI_API_KEY is missing or still set to placeholder."
            : undefined,
      },
      { status: SERVICE_UNAVAILABLE_STATUS },
    );
  }

  try {
    const useVertexExpress = process.env.GOOGLE_GENAI_USE_VERTEXAI === "true";

    const genAI = new GoogleGenAI({
      apiKey,
      ...(useVertexExpress ? { vertexai: true } : {}),
    });
    const relevantChunks = retrieveRelevantKnowledge(message, history);
    const systemInstruction = buildSystemPrompt(relevantChunks);

    const chat = genAI.chats.create({
      model: MODEL_NAME,
      config: {
        systemInstruction,
        temperature: 0.3,
      },
      history: toGeminiHistory(history),
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Gemini request timed out")), REQUEST_TIMEOUT_MS);
    });

    const responseStream = await Promise.race([
      chat.sendMessageStream({ message }),
      timeoutPromise,
    ]);

    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        };

        let pendingPrefix = "";
        let decidedStreamingMode = false;

        try {
          for await (const chunk of responseStream) {
            const text = chunk.text;
            if (!text) continue;

            if (!decidedStreamingMode) {
              pendingPrefix += text;
              const trimmed = pendingPrefix.trimStart();

              // Wait briefly if output might be a JSON redirect payload
              if (
                (trimmed.startsWith("{") || trimmed.startsWith("```")) &&
                pendingPrefix.length < 400
              ) {
                continue;
              }

              decidedStreamingMode = true;
              emit({ type: "delta", text: pendingPrefix });
              pendingPrefix = "";
            } else {
              emit({ type: "delta", text });
            }
          }

          if (!decidedStreamingMode && pendingPrefix) {
            const redirect = parseRedirectPayload(pendingPrefix);
            if (redirect) {
              emit({ type: "redirect", reason: redirect.reason });
            } else {
              emit({ type: "delta", text: pendingPrefix });
            }
          }

          emit({ type: "done" });
          controller.close();
        } catch (streamError) {
          const errMsg = toErrorMessage(streamError);
          console.error("/api/faq-chat stream error:", {
            model: MODEL_NAME,
            error: errMsg,
          });
          const mapped = mapGeminiError(errMsg);
          emit({ type: "error", message: mapped.userMessage });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const errorMessage = toErrorMessage(error);
    const mapped = mapGeminiError(errorMessage);

    console.error("/api/faq-chat failed:", {
      model: MODEL_NAME,
      error: errorMessage,
    });

    return NextResponse.json(
      {
        error: mapped.userMessage,
        details:
          process.env.NODE_ENV === "development" ? errorMessage : undefined,
      },
      { status: mapped.status },
    );
  }
}

export const GET = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export const HEAD = methodNotAllowed;
export const OPTIONS = methodNotAllowed;
