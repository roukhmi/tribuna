import { notFound } from "next/navigation";

/**
 * Unknown admin sub-pages render the admin 404 (inside the guarded admin layout)
 * instead of falling through to the public [locale] routes.
 */
export default function AdminCatchAllPage() {
  notFound();
}
