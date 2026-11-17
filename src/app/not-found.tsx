import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
      <EmptyState
        title="没有找到这个页面"
        description="该路径不属于首版代码范围。你可以回到首页，或直接进入最近的学习节点。"
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link href="/" className={buttonClass({ size: "md" })}>
              返回首页
            </Link>
            <Link href="/courses" className={buttonClass({ variant: "secondary", size: "md" })}>
              查看课程路线
            </Link>
          </div>
        }
      />
    </div>
  );
}
