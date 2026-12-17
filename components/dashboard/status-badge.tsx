import { Badge } from "@/components/ui/badge";
import { formatStatusLabel, getStatusTone } from "@/lib/marketplace/format";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("border-0 shadow-none", getStatusTone(status), className)}
    >
      {formatStatusLabel(status)}
    </Badge>
  );
}
