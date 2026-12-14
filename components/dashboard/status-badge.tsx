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
    <Badge className={cn(getStatusTone(status), className)}>
      {formatStatusLabel(status)}
    </Badge>
  );
}
