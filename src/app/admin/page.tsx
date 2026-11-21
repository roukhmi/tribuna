import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { adminHref } from "@/server/admin/links";
import { getStaffContext } from "@/server/authz/staff";

/** Phase 1 placeholder for the admin dashboard (built in Phase 8). */
export default async function AdminHomePage() {
  const staff = await getStaffContext();
  if (!staff) notFound();

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-muted-foreground">Admin · {brand.name}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Admin console</h1>
      <p className="mt-4 text-lg">
        Signed in as <span className="font-medium">{staff.name}</span> ({staff.roleName}).
      </p>

      <section className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Payments</h2>
        <p className="mt-2 text-muted-foreground">Check bank transfers, confirm them and see the invoices issued.</p>
        <a href={adminHref("/payments")} className={cn(buttonVariants(), "mt-4")}>
          Bank transfers to check
        </a>
      </section>

      <section className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Coming in Phase 8</h2>
        <p className="mt-2 text-muted-foreground">
          Analytics, orders, customers, plans and prices, FAQ, support requests, subscription expirations and the audit
          log.
        </p>
      </section>

      <section className="mt-8" aria-labelledby="permissions-heading">
        <h2 id="permissions-heading" className="font-semibold">
          Your permissions
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {staff.permissions.map((permission) => (
            <li key={permission} className="rounded-md border px-2 py-1 font-mono text-sm">
              {permission}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
