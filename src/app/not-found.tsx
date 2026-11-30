import Link from "next/link";
import { Footer } from "@/components/Footer";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { T } from "@/components/ui/T";

export default function NotFound() {
  return (
    <>
      <main id="main" tabIndex={-1} className="relative z-10 flex-1 outline-none">
        <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <EmptyState
            title={<T zh="没有找到这个页面" en="Page not found" />}
            description={
              <T
                zh="你可以返回首页，或直接从 14 大计算机领域中定制专属学习路线。"
                en="Head back home, or build a custom learning path from 14 computer-science domains."
              />
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link href="/" prefetch={false} className={buttonClass({ size: "md" })}>
                  <T zh="返回首页" en="Back home" />
                </Link>
                <Link href="/setup" prefetch={false} className={buttonClass({ variant: "secondary", size: "md" })}>
                  <T zh="定制学习路线" en="Customize path" />
                </Link>
              </div>
            }
          />
        </div>
      </main>
      <Footer />
    </>
  );
}