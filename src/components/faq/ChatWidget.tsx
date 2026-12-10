"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Building2,
  CalendarDays,
  GraduationCap,
  Maximize2,
  MessageSquareText,
  Minimize2,
  Minus,
  Network,
  PhoneCall,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import ChatMessage, { type ChatMessageData } from "@components/faq/ChatMessage";
import { API_CONFIG, getApiUrl } from "@lib/apiConfig";

const MAX_INPUT_LENGTH = 1000;

const SUGGESTED_QUESTIONS = [
  {
    label: "About SOIT RGPV",
    query: "Tell me about SOIT RGPV, its vision, and mission.",
    icon: Building2,
  },
  {
    label: "Academic Programs",
    query: "What academic programs and courses are offered at SOIT RGPV?",
    icon: BookOpen,
  },
  {
    label: "Faculty Information",
    query: "Tell me about the faculty members at SOIT RGPV.",
    icon: Users,
  },
  {
    label: "Admission Information",
    query: "How does the admission process work at SOIT RGPV?",
    icon: GraduationCap,
  },
  {
    label: "Events and Activities",
    query: "Tell me about events, clubs, and student activities at SOIT RGPV.",
    icon: CalendarDays,
  },
  {
    label: "Alumni Network",
    query: "Tell me about the SOIT RGPV Alumni Network.",
    icon: Network,
  },
  {
    label: "Contact Information",
    query: "How can I contact SOIT RGPV?",
    icon: PhoneCall,
  },
];

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type StreamEvent =
  | { type: "delta"; text: string }
  | { type: "redirect"; reason?: string }
  | { type: "error"; message?: string }
  | { type: "done" };

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingBotId, setStreamingBotId] = useState<string | null>(null);

  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const chatSessionRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
  }, [messages, isLoading, shouldReduceMotion]);

  useEffect(() => {
    if (isOpen) {
      textareaRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  function handleResetChat() {
    abortControllerRef.current?.abort();
    chatSessionRef.current += 1;
    setMessages([]);
    setInput("");
    setIsLoading(false);
    setStreamingBotId(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }

  function handleCloseChat() {
    setIsOpen(false);
    setIsMaximized(false);
  }

  function handleInputChange(value: string) {
    setInput(value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 108)}px`;
    }
  }

  async function sendPrompt(promptText: string, baseMessages?: ChatMessageData[]) {
    const trimmedInput = promptText.trim();
    if (!trimmedInput || trimmedInput.length > MAX_INPUT_LENGTH || isLoading) {
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const requestSessionId = chatSessionRef.current;
    const sourceMessages = baseMessages ?? messages;

    const history = sourceMessages
      .filter((m) => m.type === "text" && m.content.trim().length > 0)
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));

    const userMessage: ChatMessageData = {
      id: createId(),
      role: "user",
      type: "text",
      content: trimmedInput,
      timestamp: formatTime(),
    };

    const nextMessages = [...sourceMessages, userMessage];
    setMessages(nextMessages);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setIsLoading(true);
    setStreamingBotId(null);

    const botMessageId = createId();
    let botBubbleCreated = false;

    const ensureBotBubble = () => {
      if (botBubbleCreated) return;
      botBubbleCreated = true;
      setStreamingBotId(botMessageId);
      setMessages((prev) => [
        ...prev,
        {
          id: botMessageId,
          role: "bot",
          type: "text",
          content: "",
          timestamp: formatTime(),
        },
      ]);
    };

    try {
      const response = await fetch(getApiUrl(API_CONFIG.endpoints.faqChat), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmedInput,
          history,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMessage =
          "I couldn't reach the assistant right now. Please try again.";
        try {
          const parsed = (await response.json()) as { error?: string };
          if (parsed.error) errorMessage = parsed.error;
        } catch {
          // Ignore JSON parse error
        }
        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error("Assistant response stream was empty.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();

        if (requestSessionId !== chatSessionRef.current) {
          return;
        }

        if (done) {
          buffer += decoder.decode();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine) continue;

          const event = JSON.parse(trimmedLine) as StreamEvent;

          if (event.type === "delta" && event.text) {
            ensureBotBubble();
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMessageId
                  ? { ...m, content: m.content + event.text }
                  : m,
              ),
            );
          } else if (event.type === "redirect") {
            setMessages((prev) => [
              ...prev.filter((m) => m.id !== botMessageId),
              {
                id: botMessageId,
                role: "bot",
                type: "fallback",
                content: "",
                reason: event.reason,
                timestamp: formatTime(),
              },
            ]);
          } else if (event.type === "error") {
            throw new Error(
              event.message || "I couldn't reach the assistant right now.",
            );
          }
        }
      }

      if (buffer.trim()) {
        const event = JSON.parse(buffer.trim()) as StreamEvent;
        if (event.type === "delta" && event.text) {
          ensureBotBubble();
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMessageId
                ? { ...m, content: m.content + event.text }
                : m,
            ),
          );
        } else if (event.type === "redirect") {
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== botMessageId),
            {
              id: botMessageId,
              role: "bot",
              type: "fallback",
              content: "",
              reason: event.reason,
              timestamp: formatTime(),
            },
          ]);
        } else if (event.type === "error") {
          throw new Error(
            event.message || "I couldn't reach the assistant right now.",
          );
        }
      }
    } catch (error) {
      if (
        controller.signal.aborted ||
        requestSessionId !== chatSessionRef.current
      ) {
        return;
      }

      const errorMessage =
        error instanceof Error && error.message
          ? error.message
          : "I couldn't reach the assistant right now. Please try again in a moment.";

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== botMessageId),
        {
          id: createId(),
          role: "bot",
          type: "error",
          content: errorMessage,
          timestamp: formatTime(),
        },
      ]);
    } finally {
      if (requestSessionId === chatSessionRef.current) {
        setIsLoading(false);
        setStreamingBotId(null);
      }
    }
  }

  function handleRegenerate() {
    if (isLoading || messages.length < 2) return;
    const lastUserIndex = [...messages]
      .reverse()
      .findIndex((m) => m.role === "user");
    if (lastUserIndex === -1) return;

    const actualIndex = messages.length - 1 - lastUserIndex;
    const lastUserMessage = messages[actualIndex];
    if (!lastUserMessage) return;

    const priorMessages = messages.slice(0, actualIndex);
    void sendPrompt(lastUserMessage.content, priorMessages);
  }

  const showTypingIndicator = isLoading && streamingBotId === null;
  const remainingChars = MAX_INPUT_LENGTH - input.length;

  return (
    <>
      <AnimatePresence>
        {isOpen ? (
          <motion.section
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 18, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 14, scale: 0.96 }
            }
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={`
              fixed z-50 flex flex-col overflow-hidden rounded-2xl border
              border-slate-200 bg-slate-50
              shadow-[0_24px_64px_-18px_rgba(10,0,128,0.32)]
              transition-[width,height] duration-200
              ${
              isMaximized
                ? `
                  inset-x-3 top-20 bottom-3
                  sm:inset-x-auto sm:top-24 sm:right-6 sm:bottom-6
                  sm:w-[min(620px,calc(100vw-3rem))]
                `
                : `
                  inset-x-3 bottom-3 max-h-[calc(100dvh-5.75rem)]
                  sm:inset-x-auto sm:right-6 sm:bottom-24
                  sm:h-[min(590px,calc(100dvh-7.5rem))]
                  sm:w-[min(410px,calc(100vw-3rem))]
                `
            }
            `}
            aria-label="Sarthak — Your SOIT Virtual Assistant"
          >
            {/* Header */}
            <header className="
              from-primary-dark via-primary to-primary-light flex shrink-0
              items-center justify-between border-b border-white/10
              bg-linear-to-r px-4 py-3 text-white
            ">
              <div className="flex min-w-0 items-center gap-3">
                <div className="
                  ring-secondary/70 relative flex size-10 shrink-0 items-center
                  justify-center rounded-full bg-white p-0.5 shadow-xs ring-2
                ">
                  <Image
                    src="/images/logo.jpg"
                    alt="SOIT RGPV Crest"
                    width={36}
                    height={36}
                    className="size-full rounded-full object-contain"
                  />
                  <span
                    className="
                      ring-primary absolute -right-0.5 -bottom-0.5 flex size-4
                      items-center justify-center rounded-full bg-emerald-500
                      ring-2
                    "
                    aria-hidden="true"
                  >
                    <Sparkles className="size-2.5 text-white" />
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="
                    font-poppins truncate text-sm font-bold tracking-tight
                    text-white
                  ">
                    Sarthak
                  </h2>
                  <p className="truncate text-[11px] font-medium text-white/80">
                    Your SOIT Virtual Assistant
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    className="
                      inline-flex size-8 items-center justify-center rounded-lg
                      text-white/85 transition-colors
                      hover:bg-white/15 hover:text-white
                      focus-visible:ring-2 focus-visible:ring-white/50
                      focus-visible:outline-none
                    "
                    aria-label="Reset conversation"
                    title="Reset conversation"
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => setIsMaximized((prev) => !prev)}
                  className="
                    hidden size-8 items-center justify-center rounded-lg
                    text-white/85 transition-colors
                    hover:bg-white/15 hover:text-white
                    focus-visible:ring-2 focus-visible:ring-white/50
                    focus-visible:outline-none
                    sm:inline-flex
                  "
                  aria-label={isMaximized ? "Restore chat size" : "Maximize chat"}
                  title={isMaximized ? "Restore size" : "Maximize"}
                >
                  {isMaximized ? (
                    <Minimize2 className="size-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="size-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="
                    inline-flex size-8 items-center justify-center rounded-lg
                    text-white/85 transition-colors
                    hover:bg-white/15 hover:text-white
                    focus-visible:ring-2 focus-visible:ring-white/50
                    focus-visible:outline-none
                  "
                  aria-label="Minimize chat"
                  title="Minimize"
                >
                  <Minus className="size-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleCloseChat}
                  className="
                    inline-flex size-8 items-center justify-center rounded-lg
                    text-white/85 transition-colors
                    hover:bg-white/15 hover:text-white
                    focus-visible:ring-2 focus-visible:ring-white/50
                    focus-visible:outline-none
                  "
                  aria-label="Close chat"
                  title="Close"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Body */}
            <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <div className="space-y-4">
                  <div className="
                    rounded-2xl border border-slate-200 bg-white p-4 shadow-xs
                  ">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="
                        bg-primary/8 text-primary inline-flex items-center gap-1
                        rounded-full px-2.5 py-0.5 text-[10px] font-semibold
                        tracking-wider uppercase
                      ">
                        <Sparkles className="text-accent size-3" aria-hidden="true" />
                        Official Assistant
                      </span>
                    </div>
                    <p className="
                      font-poppins text-sm/snug font-semibold text-slate-900
                    ">
                      Hello! I&apos;m Sarthak, your SOIT Virtual Assistant. I&apos;m here to help you explore SOIT RGPV and find the information you need.
                    </p>
                  </div>

                  <div>
                    <p className="
                      mb-2 px-1 text-[11px] font-semibold tracking-wider
                      text-slate-500 uppercase
                    ">
                      Explore Topics
                    </p>
                    <div className="
                      grid grid-cols-1 gap-2
                      sm:grid-cols-2
                    ">
                      {SUGGESTED_QUESTIONS.map(({ label, query, icon: Icon }) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => void sendPrompt(query)}
                          className="
                            group
                            hover:border-primary/40 hover:bg-primary/[0.03]
                            hover:text-primary
                            focus-visible:ring-primary/30
                            flex items-center gap-2.5 rounded-xl border
                            border-slate-200 bg-white px-3 py-2.5 text-left
                            text-xs font-medium text-slate-700 shadow-2xs
                            transition-all
                            hover:-translate-y-0.5 hover:shadow-xs
                            focus-visible:ring-2 focus-visible:outline-none
                          "
                        >
                          <span className="
                            bg-primary/8 text-primary
                            group-hover:bg-primary
                            flex size-7 shrink-0 items-center justify-center
                            rounded-lg transition-colors
                            group-hover:text-white
                          ">
                            <Icon className="size-3.5" aria-hidden="true" />
                          </span>
                          <span className="leading-snug">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((message, index) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isStreaming={streamingBotId === message.id}
                    canRegenerate={
                      index === messages.length - 1 &&
                      message.role === "bot" &&
                      !isLoading
                    }
                    onRegenerate={handleRegenerate}
                  />
                ))
              )}

              {showTypingIndicator ? (
                <div
                  className="flex items-end gap-2"
                  aria-live="polite"
                  aria-label="Sarthak is typing"
                >
                  <div className="
                    bg-primary mb-0.5 flex size-6 shrink-0 items-center
                    justify-center rounded-full text-white shadow-2xs
                  ">
                    <Sparkles className="text-secondary size-3" aria-hidden="true" />
                  </div>
                  <div className="
                    flex items-center gap-1.5 rounded-2xl rounded-bl-sm border
                    border-slate-200 bg-white px-4 py-3 shadow-xs
                  ">
                    <span className="
                      bg-primary/65 size-2 animate-bounce rounded-full
                      [animation-delay:-0.3s]
                    " />
                    <span className="
                      bg-primary/65 size-2 animate-bounce rounded-full
                      [animation-delay:-0.15s]
                    " />
                    <span className="
                      bg-primary/65 size-2 animate-bounce rounded-full
                    " />
                  </div>
                </div>
              ) : null}

              <div ref={endOfMessagesRef} />
            </div>

            {/* Input Footer */}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendPrompt(input);
              }}
              className="shrink-0 border-t border-slate-200 bg-white p-3"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  maxLength={MAX_INPUT_LENGTH}
                  onChange={(event) => handleInputChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendPrompt(input);
                    }
                  }}
                  placeholder="Ask Sarthak about SOIT RGPV..."
                  disabled={isLoading}
                  aria-label="Message Sarthak"
                  className="
                    focus:border-primary focus:ring-primary/20
                    max-h-27 min-h-11 flex-1 resize-none rounded-xl border
                    border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm
                    text-slate-800 transition outline-none
                    focus:bg-white focus:ring-2
                    disabled:cursor-not-allowed disabled:opacity-60
                  "
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim() || remainingChars < 0}
                  className="
                    bg-primary
                    hover:bg-primary-light
                    focus-visible:ring-primary/40
                    inline-flex size-11 shrink-0 items-center justify-center
                    rounded-xl text-white shadow-xs transition-colors
                    focus-visible:ring-2 focus-visible:outline-none
                    disabled:cursor-not-allowed disabled:bg-slate-300
                  "
                  aria-label="Send message"
                >
                  <SendHorizontal className="size-4.5" aria-hidden="true" />
                </button>
              </div>
              <div className="
                mt-1.5 flex items-center justify-between px-1 text-[10px]
                text-slate-400
              ">
                <span>Enter to send · Shift+Enter for new line</span>
                <span className={remainingChars < 100 ? `
                  font-semibold text-amber-600
                ` : ""}>
                  {input.length}/{MAX_INPUT_LENGTH}
                </span>
              </div>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* Floating Launcher (hidden on mobile while chat is open so it never overlaps input) */}
      <div
        className={`
          group fixed right-3 bottom-20 z-50
          sm:right-6 sm:bottom-24
          ${
          isOpen ? `
            hidden
            sm:block
          ` : "block"
        }
          ${isMaximized && isOpen ? "sm:hidden" : ""}
        `}
      >
        {!isOpen && !shouldReduceMotion ? (
          <span
            className="
              bg-primary/25 pointer-events-none absolute inset-0 animate-ping
              rounded-full
            "
            aria-hidden="true"
          />
        ) : null}

        {/* Accessible Hover Tooltip */}
        {!isOpen ? (
          <span
            role="tooltip"
            className="
              font-poppins text-primary pointer-events-none absolute top-1/2
              right-16 hidden -translate-y-1/2 rounded-xl border
              border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold
              whitespace-nowrap opacity-0 shadow-md transition-opacity
              duration-200
              group-focus-within:opacity-100
              group-hover:opacity-100
              sm:block
            "
          >
            Ask Sarthak
          </span>
        ) : null}

        <motion.button
          type="button"
          whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
          onClick={() => setIsOpen((prev) => !prev)}
          title={isOpen ? "Close Sarthak" : "Ask Sarthak"}
          aria-label={isOpen ? "Close Sarthak" : "Ask Sarthak"}
          className="
            bg-primary
            hover:bg-primary-light
            focus-visible:ring-primary/30
            relative inline-flex size-14 items-center justify-center
            rounded-full text-white
            shadow-[0_14px_32px_-12px_rgba(10,0,128,0.65)] ring-2 ring-white
            transition-colors
            focus-visible:ring-4 focus-visible:outline-none
          "
        >
          {isOpen ? (
            <X className="size-6" aria-hidden="true" />
          ) : (
            <MessageSquareText className="size-6" aria-hidden="true" />
          )}
        </motion.button>
      </div>
    </>
  );
}
