"use client";

import { usePathname } from "next/navigation";

export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <div key={pathname} className={className ? `matu-page-enter ${className}` : "matu-page-enter"}>
      {children}
    </div>
  );
}
