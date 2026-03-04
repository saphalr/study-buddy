"use client";

import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Message } from "@/lib/api";
import { User, Bot } from "lucide-react";

interface ChatMessageProps {
  message: Message;
  isNew?: boolean;
}

const MarkdownComponents = {
  h1: ({ ...props }) => (
    <h1 className="text-xl font-semibold mt-6 mb-2" {...props} />
  ),
  h2: ({ ...props }) => (
    <h2 className="text-lg font-semibold mt-4 mb-2" {...props} />
  ),
  h3: ({ ...props }) => (
    <h3 className="text-base font-medium mt-4 mb-2" {...props} />
  ),
  p: ({ ...props }) => <p className="mb-4 last:mb-0 leading-7" {...props} />,
  ul: ({ ...props }) => (
    <ul className="mb-4 list-disc pl-4 space-y-1" {...props} />
  ),
  ol: ({ ...props }) => (
    <ol className="mb-4 list-decimal pl-4 space-y-1" {...props} />
  ),
  li: ({ ...props }) => <li className="" {...props} />,
  code: ({ className, children, ...props }: any) => {
    const isInline = !className;
    if (isInline) {
      return (
        <code
          className="px-1 py-0.5 rounded bg-muted font-mono text-sm"
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code
        className={`${className} block bg-muted p-4 rounded-lg overflow-x-auto font-mono text-sm my-4`}
        {...props}
      >
        {children}
      </code>
    );
  },
  pre: ({ children, ...props }: any) => (
    <pre className="not-prose" {...props}>
      {children}
    </pre>
  ),
  blockquote: ({ ...props }) => (
    <blockquote
      className="border-l-2 border-primary/20 pl-4 italic my-4"
      {...props}
    />
  ),
  a: ({ ...props }) => (
    <a
      className="text-primary underline underline-offset-4 hover:opacity-80"
      {...props}
    />
  ),
};

// Streaming text animation hook
function useStreamingText(text: string, isNew: boolean, speed: number = 15) {
  const [displayedText, setDisplayedText] = useState(isNew ? "" : text);
  const [isStreaming, setIsStreaming] = useState(isNew);

  useEffect(() => {
    if (!isNew) {
      setDisplayedText(text);
      setIsStreaming(false);
      return;
    }

    setDisplayedText("");
    setIsStreaming(true);
    let index = 0;

    const interval = setInterval(() => {
      if (index < text.length) {
        // Add multiple characters at once for faster streaming
        const charsToAdd = Math.min(3, text.length - index);
        setDisplayedText(text.slice(0, index + charsToAdd));
        index += charsToAdd;
      } else {
        setIsStreaming(false);
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, isNew, speed]);

  return { displayedText, isStreaming };
}

export default function ChatMessage({
  message,
  isNew = false,
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const { displayedText, isStreaming } = useStreamingText(
    message.content,
    isNew && !isUser,
    12
  );

  return (
    <div
      className={`flex gap-4 ${isUser ? "flex-row-reverse" : "flex-row"} mb-8`}
    >
      <div
        className={`
        w-8 h-8 rounded-full flex items-center justify-center shrink-0
        ${
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-secondary text-secondary-foreground"
        }
      `}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>

      <div
        className={`flex-1 max-w-[85%] ${isUser ? "text-right" : "text-left"}`}
      >
        <div
          className={`
          inline-block text-sm
          ${
            isUser
              ? "bg-primary text-primary-foreground px-4 py-2.5 rounded-2xl rounded-tr-sm"
              : "text-foreground"
          }
        `}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-neutral dark:prose-invert max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={MarkdownComponents}
              >
                {displayedText}
              </ReactMarkdown>
              {isStreaming && (
                <span className="inline-block w-2 h-4 bg-primary/70 animate-pulse ml-0.5" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
