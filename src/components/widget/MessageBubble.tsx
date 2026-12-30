"use client";

import type { ReactNode } from "react";
import { ThumbsDown, ThumbsUp } from "@phosphor-icons/react";
import { SourceChips } from "./SourceChips";
import type { ChatMessage } from "./types";

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter((part) => part.length > 0);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-bold-${index}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-text-${index}`}>{part}</span>;
  });
}

function renderMessageContent(content: string): ReactNode {
  const lines = content.split("\n");
  return lines.map((line, index) => {
    const bulletMatch = line.match(/^\s*[-*]\s+(.*)$/);
    if (bulletMatch) {
      return (
        <div key={`line-${index}`} className="flex gap-1.5">
          <span aria-hidden="true" className="shrink-0">
            •
          </span>
          <span>{renderInline(bulletMatch[1], `line-${index}`)}</span>
        </div>
      );
    }
    return (
      <div key={`line-${index}`} className={line.trim() === "" ? "h-2" : undefined}>
        {renderInline(line, `line-${index}`)}
      </div>
    );
  });
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export type MessageBubbleProps = {
  message: ChatMessage;
  onFeedback?: (messageId: string, value: "up" | "down") => void;
  feedbackSaving?: boolean;
};

export function MessageBubble({ message, onFeedback, feedbackSaving = false }: MessageBubbleProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex flex-col items-end gap-1">
        <div
          className="max-w-[85%] px-3.5 py-2.5 text-[15px] leading-relaxed"
          style={{
            backgroundColor: "var(--widget-bubble-user-bg)",
            color: "var(--widget-bubble-user-text)",
            borderRadius: "16px 16px 4px 16px",
          }}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <span className="pr-1 text-[12px] text-ink-muted tabular-nums">
          {formatTime(message.createdAt)}
        </span>
      </div>
    );
  }

  const isPendingEmpty = Boolean(message.pending) && message.content.length === 0;

  return (
    <div className="flex flex-col items-start gap-1">
      <div
        className="max-w-[88%] px-3.5 py-2.5 text-[15px] leading-relaxed"
        style={{
          backgroundColor: "var(--widget-bubble-bot-bg)",
          color: "var(--widget-bubble-bot-text)",
          borderRadius: "16px 16px 16px 4px",
        }}
      >
        {isPendingEmpty ? (
          <span className="flex items-center gap-1 py-0.5" role="status" aria-label="Bot sedang mengetik">
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />
          </span>
        ) : (
          <div className="break-words">
            {renderMessageContent(message.content)}
            {message.pending ? (
              <span className="ml-1 inline-flex items-center gap-1 align-middle" aria-hidden="true">
                <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />
                <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />
                <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />
              </span>
            ) : null}
          </div>
        )}
      </div>

      {!message.pending ? <SourceChips sources={message.sources} /> : null}

      {!message.pending && message.messageId && onFeedback ? (
        <div className="mt-0.5 flex items-center gap-1.5">
          <span className="mr-1 text-[12px] text-ink-muted tabular-nums">
            {formatTime(message.createdAt)}
          </span>
          <button
            type="button"
            onClick={() => onFeedback(message.messageId as string, "up")}
            disabled={feedbackSaving}
            aria-label="Jawaban terbantu"
            aria-pressed={message.feedback === "up"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink-secondary transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50 sm:h-9 sm:w-9"
            style={
              message.feedback === "up"
                ? {
                    backgroundColor: "var(--widget-accent)",
                    color: "var(--widget-accent-text)",
                    borderColor: "var(--widget-accent)",
                  }
                : undefined
            }
          >
            <ThumbsUp
              size={16}
              weight={message.feedback === "up" ? "fill" : "regular"}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => onFeedback(message.messageId as string, "down")}
            disabled={feedbackSaving}
            aria-label="Jawaban kurang tepat"
            aria-pressed={message.feedback === "down"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink-secondary transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50 sm:h-9 sm:w-9"
            style={
              message.feedback === "down"
                ? {
                    backgroundColor: "var(--widget-accent)",
                    color: "var(--widget-accent-text)",
                    borderColor: "var(--widget-accent)",
                  }
                : undefined
            }
          >
            <ThumbsDown
              size={16}
              weight={message.feedback === "down" ? "fill" : "regular"}
              aria-hidden="true"
            />
          </button>
        </div>
      ) : null}

      {!message.pending && !message.messageId ? (
        <span className="pl-1 text-[12px] text-ink-muted tabular-nums">
          {formatTime(message.createdAt)}
        </span>
      ) : null}
    </div>
  );
}

export default MessageBubble;
