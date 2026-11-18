"use client";

import {
  MatuStateProvider,
  useAuthState,
  useDemoControls,
  useLearnState,
  useReviewState,
  useWalletState,
} from "./state/hooks";

export const MockStateProvider = MatuStateProvider;

/**
 * 兼容旧入口：建议新组件优先按域选用 useAuthState / useWalletState / useLearnState / useReviewState。
 */
export function useMockState() {
  const auth = useAuthState();
  const wallet = useWalletState();
  const learn = useLearnState();
  const review = useReviewState();
  const demo = useDemoControls();

  return {
    ...auth,
    ...wallet,
    ...learn,
    ...review,
    ...demo,
    redeemCodeMock: wallet.redeemCode,
  };
}
