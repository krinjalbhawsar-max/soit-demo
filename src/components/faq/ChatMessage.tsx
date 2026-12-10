"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Copy, RotateCcw, Sparkles } from "lucide-react";

import FallbackCard from "@components/faq/FallbackCard";

export type ChatMessageType = "text" | "fallback" | "error";
export type ChatMessageRole = "user" | "bot";

export type ChatMessageData = {
  id: string;
  role: ChatMessageRole;
  content: string;
  type: ChatMessageType;
  timestamp: string;
  reason?: string;
};

type ChatMessageProps = {
  message: ChatMessageData;
  isStreaming?: boolean;
  canRegenerate?: boolean;
  onRegenerate?: () => void;
};

const KNOWN_INTERNAL_PATHS =
  "/(?:academics|placements|alumni-network|student-life|amenities|news-events|mou|student-achievements|calendars|magazine|faq|contact|credits)(?:/[a-zA-Z0-9_-]+)?";

const INLINE_TOKEN_REGEX = new RegExp(
  `(\\[[^\\]]+\\]\\((?:https?:\\/\\/[^\\s)]+|\\/[a-zA-Z0-9_\\-#/?=&]*)\\)|\\*\\*[^*]+\\*\\*|https?:\\/\\/[^\\s<>()]+|${KNOWN_INTERNAL_PATHS})`,
  "g",
);

function isSafeUrl(url: string): boolean {
  return url.startsWith("https://") || url.startsWith("http://") || url.startsWith("/");
}

function renderInlineTokens(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(INLINE_TOKEN_REGEX);

  return parts.map((part, idx) => {
    if (!part) return null;

    // Markdown link: [label](url)
    const mdMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (mdMatch) {
      const label = mdMatch[1] ?? part;
      const url = mdMatch[2] ?? "";
      if (!isSafeUrl(url)) {
        return <span key={`${keyPrefix}-${idx}`}>{label}</span>;
      }
      if (url.startsWith("/")) {
        return (
          <Link
            key={`${keyPrefix}-${idx}`}
            href={url}
            className="
              text-primary decoration-primary/40
              hover:text-primary-light
              font-medium underline underline-offset-2
            "
          >
            {label}
          </Link>
        );
      }
      return (
        <a
          key={`${keyPrefix}-${idx}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="
            text-primary decoration-primary/40
            hover:text-primary-light
            font-medium underline underline-offset-2
          "
        >
          {label}
        </a>
      );
    }

    // Bold: **text**
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${idx}`} className="
          font-semibold text-slate-900
        ">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Bare external URL
    if (part.startsWith("https://") || part.startsWith("http://")) {
      const cleanUrl = part.replace(/[.,;:!?)]+$/, "");
      const trailing = part.slice(cleanUrl.length);
      return (
        <span key={`${keyPrefix}-${idx}`}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="
              text-primary decoration-primary/40
              hover:text-primary-light
              font-medium break-all underline underline-offset-2
            "
          >
            {cleanUrl}
          </a>
          {trailing}
        </span>
      );
    }

    // Bare internal path
    if (part.startsWith("/")) {
      return (
        <Link
          key={`${keyPrefix}-${idx}`}
          href={part}
          className="
            text-primary decoration-primary/40
            hover:text-primary-light
            font-medium underline underline-offset-2
          "
        >
          {part}
        </Link>
      );
    }

    return <span key={`${keyPrefix}-${idx}`}>{part}</span>;
  });
}

function renderFormattedContent(content: string): ReactNode {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${keyBase}`} className="my-1.5 list-disc space-y-1 pl-4">
        {listItems.map((item, i) => (
          <li key={`li-${keyBase}-${i}`} className="leading-relaxed">
            {renderInlineTokens(item, `li-${keyBase}-${i}`)}
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);

    if (bulletMatch) {
      listItems.push(bulletMatch[1] ?? "");
      return;
    }

    flushList(index);

    if (!trimmed) {
      blocks.push(<div key={`gap-${index}`} className="h-1.5" />);
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed">
        {renderInlineTokens(trimmed, `p-${index}`)}
      </p>,
    );
  });

  flushList(lines.length);

  return blocks;
}

export default function ChatMessage({
  message,
  isStreaming = false,
  canRegenerate = false,
  onRegenerate,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  async function handleCopy() {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  const wrapperProps = shouldReduceMotion
    ? {}
    : {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.2, ease: "easeOut" as const },
    };

  if (message.type === "fallback") {
    return (
      <motion.div {...wrapperProps} className="flex items-start gap-2">
        <div className="
          bg-primary mt-1 flex size-6 shrink-0 items-center justify-center
          rounded-full text-white shadow-2xs
        ">
          <Sparkles className="text-secondary size-3" aria-hidden="true" />
        </div>
        <FallbackCard reason={message.reason} />
      </motion.div>
    );
  }

  const isUser = message.role === "user";
  const isError = message.type === "error";

  return (
    <motion.div
      {...wrapperProps}
      className={`
        group flex flex-col
        ${isUser ? "items-end" : "items-start"}
      `}
    >
      <div className={`
        flex max-w-[92%] items-end gap-2
        ${isUser ? `flex-row-reverse` : `flex-row`}
      `}>
        {!isUser && (
          <div className="
            bg-primary mb-1 flex size-6 shrink-0 items-center justify-center
            rounded-full text-white shadow-2xs
          ">
            <Sparkles className="text-secondary size-3" aria-hidden="true" />
          </div>
        )}

        <div
          className={`
            rounded-2xl px-3.5 py-2.5 text-sm shadow-xs
            ${isUser
              ? "bg-primary rounded-br-sm text-white"
              : isError
                ? "rounded-bl-sm border border-red-200 bg-red-50 text-red-800"
                : `
                  rounded-bl-sm border border-slate-200 bg-white text-slate-700
                `
            }
          `}
        >
          {isUser ? (
            <p className="leading-relaxed wrap-break-word whitespace-pre-wrap">
              {message.content}
            </p>
          ) : (
            <div className="space-y-1 text-[13.5px] wrap-break-word">
              {renderFormattedContent(message.content)}
              {isStreaming ? (
                <span
                  className="
                    bg-primary/70 ml-1 inline-block h-3.5 w-1.5 animate-pulse
                    rounded-xs align-middle
                  "
                  aria-hidden="true"
                />
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div
        className={`
          mt-1 flex items-center gap-2 text-[11px] text-slate-400
          ${isUser ? "flex-row-reverse pr-1" : "flex-row pl-8"
          }
        `}
      >
        <span>{message.timestamp}</span>

        {!isUser && !isStreaming && !isError && message.content ? (
          <div className="
            flex items-center gap-1 opacity-100 transition-opacity
            sm:opacity-0
            sm:group-focus-within:opacity-100
            sm:group-hover:opacity-100
          ">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="
                focus-visible:ring-primary/30
                inline-flex items-center gap-1 rounded-md px-1.5 py-0.5
                text-[11px] font-medium text-slate-500 transition-colors
                hover:bg-slate-200/70 hover:text-slate-800
                focus-visible:ring-2 focus-visible:outline-none
              "
              aria-label="Copy response"
              title="Copy response"
            >
              {copied ? (
                <>
                  <Check className="size-3 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {canRegenerate && onRegenerate ? (
              <button
                type="button"
                onClick={onRegenerate}
                className="
                  focus-visible:ring-primary/30
                  inline-flex items-center gap-1 rounded-md px-1.5 py-0.5
                  text-[11px] font-medium text-slate-500 transition-colors
                  hover:bg-slate-200/70 hover:text-slate-800
                  focus-visible:ring-2 focus-visible:outline-none
                "
                aria-label="Regenerate response"
                title="Regenerate response"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
