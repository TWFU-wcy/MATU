"use client";

import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <EmptyState
        title="页面渲染出现异常"
        description="这是首版原型的兜底错误页。你可以重试一次；若持续出现，请回到首页并切换页面重新进入。"
        action={
          <button type="button" onClick={reset} className={buttonClass({ size: "md" })}>
            重试
          </button>
        }
      />
    </div>
  );
}
