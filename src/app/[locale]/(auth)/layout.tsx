import type { ReactNode } from "react";

/** Sign-in, sign-up and password pages: one narrow card, lit like the rest of the site. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 border-b floodlight">
      <div className="page-container flex justify-center py-12 sm:py-20">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
