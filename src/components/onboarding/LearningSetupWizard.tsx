"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Compass,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Sparkles,
  Terminal,
  Wand2,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { QuestionText } from "@/components/ui/QuestionText";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import {
  evaluatePresetAnswer,
  ONBOARDING_DOMAIN_GROUPS,
  ONBOARDING_DOMAINS,
  type OnboardingDomainGroup,
  type OnboardingDomainSpec,
} from "@/lib/onboarding-domains";
import { useLearnState } from "@/lib/state/hooks";
import type {
  CheckType,
  NodeProgressState,
  NodeQuestionPrompt,
  PublicCourseNode,
  SandboxMode,
  UserLlmProvider,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface ActiveQuizQuestion {
  id: string;
  checkType: CheckType;
  conceptTag: string;
  prompt: string;
  options: readonly string[];
  sampleBeginnerAnswer: string;
  sampleProficientAnswer: string;
  presetSpec?: OnboardingDomainSpec["questions"][number];
}

interface RoadmapApiResponse {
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

const CHECK_TYPE_BADGE: Record<CheckType, { label: string; tone: "brand" | "warning" | "info" }> = {
  concept: { label: "1 · 核心概念", tone: "brand" },
  boundary: { label: "2 · 边界陷阱", tone: "warning" },
  application: { label: "3 · 实战应用", tone: "info" },
};

const SANDBOX_MODE_LABEL: Record<SandboxMode, string> = {
  sql: "SQLite 浏览器真跑",
  python: "Pyodide 浏览器真跑",
  js: "JS 沙盒真跑",
  "ai-dry-run": "代码台 + AI 推演",
};

const WIZARD_STEPS = [
  { id: 1, title: "选择学习领域" },
  { id: 2, title: "3 题水平摸底" },
  { id: 3, title: "确认专属路线" },
] as const;

export function LearningSetupWizard({
  embedded = false,
  onCompleted,
}: {
  embedded?: boolean;
  onCompleted?: () => void;
}) {
  const router = useRouter();
  const {
    applyCustomRoadmap,
    guestMaxTurns,
    guestTurnsUsed,
    hasUserApiKey,
    userProvider,
    setUserApiKey,
    clearUserApiKey,
    getUserApiKeyConfig,
  } = useLearnState();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeGroup, setActiveGroup] = useState<"全部" | OnboardingDomainGroup>("全部");
  const [customDomainInput, setCustomDomainInput] = useState("");

  const [selectedDomainId, setSelectedDomainId] = useState<string>("");
  const [selectedDomainTitle, setSelectedDomainTitle] = useState<string>("");
  const [selectedDomainSummary, setSelectedDomainSummary] = useState<string>("");
  const [selectedSandboxMode, setSelectedSandboxMode] = useState<SandboxMode>("ai-dry-run");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("text");
  const [isPresetDomain, setIsPresetDomain] = useState(true);

  const [quizQuestions, setQuizQuestions] = useState<ActiveQuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [learnerGoal, setLearnerGoal] = useState("");
  const [generatedRoadmap, setGeneratedRoadmap] = useState<RoadmapApiResponse | null>(null);

  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [errorInfo, setErrorInfo] = useState<{ status?: number; message: string } | null>(null);

  const [byokInput, setByokInput] = useState("");
  const [byokProvider, setByokProvider] = useState<UserLlmProvider>(userProvider);

  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const filteredDomains =
    activeGroup === "全部"
      ? ONBOARDING_DOMAINS
      : ONBOARDING_DOMAINS.filter((d) => d.group === activeGroup);

  const handleSelectPresetDomain = (domain: OnboardingDomainSpec) => {
    setErrorInfo(null);
    setSelectedDomainId(domain.id);
    setSelectedDomainTitle(domain.title);
    setSelectedDomainSummary(domain.tagline);
    setSelectedSandboxMode(domain.sandboxMode);
    setSelectedLanguage(domain.language);
    setIsPresetDomain(true);
    setQuizQuestions(
      domain.questions.map((q) => ({
        id: q.id,
        checkType: q.checkType,
        conceptTag: q.conceptTag,
        prompt: q.prompt,
        options: q.options,
        sampleBeginnerAnswer: q.sampleBeginnerAnswer,
        sampleProficientAnswer: q.sampleProficientAnswer,
        presetSpec: q,
      }))
    );
    setAnswers({});
    setGeneratedRoadmap(null);
    setStep(2);
  };

  const handleGenerateCustomQuiz = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = customDomainInput.trim();
    if (!trimmed) {
      setErrorInfo({ message: "请先输入你想学习的计算机或技术领域（如 Docker、编译原理、分布式系统）。" });
      return;
    }

    setErrorInfo(null);
    setLoadingQuiz(true);
    try {
      const keyCfg = getUserApiKeyConfig();
      const resp = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_quiz",
          domainInput: trimmed,
          userApiKey: keyCfg.userApiKey,
          userProvider: keyCfg.userProvider,
        }),
      });
      const data = (await resp.json()) as {
        quiz?: {
          domainTitle: string;
          domainSummary: string;
          sandboxMode: SandboxMode;
          language: string;
          questions: ActiveQuizQuestion[];
        };
        error?: { message?: string };
      };
      if (!resp.ok || !data.quiz) {
        setErrorInfo({
          status: resp.status,
          message: data.error?.message ?? "自定义领域摸底题生成失败，请稍后重试。",
        });
        return;
      }

      setSelectedDomainId("custom");
      setSelectedDomainTitle(data.quiz.domainTitle);
      setSelectedDomainSummary(data.quiz.domainSummary);
      setSelectedSandboxMode(data.quiz.sandboxMode);
      setSelectedLanguage(data.quiz.language);
      setIsPresetDomain(false);
      setQuizQuestions(data.quiz.questions);
      setAnswers({});
      setGeneratedRoadmap(null);
      setStep(2);
    } catch {
      setErrorInfo({ message: "网络异常，无法连接摸底出题接口，请稍后重试。" });
    } finally {
      setLoadingQuiz(false);
    }
  };

  const fillAllSampleAnswers = (level: "beginner" | "proficient") => {
    const next: Record<string, string> = {};
    for (const q of quizQuestions) {
      next[q.id] = level === "beginner" ? q.sampleBeginnerAnswer : q.sampleProficientAnswer;
    }
    setAnswers(next);
    setErrorInfo(null);
  };

  const allQuestionsAnswered =
    quizQuestions.length === 3 &&
    quizQuestions.every((q) => (answers[q.id] ?? "").trim().length > 0);

  const handleGenerateRoadmap = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!allQuestionsAnswered) {
      setErrorInfo({ message: "请先完成全部 3 道水平摸底题（也可点击上方快捷模拟作答一键填入）。" });
      return;
    }

    setErrorInfo(null);
    setLoadingRoadmap(true);
    try {
      const keyCfg = getUserApiKeyConfig();
      const quizAnswers = quizQuestions.map((q) => {
        const userAnswer = (answers[q.id] ?? "").trim();
        return {
          questionId: q.id,
          checkType: q.checkType,
          prompt: q.prompt,
          userAnswer,
          isCorrectHint: q.presetSpec ? evaluatePresetAnswer(q.presetSpec, userAnswer) : undefined,
        };
      });

      const resp = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_roadmap",
          domainId: selectedDomainId,
          domainTitle: selectedDomainTitle,
          sandboxMode: selectedSandboxMode,
          language: selectedLanguage,
          quizAnswers,
          learnerGoal: learnerGoal.trim() || undefined,
          userApiKey: keyCfg.userApiKey,
          userProvider: keyCfg.userProvider,
        }),
      });
      const data = (await resp.json()) as {
        roadmap?: RoadmapApiResponse;
        error?: { message?: string };
      };

      if (!resp.ok || !data.roadmap) {
        setErrorInfo({
          status: resp.status,
          message: data.error?.message ?? "生成专属路线失败，请稍后重试。",
        });
        return;
      }

      setGeneratedRoadmap(data.roadmap);
      setStep(3);
    } catch {
      setErrorInfo({ message: "网络异常，生成路线失败，请检查网络后重试。" });
    } finally {
      setLoadingRoadmap(false);
    }
  };

  const handleEnterWorkbench = () => {
    if (!generatedRoadmap) return;
    applyCustomRoadmap({
      domainId: selectedDomainId || "custom",
      domainTitle: selectedDomainTitle,
      diagnosisSummary: generatedRoadmap.diagnosisSummary,
      sandboxMode: generatedRoadmap.sandboxMode,
      sandboxLanguage: generatedRoadmap.sandboxLanguage,
      recommendedStartNodeCode: generatedRoadmap.recommendedStartNodeCode,
      track: generatedRoadmap.track,
      nodes: generatedRoadmap.nodes,
      nodeProgress: generatedRoadmap.nodeProgress,
      questionsByNode: generatedRoadmap.questionsByNode,
      starterCodeByNode: generatedRoadmap.starterCodeByNode,
    });
    if (onCompleted) {
      onCompleted();
    } else {
      router.push("/learn");
    }
  };

  const handleApplyByok = () => {
    if (!byokInput.trim()) return;
    setUserApiKey(byokInput.trim(), byokProvider);
    setByokInput("");
    setErrorInfo(null);
  };

  return (
    <div className={cn("w-full space-y-6", embedded ? "mx-auto max-w-5xl py-6" : "")}>
      {/* 顶部进度条与免登录额度标识 */}
      <header className="rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">先诊水平 · 再造路线</Badge>
              <Badge tone={hasUserApiKey ? "success" : "info"} mono>
                {hasUserApiKey
                  ? "自备 Key 模式（仅存内存）"
                  : `免登录赠 ${remainingTurns} / ${guestMaxTurns} 轮`}
              </Badge>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              定制你的专属计算机学习路线
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
              14 大主流领域本地秒出 3 题摸底（0 模型消耗），也支持输入任意冷门方向。完成 3 题诊断后，AI 将为你编排 5~6 节点前置知识树并匹配实时代码台。
            </p>
          </div>
        </div>

        <ol aria-label="定制步骤" className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 sm:gap-4">
          {WIZARD_STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isDone = step > item.id;
            return (
              <li
                key={item.id}
                className={cn(
                  "flex items-center gap-2 rounded-control border px-3 py-2 text-xs font-medium transition-colors sm:text-sm",
                  isCurrent
                    ? "border-brand-line bg-brand-soft text-brand-ink"
                    : isDone
                      ? "border-success-line bg-success-soft text-success"
                      : "border-line bg-surface-muted/60 text-ink-subtle"
                )}
              >
                <span className="num flex size-5 shrink-0 items-center justify-center rounded-full border border-current font-mono text-[11px]">
                  {isDone ? "✓" : item.id}
                </span>
                <span className="truncate">{item.title}</span>
              </li>
            );
          })}
        </ol>
      </header>

      {errorInfo && (
        <Alert tone="danger" role="alert">
          <p>{errorInfo.message}</p>
          {(errorInfo.status === 402 || errorInfo.status === 429 || errorInfo.status === 503) && (
            <details className="mt-3 rounded-control border border-line bg-surface p-3 text-ink">
              <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand-ink">
                <KeyRound aria-hidden="true" className="size-3.5" />
                展开填入自备 API Key（仅存当前浏览器内存，绝不落盘）
              </summary>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  aria-label="选择模型服务商"
                  value={byokProvider}
                  onChange={(e) => setByokProvider(e.target.value as UserLlmProvider)}
                  className="h-9 rounded-control border border-line bg-canvas px-2.5 text-xs text-ink"
                >
                  <option value="dashscope">阿里云百炼（DashScope）</option>
                  <option value="deepseek">DeepSeek</option>
                </select>
                <input
                  type="password"
                  value={byokInput}
                  onChange={(e) => setByokInput(e.target.value)}
                  placeholder="sk-..."
                  className="h-9 min-w-[14rem] flex-1 rounded-control border border-line bg-canvas px-3 font-mono text-xs text-ink"
                />
                <button
                  type="button"
                  onClick={handleApplyByok}
                  className={buttonClass({ size: "sm" })}
                >
                  启用本次透传
                </button>
                {hasUserApiKey && (
                  <button
                    type="button"
                    onClick={clearUserApiKey}
                    className={buttonClass({ variant: "ghost", size: "sm" })}
                  >
                    清除密钥
                  </button>
                )}
              </div>
            </details>
          )}
        </Alert>
      )}

      {/* STEP 1: 选择学习领域 */}
      {step === 1 && (
        <section className="matu-enter space-y-5" aria-label="选择学习领域">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="领域分类筛选">
            {(["全部", ...ONBOARDING_DOMAIN_GROUPS] as const).map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => setActiveGroup(group)}
                className={cn(
                  "rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors",
                  activeGroup === group
                    ? "border-brand-line bg-brand-soft text-brand-ink"
                    : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink"
                )}
              >
                {group === "全部" ? `全部 (${ONBOARDING_DOMAINS.length})` : group}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDomains.map((domain) => (
              <button
                key={domain.id}
                type="button"
                onClick={() => handleSelectPresetDomain(domain)}
                className="group flex h-full flex-col justify-between rounded-panel border border-line bg-surface p-4 text-left shadow-card transition-[border-color,box-shadow,transform] duration-150 hover:border-brand-line hover:shadow-pop motion-safe:hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-ink-subtle">{domain.group}</span>
                    <Badge tone={domain.sandboxMode === "ai-dry-run" ? "neutral" : "info"}>
                      {domain.sandboxLabel}
                    </Badge>
                  </div>
                  <h2 className="mt-2.5 text-base font-semibold text-ink transition-colors group-hover:text-brand-ink">
                    {domain.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{domain.tagline}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-subtle">
                  <span className="truncate">{domain.scenario}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-brand-ink transition-transform duration-150 group-hover:translate-x-0.5"
                  />
                </div>
              </button>
            ))}
          </div>

          {/* 底部自定义领域入口 */}
          <form
            onSubmit={handleGenerateCustomQuiz}
            className="rounded-panel border border-dashed border-brand-line bg-surface-muted/60 p-5"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Compass aria-hidden="true" className="size-4 text-brand-ink" />
              <span>其他领域（自定义输入）</span>
              <Badge tone="neutral">AI 现场出 3 题</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              想学上述 14 个主流方向之外的主题？输入任意技术或学科方向（如「Docker 与 Kubernetes」「编译原理」「Redis 底层原理」「Flutter」），AI 将即时生成 3 道阶梯诊断题。
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <input
                type="text"
                maxLength={80}
                value={customDomainInput}
                onChange={(e) => setCustomDomainInput(e.target.value)}
                placeholder="输入你想学习的技术领域，例如：Redis 缓存与高可用"
                className="min-h-11 min-w-[16rem] flex-1 rounded-control border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingQuiz || !customDomainInput.trim()}
                className={buttonClass()}
              >
                {loadingQuiz ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    正在生成 3 道诊断题...
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" className="size-4" />
                    生成自定义摸底题
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* STEP 2: 3 题水平摸底 */}
      {step === 2 && (
        <form onSubmit={handleGenerateRoadmap} className="matu-enter space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-line bg-surface p-4 shadow-card sm:px-5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-ink">{selectedDomainTitle}</h2>
                <Badge tone={isPresetDomain ? "success" : "brand"}>
                  {isPresetDomain ? "本地秒出题 · 0 模型消耗" : "AI 自定义摸底题"}
                </Badge>
                <Badge tone="info">{SANDBOX_MODE_LABEL[selectedSandboxMode]}</Badge>
              </div>
              <p className="text-xs text-ink-muted">{selectedDomainSummary}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setErrorInfo(null);
                setStep(1);
              }}
              className={buttonClass({ variant: "ghost", size: "sm" })}
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              更换领域
            </button>
          </div>

          {/* 评委快捷模拟作答胶囊栏 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-brand-line bg-brand-soft/60 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-brand-ink sm:text-sm">
              <Wand2 aria-hidden="true" className="size-4 shrink-0" />
              <span>想快速体验不同起点的路线效果？一键模拟 3 题作答：</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fillAllSampleAnswers("beginner")}
                className="rounded-pill border border-warning-line bg-warning-soft px-3 py-1.5 text-xs font-medium text-warning transition-opacity hover:opacity-90"
              >
                一键填入：零基础 / 典型误区
              </button>
              <button
                type="button"
                onClick={() => fillAllSampleAnswers("proficient")}
                className="rounded-pill border border-success-line bg-success-soft px-3 py-1.5 text-xs font-medium text-success transition-opacity hover:opacity-90"
              >
                一键填入：有基础 / 回答准确
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {quizQuestions.map((question, idx) => {
              const badge = CHECK_TYPE_BADGE[question.checkType];
              const currentAnswer = answers[question.id] ?? "";
              return (
                <article
                  key={question.id}
                  className="rounded-panel border border-line bg-surface p-5 shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      <span className="text-xs font-medium text-ink-muted">{question.conceptTag}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [question.id]: question.sampleBeginnerAnswer,
                          }))
                        }
                        className="rounded-chip border border-line bg-surface-muted px-2 py-1 text-[11px] text-ink-muted hover:border-brand-line hover:text-brand-ink"
                      >
                        填误区示例
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [question.id]: question.sampleProficientAnswer,
                          }))
                        }
                        className="rounded-chip border border-line bg-surface-muted px-2 py-1 text-[11px] text-ink-muted hover:border-brand-line hover:text-brand-ink"
                      >
                        填准确示例
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 text-sm leading-relaxed text-ink sm:text-base">
                    <QuestionText text={question.prompt} />
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {question.options.map((opt) => {
                      const selected = currentAnswer === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [question.id]: opt }))
                          }
                          className={cn(
                            "rounded-control border px-3 py-2.5 text-left text-xs leading-relaxed transition-colors sm:text-sm",
                            selected
                              ? "border-brand bg-brand-soft font-medium text-brand-ink"
                              : "border-line bg-canvas text-ink-muted hover:border-line-strong hover:text-ink"
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3">
                    <label
                      htmlFor={`quiz-answer-${idx}`}
                      className="block text-xs font-medium text-ink-subtle"
                    >
                      你的判断与理由（点击上方选项或直接补充思路）
                    </label>
                    <textarea
                      id={`quiz-answer-${idx}`}
                      rows={2}
                      maxLength={800}
                      value={currentAnswer}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                      }
                      placeholder="选一项或用一两句话说明你的思路（不确定的地方直接写出来，路线会更精准）"
                      className="mt-1.5 block w-full rounded-control border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                    />
                  </div>
                </article>
              );
            })}
          </div>

          <div className="rounded-panel border border-line bg-surface p-4 shadow-card sm:p-5">
            <label htmlFor="learner-goal" className="block text-xs font-semibold text-ink">
              补充学习目标（选填）
            </label>
            <input
              id="learner-goal"
              type="text"
              maxLength={200}
              value={learnerGoal}
              onChange={(e) => setLearnerGoal(e.target.value)}
              placeholder="例如：准备期中考试 / 校招技术面 / 做课程项目落地"
              className="mt-2 h-10 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-ink-muted">
                {allQuestionsAnswered
                  ? "3 题已全部作答，点击生成你的专属知识树"
                  : "完成全部 3 题作答后即可生成路线（可使用上方一键模拟作答）"}
              </span>
              <button
                type="submit"
                disabled={!allQuestionsAnswered || loadingRoadmap}
                className={buttonClass()}
              >
                {loadingRoadmap ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    AI 正在诊断并编排知识树...
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" className="size-4" />
                    诊断水平并生成专属路线
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* STEP 3: 专属路线拓扑预览 */}
      {step === 3 && generatedRoadmap && (
        <section className="matu-enter space-y-5" aria-label="专属路线预览">
          <div className="rounded-panel border border-brand-line bg-surface p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="success">诊断完成</Badge>
                <Badge tone="info" mono>
                  {generatedRoadmap.nodes.length} 个前置有序节点
                </Badge>
                <Badge tone="neutral">
                  <Code2 aria-hidden="true" className="mr-1 inline size-3" />
                  {SANDBOX_MODE_LABEL[generatedRoadmap.sandboxMode]}（{generatedRoadmap.sandboxLanguage}）
                </Badge>
              </div>
              <span className="font-mono text-xs text-brand-ink">
                推荐起点：{generatedRoadmap.recommendedStartNodeCode}
              </span>
            </div>

            <h2 className="mt-3 text-lg font-semibold text-ink sm:text-xl">
              {generatedRoadmap.track.title}
            </h2>
            <p className="mt-2 rounded-control border border-line bg-surface-muted/70 px-4 py-3 text-sm leading-relaxed text-ink">
              {generatedRoadmap.diagnosisSummary}
            </p>

            <ol className="mt-5 grid gap-3 sm:grid-cols-2">
              {generatedRoadmap.nodes.map((node) => {
                const prog = generatedRoadmap.nodeProgress[node.code];
                const status = prog?.status ?? "locked";
                const isRecommendedStart = node.code === generatedRoadmap.recommendedStartNodeCode;
                const qCount = generatedRoadmap.questionsByNode[node.code]?.length ?? 0;

                return (
                  <li
                    key={node.code}
                    className={cn(
                      "rounded-card border p-4 transition-colors",
                      isRecommendedStart
                        ? "border-brand bg-brand-soft/45"
                        : status === "mastered"
                          ? "border-success-line bg-success-soft/45"
                          : "border-line bg-canvas/60"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-brand-ink">
                          {node.code}
                        </span>
                        <h3 className="text-sm font-semibold text-ink">{node.title}</h3>
                      </div>
                      {status === "mastered" ? (
                        <Badge tone="success">
                          <CheckCircle2 aria-hidden="true" className="mr-1 inline size-3" />
                          已掌握跳过
                        </Badge>
                      ) : isRecommendedStart ? (
                        <Badge tone="brand">推荐起点</Badge>
                      ) : status === "learning" ? (
                        <Badge tone="info">已解锁</Badge>
                      ) : (
                        <Badge tone="neutral">
                          <Lock aria-hidden="true" className="mr-1 inline size-3" />
                          需先掌握前置
                        </Badge>
                      )}
                    </div>

                    {node.prerequisites.length > 0 && (
                      <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-ink-subtle">
                        <Layers aria-hidden="true" className="size-3" />
                        前置：{node.prerequisites.join(" → ")}
                      </p>
                    )}

                    <ul className="mt-2.5 space-y-1 text-xs leading-relaxed text-ink-muted">
                      {node.coreObjectives.slice(0, 3).map((obj) => (
                        <li key={obj}>· {obj}</li>
                      ))}
                    </ul>

                    <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-ink-subtle">
                      <span>含 {qCount} 道三维度苏格拉底引导题</span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Terminal aria-hidden="true" className="size-3" />
                        已备初始代码
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={buttonClass({ variant: "secondary", size: "sm" })}
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  修改摸底作答
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={buttonClass({ variant: "ghost", size: "sm" })}
                >
                  换一个领域
                </button>
              </div>
              <button
                type="button"
                onClick={handleEnterWorkbench}
                className={buttonClass({ size: "lg" })}
              >
                进入学习工作台
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
