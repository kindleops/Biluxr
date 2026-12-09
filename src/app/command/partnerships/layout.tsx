import type { ReactNode } from "react";
import { PartnershipSectionNav } from "@/components/command/partnerships/section-nav";

export default function PartnershipsLayout({ children }: { children: ReactNode }) {
  return (
    <div>
      <div className="px-4 pt-4 sm:px-8">
        <PartnershipSectionNav />
      </div>
      {children}
    </div>
  );
}
