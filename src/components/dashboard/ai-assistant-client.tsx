"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  Copy,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import type { DateRange } from "@/types";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  provider?: string;
  streaming?: boolean;
}

const SUGGESTED_PROMPTS = [
  "Which accounts are at highest risk of churning and what should we do?",
  "Break down MRR by plan tier and highlight top Enterprise customers.",
  "Draft an executive board update summarizing our acquisition channels.",
  "Give me a prioritized revenue action plan for this reporting window.",
];

export function AiAssistantClient({ userInitials }: { userInitials: string }) {
  const [range, setRange] = React.useState<DateRange>("30d");
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState("");
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [providerLabel, setProviderLabel] = React.useState("Adaptive AI Engine");
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const endRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(promptText: string, baseHistory: Message[] = messages) {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    setNotice(null);
    setInput("");

    const userMsg: Message = {
      id: `u_${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `a_${Date.now()}`;
    const assistantPlaceholder: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      streaming: true,
    };

    const nextHistory = [...baseHistory, userMsg];
    setMessages([...nextHistory, assistantPlaceholder]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          range,
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error || `AI request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let activeEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) {
            activeEvent = "message";
            continue;
          }
          if (line.startsWith("event:")) {
            activeEvent = line.slice(6).trim();
            continue;
          }
          if (line.startsWith("data:")) {
            try {
              const payload = JSON.parse(line.slice(5).trim()) as {
                content?: string;
                label?: string;
                message?: string;
              };
              if (activeEvent === "meta" && payload.label) {
                setProviderLabel(payload.label);
              } else if (activeEvent === "notice" && payload.message) {
                setNotice(payload.message);
                if (payload.label) setProviderLabel(payload.label);
              } else if (activeEvent === "token" && payload.content) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: m.content + payload.content } : m
                  )
                );
              } else if (activeEvent === "done" && payload.label) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, streaming: false, provider: payload.label }
                      : m
                  )
                );
              }
            } catch {
              // Skip malformed chunk
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(err instanceof Error ? err.message : "Failed to stream response.");
      }
    } finally {
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m))
      );
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setIsStreaming(false);
  }

  function handleCopy(id: string, content: string) {
    void navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function handleRegenerate() {
    const lastUserIdx = [...messages].map((m) => m.role).lastIndexOf("user");
    if (lastUserIdx === -1) return;
    const lastUser = messages[lastUserIdx];
    const prior = messages.slice(0, lastUserIdx);
    void sendMessage(lastUser.content, prior);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  }

  return (
    <div className="flex flex-col gap-5 h-[calc(100vh-8.5rem)] min-h-[560px]">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between shrink-0">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">AI Revenue Copilot</h1>
            <Badge variant="default" className="gap-1">
              <Sparkles className="h-3 w-3" />
              {providerLabel}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time SSE streaming grounded in your live customers, MRR, and cohort metrics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Context reporting range"
            value={range}
            onChange={(e) => setRange(e.target.value as DateRange)}
            className="h-9 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="7d">Context: Last 7 Days</option>
            <option value="30d">Context: Last 30 Days</option>
            <option value="90d">Context: Last 90 Days</option>
            <option value="12m">Context: Last 12 Months</option>
          </select>

          {messages.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                handleStop();
                setMessages([]);
                setError(null);
                setNotice(null);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 shrink-0">
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 shrink-0"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Chat Viewport */}
      <Card className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center py-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-semibold">Ask anything about your SaaS business</h2>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                I analyze your live workspace records to surface churn risks, plan expansion
                opportunities, and executive summaries.
              </p>

              <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-border bg-muted/40 p-3.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent/50 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "border border-border bg-muted/40 text-foreground rounded-tl-sm"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  ) : (
                    <>
                      <SafeMarkdown content={msg.content || "Analyzing live metrics..."} />
                      {msg.streaming && (
                        <span
                          aria-label="Streaming response"
                          className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-primary align-middle"
                        />
                      )}
                      {!msg.streaming && msg.content && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-500" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleRegenerate}
                            className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Regenerate
                          </button>
                          {msg.provider && <span className="ml-auto">{msg.provider}</span>}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-secondary-foreground">
                    {userInitials}
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <div className="border-t border-border bg-card p-3 sm:p-4 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-end gap-2"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="Ask about MRR, churn risks, top customers, or request a board summary..."
              aria-label="Prompt input"
              className="min-h-[42px] max-h-32 resize-none"
              disabled={isStreaming}
            />
            {isStreaming ? (
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={handleStop}
                aria-label="Stop streaming"
                className="h-[42px] w-[42px] shrink-0"
              >
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim()}
                aria-label="Send message"
                className="h-[42px] w-[42px] shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </form>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Press Enter to send, Shift+Enter for newline. Answers are strictly grounded in live
            workspace telemetry.
          </p>
        </div>
      </Card>
    </div>
  );
}
