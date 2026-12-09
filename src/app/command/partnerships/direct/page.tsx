import { PortfolioView } from "@/components/command/partnerships/portfolio-view";

export const metadata = { title: "Direct providers" };

export default function DirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <PortfolioView
      title="Direct providers"
      searchParams={searchParams}
      fixed={{ kind: "supplier" }}
      show={["division", "stage", "tier"]}
      intro={
        <>
          Hotels, operators, villas, chauffeurs, restaurants and experiences Biluxr would work with
          directly. A supplier becomes active only once it has a signed agreement, an approved
          provider record and a passed test request.
        </>
      }
      empty={{ title: "No direct providers match." }}
    />
  );
}
