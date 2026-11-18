export function QuestionText({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/g).map((part, index) => {
    if (index % 2 === 0) return part;

    const code = part.slice(1, -1);
    const isStatement = /^(SELECT|INSERT|UPDATE|DELETE)\b[\s\S]*;$/i.test(code);
    return (
      <code
        key={index}
        className={
          isStatement
            ? "my-3 block rounded-control bg-code px-4 py-3 font-mono text-[0.9em] leading-relaxed break-words whitespace-pre-wrap text-code-ink"
            : "rounded-sm bg-surface-muted px-1 py-0.5 font-mono text-[0.88em] break-words text-ink"
        }
      >
        {code}
      </code>
    );
  });
}
