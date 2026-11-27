import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PageTransition } from "@/components/ui/PageTransition";
import { ScrollEdgeButtons } from "@/components/ui/ScrollEdgeButtons";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main" tabIndex={-1} className="relative z-10 flex-1 outline-none">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
      <ScrollEdgeButtons />
    </>
  );
}
