export type NodeStatus = "locked" | "learning" | "stuck" | "mastered";

export type CheckType = "concept" | "boundary" | "application";

export type HintTier = 0 | 1 | 2 | 3;

export type RequestStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled"
  | "expired";

export type GrantKind = "trial" | "pack" | "review";

export type LedgerEventType =
  | "grant"
  | "reserve"
  | "settle"
  | "release"
  | "expire"
  | "revoke";

export interface PublicCourseNode {
  code: string;
  slug: string;
  title: string;
  orderIndex: number;
  prerequisites: string[];
  coreObjectives: string[];
  dialectNotes: string;
}

export interface NodeQuestionPrompt {
  questionId: string;
  checkType: CheckType;
  promptToStudent: string;
}

export interface NodeProgressState {
  nodeCode: string;
  status: NodeStatus;
  conceptPassed: boolean;
  boundaryPassed: boolean;
  applicationPassed: boolean;
  masteryScore: number; // 0-100: concept 30 + boundary 30 + application 40
  assistanceLevel: HintTier; // max historical hint tier used
  needsIndependentCheck: boolean;
  lastAssistedQuestionId?: string | null;
  nextReviewAt: string | null;
}

export interface EntitlementBalance {
  kind: GrantKind;
  label: string;
  available: number;
  reserved: number;
  expiresLabel: string;
}

export interface LedgerEntry {
  id: string;
  createdAt: string;
  grantKind: GrantKind;
  event: LedgerEventType;
  deltaAvailable: number;
  deltaReserved: number;
  summary: string;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  /** App-authored copy rendered in the active UI language; AI replies keep their original language. */
  bilingual?: { zh: string; en: string };
  status: "streaming_draft" | "completed" | "failed" | "cancelled";
  hintTier?: HintTier;
  questionId?: string;
  checkType?: CheckType;
  model?: string;
  createdAt: string;
}

export interface ActiveChatRequest {
  requestId: string;
  clientRequestId: string;
  nodeCode: string;
  questionId: string;
  questionIndex: number;
  hintTier: HintTier;
  status: RequestStatus;
  sourceKind: GrantKind;
  quotaReserved: boolean;
  draftText: string;
}

export interface MisconceptionItem {
  id: string;
  nodeCode: string;
  nodeTitle: string;
  mistakeKey: string;
  summary: string;
  reviewStage: number; // 1 -> 3 -> 7 -> 14 days
  nextReviewDate: string;
  isDueToday: boolean;
  questionPrompt: string;
}

export interface LearnerBackground {
  roleTag: "在校学生" | "转码自学" | "校招求职" | "工程进阶";
  goalNote: string;
}

export type MockChatOutcome =
  | "pass_step"
  | "misconception_stuck"
  | "need_tier2_or_tier3"
  | "invalid_schema_release"
  | "stream_disconnect"
  | "insufficient_quota";

export type SandboxMode = "sql" | "js" | "python" | "ai-dry-run";

export type UserLlmProvider = "dashscope" | "deepseek";

export interface CodeSandboxPayload {
  language?: string;
  code?: string;
  output?: string;
  error?: string;
}

export interface ApiErrorNotice {
  code?: number;
  errorCode?: string;
  message: string;
}
