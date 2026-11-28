import type { PublicCourseTrackMeta } from "../curriculum-server";
import type {
  ActiveChatRequest,
  ApiErrorNotice,
  ChatMessageItem,
  CodeSandboxPayload,
  EntitlementBalance,
  HintTier,
  LearnerBackground,
  LedgerEntry,
  MisconceptionItem,
  MockChatOutcome,
  NodeProgressState,
  NodeQuestionPrompt,
  PublicCourseNode,
  SandboxMode,
  UserLlmProvider,
} from "../types";

export interface AuthSlice {
  isLoggedIn: boolean;
  email: string;
  hasClaimedTrial: boolean;
  learnerBg: LearnerBackground;
}

export interface WalletSlice {
  balances: EntitlementBalance[];
  ledger: LedgerEntry[];
  isPackRefundFrozen: boolean;
  redeemedCodeKeys: Record<string, string>;
}

export interface RoadmapApplyPayload {
  domainId: string;
  domainTitle: string;
  diagnosisSummary: string;
  sandboxMode: SandboxMode;
  sandboxLanguage: string;
  recommendedStartNodeCode: string;
  track: PublicCourseTrackMeta;
  nodes: PublicCourseNode[];
  nodeProgress: Record<string, NodeProgressState>;
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
  starterCodeByNode: Record<string, string>;
}

export interface LearnSlice {
  hasCompletedOnboarding: boolean;
  selectedDomainId: string | null;
  selectedDomainTitle: string;
  sandboxMode: SandboxMode;
  sandboxLanguage: string;
  diagnosisSummary: string;
  track: PublicCourseTrackMeta;
  nodes: PublicCourseNode[];
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
  starterCodeByNode: Record<string, string>;
  nodeProgress: Record<string, NodeProgressState>;
  activeNodeCode: string;
  activeQuestionIndex: number;
  currentHintTier: HintTier;
  noProgressCount: number;
  messages: ChatMessageItem[];
  activeRequest: ActiveChatRequest | null;
  lastApiError: ApiErrorNotice | null;
  guestTurnsUsed: number;
  guestMaxTurns: number;
  guestQuotaToken: string | null;
  hasUserApiKey: boolean;
  userProvider: UserLlmProvider;
  activeModel?: string;
}

export type ReviewVerdict = "pass" | "fail" | "insufficient";

export interface ActiveReviewState {
  misconceptionId: string;
  nodeCode: string;
  nodeTitle: string;
  status: "running" | "completed" | "failed";
  draftText: string;
  submittedAnswer: string | null;
  verdict: ReviewVerdict | null;
  rationale: string | null;
  error: string | null;
  nextReviewDate: string | null;
  previousStage?: number;
  nextStage?: number;
}

export interface ReviewSlice {
  misconceptions: MisconceptionItem[];
  activeReview: ActiveReviewState | null;
}

export interface DemoSlice {
  simulatedChatOutcome: MockChatOutcome;
}

export interface MatuStoreSnapshot {
  auth: AuthSlice;
  wallet: WalletSlice;
  learn: LearnSlice;
  review: ReviewSlice;
  demo: DemoSlice;
}

export interface AuthActions {
  setLoggedIn: (loggedIn: boolean, nextEmail?: string) => void;
  verifyEmailGrantOnce: (emailInput: string) => { granted: boolean; message: string };
  updateLearnerBg: (bg: LearnerBackground) => void;
}

export interface WalletActions {
  redeemCode: (code: string, clientRequestId: string) => { ok: boolean; status: number; message: string };
}

export interface SendLearnMessageOptions {
  codeContext?: CodeSandboxPayload;
  tier3Confirmed?: boolean;
  questionIndexOverride?: number;
}

export interface SendLearnMessageResult {
  ok: boolean;
  code?: number;
  errorCode?: string;
  message?: string;
}

export interface LearnActions {
  selectNode: (code: string) => { ok: boolean; error?: string };
  setActiveQuestionIndex: (idx: number) => void;
  applyCustomRoadmap: (payload: RoadmapApplyPayload) => void;
  resetRoadmap: () => void;
  setUserApiKey: (apiKey: string, provider?: UserLlmProvider) => void;
  clearUserApiKey: () => void;
  getUserApiKeyConfig: () => { userApiKey?: string; userProvider: UserLlmProvider };
  clearLastApiError: () => void;
  sendLearnMessage: (
    content: string,
    options?: SendLearnMessageOptions
  ) => Promise<SendLearnMessageResult>;
  recoverInFlightRequest: (resolveAsSuccess: boolean) => void;
  cancelInFlightRequest: () => void;
  confirmViewTier3: () => Promise<void>;
}

export interface SubmitReviewResult {
  ok: boolean;
  code?: number;
  errorCode?: string;
  message?: string;
  verdict?: ReviewVerdict;
}

export interface ReviewActions {
  seedSampleMisconception: () => { ok: boolean; message: string };
  submitReviewWithAI: (
    misconceptionId: string,
    answerText: string
  ) => Promise<SubmitReviewResult>;
  cancelReview: () => void;
}

export interface DemoActions {
  setSimulatedChatOutcome: (outcome: MockChatOutcome) => void;
  toggleSampleDueMisconception: () => void;
  togglePackRefundFrozen: () => void;
  resetAllMock: () => void;
}

export interface MatuClientAdapter {
  auth: AuthActions;
  wallet: WalletActions;
  learn: LearnActions;
  review: ReviewActions;
  demo: DemoActions;
  dispose: () => void;
}
