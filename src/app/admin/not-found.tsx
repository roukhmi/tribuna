import { NotFoundView, notFoundActionClassName } from "@/components/errors/not-found-view";
import { adminHref } from "@/server/admin/links";

/** Unknown page inside the admin area. Only staff can ever see this (the layout guards it). */
export default function AdminNotFound() {
  return (
    <main id="main">
      <NotFoundView
        title="Admin page not found"
        description="This admin page doesn’t exist."
        action={
          <a href={adminHref()} className={notFoundActionClassName}>
            Back to the admin console
          </a>
        }
      />
    </main>
  );
}
