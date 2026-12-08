import Link from "next/link";
import { CommandPage } from "@/components/command/page";
import { ProspectForm } from "@/components/command/prospect-form";
import { requireStaff } from "@/lib/auth/session";
import { publicRepository } from "@/lib/data";

export const metadata = { title: "New prospect" };

export default async function NewProspectPage() {
  await requireStaff();
  const pub = await publicRepository();
  const [markets, categories] = pub
    ? await Promise.all([pub.listMarkets(), pub.listCategories()])
    : [[], []];
  return (
    <CommandPage
      eyebrow={
        <Link href="/command/partnerships" className="hover:text-bone-200">
          ← Partnerships
        </Link>
      }
      title="Add a prospect"
    >
      <ProspectForm markets={markets} categories={categories} />
    </CommandPage>
  );
}
