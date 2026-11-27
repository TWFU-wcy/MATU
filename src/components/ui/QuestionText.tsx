"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { parseQuestionSegments } from "@/lib/domain-logic";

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
        aria-label={copied ? "已复制代码" : "复制代码"}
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
 * 渲染题面与导师回复中的围栏代码块、行内反引号代码与加粗文本。
 */
export function QuestionText({ text }: { text: string }) {
  const segments = parseQuestionSegments(text);

  return segments.map((segment, index) => {
    if (segment.type === "code-block") {
      return <SqlCodeBlock key={index} code={segment.content} />;
    }
    if (segment.type === "inline-code") {
      return (
        <code
          key={index}
          className="rounded-sm border border-line/75 bg-surface px-1.5 py-0.5 font-mono text-[0.88em] break-words text-brand-ink"
        >
          {segment.content}
        </code>
      );
    }
    if (segment.type === "bold") {
      return (
        <strong key={index} className="font-semibold text-ink">
          {segment.content}
        </strong>
      );
    }
    return segment.content;
  });
}
