import { Check, Minus } from "lucide-react";
import { useTranslations } from "next-intl";
import { buildComparison, type PlanView } from "@/features/plans/pricing";

function Cell({ included, value }: { included: boolean; value?: string }) {
  const t = useTranslations("Plans");
  if (included && value) return <span className="font-medium">{value}</span>;
  return included ? (
    <>
      <Check aria-hidden="true" className="inline size-5 text-brand-text" />
      <span className="sr-only">{t("included")}</span>
    </>
  ) : (
    <>
      <Minus aria-hidden="true" className="inline size-5 text-muted-foreground" />
      <span className="sr-only">{t("notIncluded")}</span>
    </>
  );
}

/**
 * Feature-by-plan comparison: a real table on wide screens, one block per
 * feature on phones (no horizontal scrolling at 320px).
 */
export function PlanComparison({ plans }: { plans: readonly PlanView[] }) {
  const t = useTranslations("Plans");
  const rows = buildComparison(plans);

  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border bg-card md:block">
        <table className="w-full border-collapse text-start">
          <caption className="sr-only">{t("compareTitle")}</caption>
          <thead>
            <tr className="bg-muted/60">
              <th scope="col" className="p-4 text-start font-semibold">
                {t("feature")}
              </th>
              {plans.map((plan) => (
                <th key={plan.id} scope="col" className="p-4 text-center font-semibold">
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t">
              <th scope="row" className="p-4 text-start font-medium">
                {t("devicesRow")}
              </th>
              {plans.map((plan) => (
                <td key={plan.id} className="p-4 text-center font-medium tabular-nums">
                  {plan.maxDevices}
                </td>
              ))}
            </tr>
            {rows.map((row) => (
              <tr key={row.key} className="border-t">
                <th scope="row" className="p-4 text-start font-medium">
                  {row.label}
                </th>
                {row.cells.map((cell) => (
                  <td key={cell.planId} className="p-4 text-center">
                    <Cell included={cell.included} value={cell.value} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="divide-y rounded-2xl border bg-card md:hidden">
        {[
          {
            key: "devices",
            label: t("devicesRow"),
            cells: plans.map((plan) => ({ planId: plan.id, value: String(plan.maxDevices), included: true })),
          },
          ...rows,
        ].map((row) => (
          <div key={row.key} className="p-4">
            <dt className="font-semibold">{row.label}</dt>
            <dd>
              <ul className="mt-2 space-y-1.5">
                {row.cells.map((cell) => (
                  <li key={cell.planId} className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">{plans.find((plan) => plan.id === cell.planId)?.name}</span>
                    <span className="text-end">
                      <Cell included={cell.included} value={cell.value} />
                    </span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
