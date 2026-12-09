import { PortfolioView } from "@/components/command/partnerships/portfolio-view";

export const metadata = { title: "Opportunities" };

export default function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <PortfolioView
      title="Opportunities"
      searchParams={searchParams}
      showKind
      intro={
        <>
          Every relationship Biluxr is researching or pursuing, ranked by the weighted score. A
          relationship listed here is a prospect, not a partner: nothing is shown to members until
          an agreement is signed and a benefit is active.
        </>
      }
      empty={{ title: "Nothing matches.", body: "Clear the filters, or add a relationship." }}
    />
  );
}
