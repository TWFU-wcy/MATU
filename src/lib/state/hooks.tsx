"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { PublicSqlCurriculum } from "../curriculum-server";
import type { MatuClientAdapter, MatuStoreSnapshot } from "./client-adapter";
import { createMatuMockStore } from "./matu-store";

interface StoreContextValue {
  subscribe: (listener: () => void) => () => void;
  getClientSnapshot: () => MatuStoreSnapshot;
  getServerSnapshot: () => MatuStoreSnapshot;
  adapter: MatuClientAdapter;
}

const subscribeNoop = () => () => {};

/**
 * 在 SSR 及首帧水合前返回 false，客户端水合完成后返回 true。
 * 用于避免从 sessionStorage 恢复的动态计数（如剩余体验轮次）在刷新瞬间先闪现默认值。
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function MatuStateProvider({
  curriculum,
  children,
}: {
  curriculum: PublicSqlCurriculum;
  children: React.ReactNode;
}) {
  const [store] = useState(() => createMatuMockStore(curriculum));

  useEffect(() => {
    return () => store.adapter.dispose();
  }, [store]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

function useStoreContext(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("Matu state hooks must be used inside MatuStateProvider");
  return ctx;
}

export function useAuthState() {
  const store = useStoreContext();
  const auth = useSyncExternalStore(
    store.subscribe,
    () => store.getClientSnapshot().auth,
    () => store.getServerSnapshot().auth
  );
  return { ...auth, ...store.adapter.auth };
}

export function useWalletState() {
  const store = useStoreContext();
  const wallet = useSyncExternalStore(
    store.subscribe,
    () => store.getClientSnapshot().wallet,
    () => store.getServerSnapshot().wallet
  );
  return { ...wallet, ...store.adapter.wallet };
}

export function useLearnState() {
  const store = useStoreContext();
  const learn = useSyncExternalStore(
    store.subscribe,
    () => store.getClientSnapshot().learn,
    () => store.getServerSnapshot().learn
  );
  return { ...learn, ...store.adapter.learn };
}

export function useReviewState() {
  const store = useStoreContext();
  const review = useSyncExternalStore(
    store.subscribe,
    () => store.getClientSnapshot().review,
    () => store.getServerSnapshot().review
  );
  return { ...review, ...store.adapter.review };
}

export function useDemoControls() {
  const store = useStoreContext();
  const demo = useSyncExternalStore(
    store.subscribe,
    () => store.getClientSnapshot().demo,
    () => store.getServerSnapshot().demo
  );
  return { ...demo, ...store.adapter.demo };
}
