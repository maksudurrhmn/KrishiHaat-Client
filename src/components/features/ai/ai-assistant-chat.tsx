"use client";

import { Button } from "@/components/ui";
import { AuthTokenError, getJwtCredential, invalidateJwtGeneration } from "@/lib/auth/token";
import { getErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { AlertCircle, Bot, Loader2, Send, Trash2, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

type Msg = { id: string; role: "user" | "assistant"; text: string };

const SUGGESTIONS = [
  "What crops grow well in Rajshahi during summer?",
  "How does KrishiHaat's pre-order harvest work?",
  "Give basic tomato cultivation tips for Bangladesh.",
  "Which vegetables are suitable for the winter season?",
];

const AI_STREAM_ENDPOINT = "/api/ai/ask/stream";

function getApiBaseUrl() {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }
  return baseUrl.replace(/\/+$/, "");
}

async function readErrorMessage(response: Response) {
  const text = await response.text();
  if (!text) return `Request failed with status ${response.status}`;

  try {
    const data = JSON.parse(text) as { message?: string };
    return data.message || `Request failed with status ${response.status}`;
  } catch {
    return text || `Request failed with status ${response.status}`;
  }
}

async function openAIStream(question: string) {
  const url = `${getApiBaseUrl()}${AI_STREAM_ENDPOINT}`;
  let credential = await getJwtCredential();

  const makeRequest = (token: string) =>
    fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question }),
    });

  let response = await makeRequest(credential.token);

  if (response.status === 401) {
    await response.body?.cancel().catch(() => undefined);
    invalidateJwtGeneration(credential.generation);
    credential = await getJwtCredential();
    response = await makeRequest(credential.token);
  }

  if (!response.ok || !response.body) {
    const message = await readErrorMessage(response);
    throw new Error(message);
  }

  return response;
}

async function consumeSSE(
  response: Response,
  onText: (text: string) => void,
) {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let sawDone = false;
  let sawText = false;

  const handleEvent = (block: string) => {
    const lines = block.split(/\r?\n/);
    let event = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
    }

    if (dataLines.length === 0) return;
    const raw = dataLines.join("\n");

    if (event === "text") {
      const data = JSON.parse(raw) as { text?: string };
      if (typeof data.text === "string" && data.text) {
        sawText = true;
        onText(data.text);
      }
      return;
    }

    if (event === "error") {
      const data = JSON.parse(raw) as { message?: string };
      throw new Error(data.message || "Unable to generate an AI response. Please try again.");
    }

    if (event === "done") {
      sawDone = true;
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);
      if (block) handleEvent(block);
      if (sawDone) {
        await reader.cancel().catch(() => undefined);
        return sawText;
      }
      boundary = buffer.indexOf("\n\n");
    }

    if (done) break;
  }

  const tail = buffer.trim();
  if (tail) handleEvent(tail);

  if (!sawDone) {
    if (sawText) {
      throw new Error("The response was interrupted. Please try asking again.");
    }
    throw new Error("The assistant returned an empty response.");
  }

  return sawText;
}

export function AIAssistantChat() {
  const { isAuthenticated, isAuthPending } = useAuth();
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  const scrollToEnd = () => {
    queueMicrotask(() =>
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
    );
  };

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || inFlight.current) return;
    if (!isAuthenticated) {
      router.push(`/login?callbackURL=${encodeURIComponent("/ai-assistant")}`);
      return;
    }

    const assistantId = crypto.randomUUID();
    inFlight.current = true;
    setLoading(true);
    setError(null);
    setQuestion("");
    setMessages((m) => [
      ...m,
      { id: crypto.randomUUID(), role: "user", text: q },
      { id: assistantId, role: "assistant", text: "" },
    ]);
    scrollToEnd();

    try {
      const response = await openAIStream(q);
      const sawText = await consumeSSE(response, (chunk) => {
        setMessages((m) =>
          m.map((msg) =>
            msg.id === assistantId ? { ...msg, text: msg.text + chunk } : msg,
          ),
        );
      });

      if (!sawText) {
        throw new Error("The assistant returned an empty response.");
      }

      scrollToEnd();
    } catch (e) {
      setMessages((m) =>
        m.filter((msg) => !(msg.id === assistantId && msg.text.length === 0)),
      );
      if (e instanceof AuthTokenError) {
        setError("Your session expired. Please sign in again to continue.");
        router.push(`/login?callbackURL=${encodeURIComponent("/ai-assistant")}`);
      } else {
        setError(getErrorMessage(e, "Could not get an AI response. Please try again."));
      }
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(question);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="rounded-2xl border border-border-subtle bg-surface p-5">
        <h2 className="text-sm font-semibold text-text-main">Try asking</h2>
        <p className="mt-1 text-xs text-text-muted">Questions are sent one at a time. The assistant does not use past messages as context.</p>
        <div className="mt-4 flex flex-col gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void ask(s)}
              disabled={loading || isAuthPending}
              className="rounded-xl border border-border-subtle bg-background px-3 py-2.5 text-left text-sm text-text-main hover:bg-surface-hover disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mt-5 border-t border-border-subtle pt-4">
          <Button variant="ghost" size="sm" onClick={() => { setMessages([]); setError(null); }} leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />} disabled={messages.length === 0 && !error}>
            Clear chat
          </Button>
        </div>
        {!isAuthPending && !isAuthenticated && (
          <p className="mt-4 rounded-xl bg-accent-light p-3 text-xs text-accent">
            You can browse this page as a guest. Sign in to send a question.
          </p>
        )}
      </aside>

      <section className="flex min-h-[28rem] flex-col rounded-2xl border border-border-subtle bg-surface">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 && !loading && (
            <div className="flex h-full min-h-[16rem] flex-col items-center justify-center text-center text-sm text-text-muted">
              <Bot className="mb-3 h-8 w-8 text-accent" aria-hidden="true" />
              <p className="max-w-sm">Ask a farming or KrishiHaat question. The assistant gives general guidance for Bangladesh&apos;s agricultural context.</p>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-light text-accent">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-background text-text-main border border-border-subtle"}`}>
                {m.text}
              </div>
              {m.role === "user" && (
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-hover text-text-muted">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-sm text-text-muted" role="status" aria-live="polite">
              <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
              Generating response...
            </div>
          )}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={onSubmit} className="border-t border-border-subtle p-4">
          <label htmlFor="ai-question" className="sr-only">Ask a farming question</label>
          <div className="flex gap-2">
            <textarea
              id="ai-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={isAuthenticated ? "Ask about crops, seasons, or how KrishiHaat works..." : "Sign in to ask a question..."}
              rows={2}
              maxLength={1000}
              disabled={loading}
              className="min-h-[3rem] flex-1 resize-y rounded-xl border border-border-subtle bg-background px-3.5 py-2.5 text-sm text-text-main placeholder:text-text-muted focus:border-primary focus:outline-hidden focus:ring-1 focus:ring-primary disabled:opacity-60"
            />
            <Button type="submit" variant="primary" size="md" isLoading={loading} disabled={loading || question.trim().length < 3} aria-label="Send question" className="self-end">
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          <p className="mt-2 text-xs text-text-muted">
            General guidance only. For serious crop disease or pesticide decisions, consult a qualified agricultural officer. Responses may be inaccurate.
          </p>
        </form>
      </section>
    </div>
  );
}
