/**
 * 演示模式环境开关：
 * Stage 2 本地原型默认为开启（仅当显式配置 NEXT_PUBLIC_DEMO_MODE=false 时关闭）。
 * 进入 Stage 3/4 真实服务端接入后，置为 false 即可物理屏蔽所有 Mock 演示控件。
 */
export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
