import type { Permission } from "./permissions";

/** The caller is not allowed to perform this action. */
export class ForbiddenError extends Error {
  constructor(public readonly permission: Permission) {
    super(`Missing permission: ${permission}`);
    this.name = "ForbiddenError";
  }
}
