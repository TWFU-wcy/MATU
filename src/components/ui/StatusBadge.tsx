import { CheckCircle2, CircleDot, Lock, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { T } from "@/components/ui/T";
import { nodeStatus } from "@/lib/status-presentation";
import { cn } from "@/lib/utils";

const ICON = {
  mastered: CheckCircle2,
  learning: CircleDot,
  stuck: AlertTriangle,
  locked: Lock,
} as const;

export function StatusIcon({ status, className }: { status: string; className?: string }) {
  const meta = nodeStatus(status);
  const Icon = ICON[meta.shape === "square" ? "mastered" : meta.shape === "circle" ? "learning" : meta.shape === "triangle" ? "stuck" : "locked"];
  return <Icon aria-hidden="true" className={cn("h-4 w-4 shrink-0", className)} />;
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = nodeStatus(status);
  const Icon = ICON[
    meta.shape === "square" ? "mastered" : meta.shape === "circle" ? "learning" : meta.shape === "triangle" ? "stuck" : "locked"
  ];
  return (
    <Badge tone={meta.tone} className={className}>
      <Icon aria-hidden="true" className="h-3 w-3" />
      <T zh={meta.labelZh} en={meta.labelEn} />
    </Badge>
  );
}
