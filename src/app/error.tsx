"use client";

import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { T } from "@/components/ui/T";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <EmptyState
        title={<T zh="页面渲染出现异常" en="This page failed to render" />}
        description={
          <T
            zh="这是首版原型的兜底错误页。你可以重试一次；若持续出现，请回到首页并切换页面重新进入。"
            en="This is the prototype's fallback error page. Try again; if it keeps happening, return home and re-enter the page."
          />
        }
        action={
          <button type="button" onClick={reset} className={buttonClass({ size: "md" })}>
            <T zh="重试" en="Retry" />
          </button>
        }
      />
    </div>
  );
}