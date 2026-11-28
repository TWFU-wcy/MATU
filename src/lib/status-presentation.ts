import type { NodeStatus } from "@/lib/types";

export type StatusTone = "neutral" | "brand" | "warning" | "danger" | "success" | "info";

/**
 * 节点状态的唯一展示真相：文案、语义色、图标形状一处定义。
 * 形状与颜色双重编码，保证色觉差异用户同样可辨。
 */
export const NODE_STATUS: Record<
  NodeStatus,
  {
    labelZh: string;
    labelEn: string;
    shortZh: string;
    shortEn: string;
    tone: StatusTone;
    shape: "square" | "circle" | "triangle" | "dashed";
  }
> = {
  locked: { labelZh: "未解锁", labelEn: "Locked", shortZh: "锁定", shortEn: "Locked", tone: "neutral", shape: "dashed" },
  learning: { labelZh: "学习中", labelEn: "Learning", shortZh: "学习中", shortEn: "Learning", tone: "brand", shape: "circle" },
  stuck: { labelZh: "暴露误区", labelEn: "Misconception", shortZh: "误区", shortEn: "Gap", tone: "danger", shape: "triangle" },
  mastered: { labelZh: "已掌握", labelEn: "Mastered", shortZh: "掌握", shortEn: "Mastered", tone: "success", shape: "square" },
};

export function nodeStatus(status: string | undefined): (typeof NODE_STATUS)[NodeStatus] {
  return NODE_STATUS[(status ?? "locked") as NodeStatus] ?? NODE_STATUS.locked;
}

export const MESSAGE_STATUS: Record<
  "streaming_draft" | "completed" | "failed" | "cancelled",
  { labelZh: string; labelEn: string; tone: StatusTone }
> = {
  streaming_draft: { labelZh: "生成中…（完成后计 1 轮）", labelEn: "Generating… (counts as 1 turn when done)", tone: "info" },
  completed: { labelZh: "已结算", labelEn: "Settled", tone: "neutral" },
  failed: { labelZh: "生成失败 · 已释放", labelEn: "Failed · released", tone: "danger" },
  cancelled: { labelZh: "已取消 · 已退回", labelEn: "Cancelled · refunded", tone: "warning" },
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
