import Link from "next/link";
import { PortfolioView } from "@/components/command/partnerships/portfolio-view";

export const metadata = { title: "Distribution networks" };

export default function DistributionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <PortfolioView
      title="Distribution networks"
      searchParams={searchParams}
      fixed={{ kind: "distribution" }}
      show={["division", "stage", "tier"]}
      intro={
        <>
          Host agencies, consortia and booking platforms that would give Biluxr access to inventory
          and advisor benefits. Their terms are recorded as researched; anything not published reads
          &ldquo;Requires direct discussion&rdquo; until someone has the conversation.{" "}
          <Link
            href="/command/partnerships/distribution/fora"
            className="underline underline-offset-4"
          >
            Evaluate Fora&rsquo;s reply
          </Link>
          .
        </>
      }
      empty={{
        title: "No distribution programmes yet.",
        body: "Import the research, or add a programme by hand.",
      }}
    />
  );
}
