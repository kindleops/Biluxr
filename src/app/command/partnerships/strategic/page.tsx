import { PortfolioView } from "@/components/command/partnerships/portfolio-view";
import { TIER_DESCRIPTION } from "@/lib/domain/commercial";

export const metadata = { title: "Strategic accounts" };

export default function StrategicPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <PortfolioView
      title="Strategic accounts"
      searchParams={searchParams}
      fixed={{ tier: "strategic" }}
      show={["division", "stage", "kind"]}
      showKind
      intro={
        <>
          {TIER_DESCRIPTION.strategic} Tier describes the depth Biluxr is aiming for; the stage
          records how far the relationship has actually come. The two move independently.
        </>
      }
      empty={{
        title: "No strategic accounts yet.",
        body: "Strategic is earned: set the tier on a relationship once the depth is real or intended.",
      }}
    />
  );
}
