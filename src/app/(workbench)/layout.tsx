import { Navbar } from "@/components/Navbar";

export default function WorkbenchLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}
