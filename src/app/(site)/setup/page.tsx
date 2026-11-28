import type { Metadata } from "next";
import { LearningSetupWizard } from "@/components/onboarding/LearningSetupWizard";

export const metadata: Metadata = {
  title: "定制学习路线 — 码途 MATU",
  description: "选择 14 大主流计算机领域或自定义方向，完成 3 题水平摸底，由 AI 生成你的专属前置知识树与实时代码工作台。",
};

export default function SetupPage() {
  return <LearningSetupWizard />;
}
