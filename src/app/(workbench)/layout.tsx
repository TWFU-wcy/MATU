import { Navbar } from "@/components/Navbar";
import { PageTransition } from "@/components/ui/PageTransition";

export default function WorkbenchLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        <PageTransition className="h-full">{children}</PageTransition>
      </main>
    </>
  );
}
