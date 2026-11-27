import type { NodeStatus } from "@/lib/types";

export type StatusTone = "neutral" | "brand" | "warning" | "danger" | "success" | "info";

/**
 * 节点状态的唯一展示真相：文案、语义色、图标形状一处定义。
 * 形状与颜色双重编码，保证色觉差异用户同样可辨。
 */
export const NODE_STATUS: Record<
  NodeStatus,
  { label: string; short: string; tone: StatusTone; shape: "square" | "circle" | "triangle" | "dashed" }
> = {
  locked: { label: "未解锁", short: "锁定", tone: "neutral", shape: "dashed" },
  learning: { label: "学习中", short: "学习中", tone: "brand", shape: "circle" },
  stuck: { label: "暴露误区", short: "误区", tone: "danger", shape: "triangle" },
  mastered: { label: "已掌握", short: "掌握", tone: "success", shape: "square" },
};

export function nodeStatus(status: string | undefined): (typeof NODE_STATUS)[NodeStatus] {
  return NODE_STATUS[(status ?? "locked") as NodeStatus] ?? NODE_STATUS.locked;
}

export const MESSAGE_STATUS: Record<
  "streaming_draft" | "completed" | "failed" | "cancelled",
  { label: string; tone: StatusTone }
> = {
  streaming_draft: { label: "生成中…（完成后计 1 轮）", tone: "info" },
  completed: { label: "已结算", tone: "neutral" },
  failed: { label: "生成失败 · 已释放", tone: "danger" },
  cancelled: { label: "已取消 · 已退回", tone: "warning" },
};

export const GRANT_KIND_LABEL: Record<string, string> = {
  trial: "体验包",
  pack: "算力包",
  review: "复习额度",
};

export const LEDGER_EVENT_LABEL: Record<string, string> = {
  grant: "发放",
  reserve: "预占",
  settle: "结算",
  release: "释放",
  expire: "过期",
  revoke: "撤销",
};
