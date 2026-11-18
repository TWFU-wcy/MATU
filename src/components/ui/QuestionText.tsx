"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

const SQL_BLOCK_PATTERN = /^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH|BEGIN)\b[\s\S]*;?$/i;

function SqlCodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* 剪贴板权限受限时静默降级 */
    }
  };

  return (
    <span className="group/code relative my-3 block overflow-hidden rounded-control border border-code-line bg-code text-code-ink">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "已复制 SQL" : "复制 SQL"}
        className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-chip border border-white/15 bg-white/5 px-2 py-1 font-sans text-[11px] font-medium text-code-ink/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:opacity-100"
      >
        {copied ? (
          <>
            <Check aria-hidden="true" className="matu-pop size-3 text-success" />
            <span>已复制</span>
          </>
        ) : (
          <>
            <Copy aria-hidden="true" className="size-3" />
            <span>复制</span>
          </>
        )}
      </button>
      <code className="block px-4 py-3 pr-18 font-mono text-[0.9em] leading-relaxed break-words whitespace-pre-wrap">
        {code}
      </code>
    </span>
  );
}

/**
 * 解析题面与对话消息中的围栏代码块（```sql ... ```）和行内反引号代码。
 */
export function QuestionText({ text }: { text: string }) {
  const segments = text.split(/(```[\s\S]*?```|`[^`]+`)/g);

  return segments.map((part, index) => {
    if (!part) return null;

    if (part.startsWith("```") && part.endsWith("```") && part.length >= 6) {
      const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\r?\n/, "").trim();
      return <SqlCodeBlock key={index} code={inner} />;
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      const code = part.slice(1, -1);
      const isStatement =
        (code.includes("\n") || code.trimEnd().endsWith(";")) &&
        SQL_BLOCK_PATTERN.test(code.trim());
      if (isStatement) {
        return <SqlCodeBlock key={index} code={code} />;
      }
      return (
        <code
          key={index}
          className="rounded-sm bg-surface-muted px-1 py-0.5 font-mono text-[0.88em] break-words text-ink"
        >
          {code}
        </code>
      );
    }

    return part;
  });
}
