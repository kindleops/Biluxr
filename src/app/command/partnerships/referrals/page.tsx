import Link from "next/link";
import { setIntroductionStatusAction } from "@/app/command/commercial-actions";
import { Panel } from "@/components/command/page";
import { PortfolioView } from "@/components/command/partnerships/portfolio-view";
import { ActionForm } from "@/components/ui/action-form";
import { Select } from "@/components/ui/field";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import { INTRODUCTION_STATUSES } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Referral relationships" };

const STATUS_LABEL: Record<(typeof INTRODUCTION_STATUSES)[number], string> = {
  introduced: "Introduced",
  applied: "Applied",
  approved: "Approved",
  member: "Became a member",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

export default async function ReferralsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const identity = await requireStaff();
  const intros = await (await commercialOps(identity)).introductions();
  return (
    <PortfolioView
      title="Referral relationships"
      searchParams={searchParams}
      fixed={{ kind: "referral" }}
      show={["division", "stage", "tier"]}
      intro={
        <>
          Brokerages, developments, advisors and clubs whose clients may value Biluxr. These are
          introduction relationships, not affiliate links: Biluxr records who made an introduction
          and what became of it, never anything about the person&rsquo;s finances. Compensation is
          due only under a signed referral agreement, and counsel should confirm any
          profession&rsquo;s rules before one is offered.
        </>
      }
      empty={{ title: "No referral relationships yet." }}
      aside={
        <Panel title="Introductions" className="mb-6">
          {intros.length === 0 ? (
            <p className="text-body-sm text-bone-500">
              No introductions recorded. Record one from the referral relationship&rsquo;s page.
            </p>
          ) : (
            <ul className="grid gap-3">
              {intros.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link
                      href={`/command/partnerships/${i.prospectId}`}
                      className="text-body-sm text-bone-100 hover:underline"
                    >
                      {i.organization}
                    </Link>
                    <p className="text-caption text-bone-500">
                      {formatDate(i.introducedOn)}
                      {i.note ? ` · ${i.note}` : ""}
                      {i.compensationDue ? " · compensation due under the referral agreement" : ""}
                    </p>
                  </div>
                  <ActionForm
                    action={setIntroductionStatusAction}
                    hidden={{ introductionId: i.id, prospectId: i.prospectId }}
                    submit="Update"
                    variant="ghost"
                    inline
                  >
                    <Select
                      name="status"
                      dense
                      defaultValue={i.status}
                      aria-label={`Status of the introduction from ${i.organization}`}
                    >
                      {INTRODUCTION_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </option>
                      ))}
                    </Select>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      }
    />
  );
}
