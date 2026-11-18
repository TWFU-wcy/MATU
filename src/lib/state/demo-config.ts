/**
 * 演示模式环境开关：
 * 默认关闭（仅当显式配置 NEXT_PUBLIC_DEMO_MODE=true 时开启），
 * 防止生产部署漏配环境变量时暴露 Mock 演示抽屉与模拟冻结控件。
 */
export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
