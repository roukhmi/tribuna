import {
  BadgeCheck,
  CalendarX,
  CircleCheck,
  CircleX,
  Clock,
  Cog,
  LoaderCircle,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { OrderStatusValue } from "@/features/orders/status";
import { cn } from "@/lib/utils";

/** Each status: a colour tone + an icon + a text label — never colour alone. */
const STATUS_STYLE: Record<OrderStatusValue, { tone: string; icon: LucideIcon }> = {
  PENDING_PAYMENT: { tone: "bg-status-warning-bg text-status-warning-fg", icon: Clock },
  PAYMENT_PROCESSING: { tone: "bg-status-info-bg text-status-info-fg", icon: LoaderCircle },
  PAID: { tone: "bg-status-teal-bg text-status-teal-fg", icon: BadgeCheck },
  PROCESSING: { tone: "bg-status-indigo-bg text-status-indigo-fg", icon: Cog },
  ACTIVE: { tone: "bg-status-success-bg text-status-success-fg", icon: CircleCheck },
  EXPIRED: { tone: "bg-status-neutral-bg text-status-neutral-fg", icon: CalendarX },
  CANCELLED: { tone: "bg-status-danger-bg text-status-danger-fg", icon: CircleX },
  REFUNDED: { tone: "bg-status-rose-bg text-status-rose-fg", icon: Undo2 },
};

export function OrderStatusBadge({ status, className }: { status: OrderStatusValue; className?: string }) {
  const t = useTranslations("OrderStatus");
  const { tone, icon: Icon } = STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap",
        tone,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {t(status)}
    </span>
  );
}
