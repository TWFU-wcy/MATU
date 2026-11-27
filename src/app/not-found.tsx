import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <EmptyState
            title="没有找到这个页面"
            description="你可以返回首页，或直接从 14 大计算机领域中定制专属学习路线。"
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link href="/" prefetch={false} className={buttonClass({ size: "md" })}>
                  返回首页
                </Link>
                <Link href="/setup" prefetch={false} className={buttonClass({ variant: "secondary", size: "md" })}>
                  定制学习路线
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
