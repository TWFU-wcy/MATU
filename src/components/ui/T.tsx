import type { ReactNode } from "react";

/**
 * 双语静态文案：服务端与客户端组件都可使用。
 * 两种语言同时输出，靠 <html data-locale> + CSS 切换，首帧前即可生效、无水合闪烁；
 * 隐藏分支使用 display:none，不会进入无障碍树。
 */
export function T({ zh, en }: { zh: ReactNode; en: ReactNode }) {
  return (
    <>
      <span data-i18n="zh">{zh}</span>
      <span data-i18n="en" lang="en">
        {en}
      </span>
    </>
  );
}
