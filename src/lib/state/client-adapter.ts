import type {
  ActiveChatRequest,
  ChatMessageItem,
  EntitlementBalance,
  HintTier,
  LearnerBackground,
  LedgerEntry,
  MisconceptionItem,
  MockChatOutcome,
  NodeProgressState,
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

export interface LearnSlice {
  nodeProgress: Record<string, NodeProgressState>;
  activeNodeCode: string;
  activeQuestionIndex: number;
  currentHintTier: HintTier;
  noProgressCount: number;
  messages: ChatMessageItem[];
  activeRequest: ActiveChatRequest | null;
}

export interface ReviewSlice {
  misconceptions: MisconceptionItem[];
  checkedInToday: boolean;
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

export interface LearnActions {
  selectNode: (code: string) => { ok: boolean; error?: string };
  setActiveQuestionIndex: (idx: number) => void;
  sendLearnMessage: (
    content: string,
    simulatedOutcome?: MockChatOutcome
  ) => { ok: boolean; code?: number; message?: string };
  recoverInFlightRequest: (resolveAsSuccess: boolean) => void;
  cancelInFlightRequest: () => void;
  confirmViewTier3: () => void;
}

export interface ReviewActions {
  performDailyCheckin: () => { ok: boolean; message: string };
  submitReviewAttempt: (
    misconceptionId: string,
    pass: boolean,
    answerText?: string
  ) => { ok: boolean; message: string };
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
