"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Terminal,
  Wand2,
  X,
} from "lucide-react";
import { DiagnosisLoadingOverlay } from "@/components/onboarding/DiagnosisLoadingOverlay";
import { apiUrl } from "@/lib/api-url";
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

const CHECK_TYPE_STYLE: Record<
  CheckType,
  {
    label: string;
    tone: "brand" | "warning" | "success";
    numClass: string;
  }
> = {
  concept: {
    label: "1 · 核心概念",
    tone: "brand",
    numClass: "border-brand-line bg-brand-soft text-brand-ink",
  },
  boundary: {
    label: "2 · 边界陷阱",
    tone: "warning",
    numClass: "border-warning-line bg-warning-soft text-warning",
  },
  application: {
    label: "3 · 实战应用",
    tone: "success",
    numClass: "border-success-line bg-success-soft text-success",
  },
};

const GROUP_THEME: Record<
  OnboardingDomainGroup,
  { pill: string; dot: string }
> = {
  "数据与存储": {
    pill: "border-teal-line bg-teal-soft text-teal",
    dot: "bg-teal",
  },
  "后端开发": {
    pill: "border-brand-line bg-brand-soft text-brand-ink",
    dot: "bg-brand",
  },
  "前端开发": {
    pill: "border-info-line bg-info-soft text-info",
    dot: "bg-info",
  },
  "系统与底层": {
    pill: "border-warning-line bg-warning-soft text-warning",
    dot: "bg-warning",
  },
  "计算机基础": {
    pill: "border-violet-line bg-violet-soft text-violet",
    dot: "bg-violet",
  },
  "AI 与工程": {
    pill: "border-rose-line bg-rose-soft text-rose",
    dot: "bg-rose",
  },
  "工程质量": {
    pill: "border-success-line bg-success-soft text-success",
    dot: "bg-success",
  },
};

const SANDBOX_MODE_LABEL: Record<SandboxMode, string> = {
  sql: "SQLite 浏览器真跑",
  python: "Pyodide 浏览器真跑",
  js: "JS 沙盒真跑",
  "ai-dry-run": "代码台 + AI 推演",
};

const CUSTOM_DOMAIN_GROUP = "其他领域（自定义）" as const;
type DomainFilterGroup = "全部" | OnboardingDomainGroup | typeof CUSTOM_DOMAIN_GROUP;

const CUSTOM_DOMAIN_EXAMPLES = [
  "Redis 缓存与高可用",
  "Docker 与 Kubernetes",
  "编译原理基础",
  "分布式一致性 Raft",
  "Flutter 跨端开发",
] as const;

const WIZARD_STEPS = [
  { id: 1 as const, title: "选择学习领域", hint: "14 大学科或自定义" },
  { id: 2 as const, title: "3 题水平摸底", hint: "概念 · 边界 · 实战" },
  { id: 3 as const, title: "确认专属路线", hint: "生成前置知识树" },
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
  const [activeGroup, setActiveGroup] = useState<DomainFilterGroup>("全部");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [customDomainInput, setCustomDomainInput] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);
  const hasMountedStepRef = useRef(false);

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

  // 每次步骤切换（如 2→3 生成专属路线完成）自动平滑滚回顶部，避免停留在页面底部错过上方路线预览
  useEffect(() => {
    if (!hasMountedStepRef.current) {
      hasMountedStepRef.current = true;
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [step]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    if (step === 1 && activeGroup === CUSTOM_DOMAIN_GROUP) {
      customInputRef.current?.focus();
    }
  }, [step, activeGroup]);

  const remainingTurns = Math.max(0, guestMaxTurns - guestTurnsUsed);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isCustomGroupSelected = activeGroup === CUSTOM_DOMAIN_GROUP;
  const filteredDomains = normalizedQuery
    ? ONBOARDING_DOMAINS.filter((d) => {
        const haystack = `${d.title} ${d.tagline} ${d.group} ${d.scenario} ${d.language} ${d.id}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : isCustomGroupSelected
      ? []
      : activeGroup === "全部"
        ? ONBOARDING_DOMAINS
        : ONBOARDING_DOMAINS.filter((d) => d.group === activeGroup);

  const answeredCount = quizQuestions.filter((q) => (answers[q.id] ?? "").trim().length > 0).length;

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

  const triggerCustomQuizGeneration = async (domainText: string) => {
    const trimmed = domainText.trim();
    if (!trimmed) {
      setErrorInfo({ message: "请先输入你想学习的计算机或技术领域（如 Docker、编译原理、分布式系统）。" });
      return;
    }

    setCustomDomainInput(trimmed);
    setErrorInfo(null);
    setLoadingQuiz(true);
    try {
      const keyCfg = getUserApiKeyConfig();
      const resp = await fetch(apiUrl("/api/onboarding"), {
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

  const handleGenerateCustomQuiz = async (event: React.FormEvent) => {
    event.preventDefault();
    await triggerCustomQuizGeneration(customDomainInput);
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

      const resp = await fetch(apiUrl("/api/onboarding"), {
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

  const handleReturnToStep = (target: 1 | 2 | 3) => {
    if (loadingQuiz || loadingRoadmap) return;
    if (target < step) {
      setErrorInfo(null);
      setStep(target);
    }
  };

  return (
    <div className={cn("w-full space-y-6", embedded ? "py-6 sm:py-8" : "")}>
      {/* 全屏毛玻璃 + 高斯模糊进度卡片（诊断生成路线 / 自定义出题时弹出） */}
      <DiagnosisLoadingOverlay
        open={loadingRoadmap || loadingQuiz}
        mode={loadingRoadmap ? "roadmap" : "quiz"}
        domainTitle={loadingRoadmap ? selectedDomainTitle : customDomainInput.trim()}
        sandboxLabel={loadingRoadmap ? SANDBOX_MODE_LABEL[selectedSandboxMode] : undefined}
      />

      {/* L1 顶部深墨蓝视觉锚点横幅 + 可回退步骤条 */}
      <header className="relative isolate overflow-hidden rounded-2xl border border-hero-line/70 bg-hero-bg p-5 text-hero-ink shadow-elevated sm:p-7">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_15%,var(--matu-hero-glow)_0%,transparent_58%),linear-gradient(135deg,var(--matu-hero-bg)_45%,var(--matu-hero-bg-end)_100%)]"
        />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-pill border border-hero-line bg-hero-panel/90 px-3 py-0.5 text-xs font-semibold text-hero-ink-accent">
                <Sparkles aria-hidden="true" className="size-3.5" />
                先诊水平 · 再造路线 · 苏格拉底追问
              </span>
              <span
                className={cn(
                  "num inline-flex items-center gap-1.5 rounded-pill border px-3 py-0.5 font-mono text-xs font-semibold",
                  hasUserApiKey
                    ? "border-hero-dot-2/50 bg-hero-dot-2/15 text-hero-dot-2"
                    : "border-hero-line bg-hero-quote/90 text-hero-ink"
                )}
              >
                {hasUserApiKey
                  ? "自备 Key 模式（仅存内存）"
                  : `免登录赠 ${remainingTurns} / ${guestMaxTurns} 轮`}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-hero-ink sm:text-[28px]">
              定制你的专属计算机学习路线
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-hero-ink-soft">
              14 大主流领域本地秒出 3 题摸底（0 模型消耗），也支持输入任意冷门方向。完成 3 题诊断后，AI 将按你当前水平聚焦编排本阶段 5~6 个核心主干节点并匹配实时代码台。
            </p>
          </div>
        </div>

        <ol
          aria-label="定制步骤"
          className="mt-5 grid grid-cols-1 gap-2.5 border-t border-hero-line-soft/80 pt-4 sm:grid-cols-3 sm:gap-3"
        >
          {WIZARD_STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isDone = step > item.id;
            const canClick = isDone && !loadingQuiz && !loadingRoadmap;

            const inner = (
              <>
                <span
                  className={cn(
                    "num flex size-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold",
                    isCurrent
                      ? "border-hero-btn-bg bg-hero-btn-bg text-hero-btn-ink"
                      : isDone
                        ? "border-hero-dot-2 bg-hero-dot-2/20 text-hero-dot-2"
                        : "border-hero-line bg-hero-panel/60 text-hero-ink-muted"
                  )}
                >
                  {isDone ? <Check aria-hidden="true" className="size-3.5" /> : item.id}
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="flex items-center justify-between gap-1 font-display text-[13.5px] font-semibold">
                    <span className="truncate">{item.title}</span>
                    {canClick && (
                      <span className="shrink-0 text-[11px] font-medium text-hero-ink-accent underline-offset-2 group-hover/step:underline">
                        返回重选
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-[11.5px] text-hero-ink-detail">
                    {item.hint}
                  </span>
                </span>
              </>
            );

            return (
              <li key={item.id}>
                {canClick ? (
                  <button
                    type="button"
                    onClick={() => handleReturnToStep(item.id)}
                    className="group/step flex w-full items-center gap-3 rounded-xl border border-hero-dot-2/45 bg-hero-panel/85 px-3.5 py-2.5 text-hero-ink transition-colors hover:border-hero-ink-accent hover:bg-hero-quote"
                  >
                    {inner}
                  </button>
                ) : (
                  <div
                    className={cn(
                      "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors",
                      isCurrent
                        ? "border-hero-ink-accent bg-hero-quote shadow-xs text-hero-ink"
                        : "border-hero-line-soft/70 bg-hero-panel/45 text-hero-ink-muted"
                    )}
                  >
                    {inner}
                  </div>
                )}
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
                  className="h-9 w-full min-w-0 rounded-control border border-line bg-canvas px-3 font-mono text-xs text-ink sm:w-auto sm:min-w-[14rem] sm:flex-1"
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
        <section className="matu-enter space-y-6" aria-label="选择学习领域">
          {/* 分类筛选承托槽 + 领域搜索 */}
          <div className="matu-glass-soft rounded-2xl border border-line/90 p-2.5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="领域分类筛选">
                {(["全部", ...ONBOARDING_DOMAIN_GROUPS, CUSTOM_DOMAIN_GROUP] as const).map((group) => {
                  const isSelected = !normalizedQuery && activeGroup === group;
                  const isCustomPill = group === CUSTOM_DOMAIN_GROUP;
                  const theme =
                    group === "全部" || isCustomPill ? null : GROUP_THEME[group];
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => {
                        setActiveGroup(group);
                        if (searchQuery) setSearchQuery("");
                      }}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-pill border px-3.5 py-1.5 font-display text-[13px] font-semibold transition-[background-color,border-color,color,box-shadow] duration-150",
                        isSelected
                          ? "border-brand bg-brand text-on-brand shadow-xs"
                          : isCustomPill
                            ? "border-brand-line/90 bg-brand-soft/75 text-brand-ink hover:border-brand hover:bg-brand-soft"
                            : "border-transparent bg-surface/85 text-ink-muted hover:border-line-strong hover:bg-surface hover:text-ink"
                      )}
                    >
                      {isCustomPill ? (
                        <Compass aria-hidden="true" className="size-3.5 shrink-0" />
                      ) : theme ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2 rounded-full",
                            isSelected ? "bg-on-brand/85" : theme.dot
                          )}
                        />
                      ) : null}
                      <span>{group === "全部" ? `全部领域 (${ONBOARDING_DOMAINS.length})` : group}</span>
                    </button>
                  );
                })}
              </div>

              {/* 紧凑领域搜索控件：平时呈现小搜索图标，点击展开输入框 */}
              <div className="flex shrink-0 items-center">
                {searchOpen || searchQuery ? (
                  <div className="flex items-center gap-1.5 rounded-pill border border-brand-line bg-surface px-3 py-1 shadow-xs focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
                    <Search aria-hidden="true" className="size-3.5 shrink-0 text-brand-ink" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setSearchQuery("");
                          setSearchOpen(false);
                        }
                      }}
                      placeholder="搜索领域或语言，如 SQL / Rust..."
                      aria-label="搜索学习领域"
                      className="w-44 bg-transparent text-[13px] text-ink placeholder:text-ink-subtle focus:outline-none sm:w-56"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchOpen(false);
                      }}
                      aria-label="关闭搜索"
                      className="inline-flex size-5 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-label="搜索学习领域"
                    title="搜索学习领域"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-pill border border-line bg-surface/90 text-ink-muted shadow-xs transition-colors hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink"
                  >
                    <Search aria-hidden="true" className="size-4" />
                  </button>
                )}
              </div>
            </div>

            {normalizedQuery && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line/75 pt-2 text-xs text-ink-muted">
                <span>
                  搜索「<strong className="font-semibold text-ink">{searchQuery.trim()}</strong>」找到{" "}
                  <strong className="num font-mono text-brand-ink">{filteredDomains.length}</strong> 个内置领域
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className="font-medium text-brand-ink hover:underline"
                >
                  清除搜索
                </button>
              </div>
            )}
          </div>

          {/* 当点击「其他领域（自定义）」分类时，直接在顶部高亮展示自定义输入卡片 */}
          {isCustomGroupSelected && !normalizedQuery && (
            <form
              onSubmit={handleGenerateCustomQuiz}
              className="matu-enter rounded-2xl border-2 border-dashed border-brand bg-gradient-to-br from-brand-soft/85 via-surface/90 to-teal-soft/60 p-5 shadow-elevated backdrop-blur-md sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-control bg-brand text-on-brand shadow-xs">
                  <Compass aria-hidden="true" className="size-4" />
                </span>
                <span className="font-display text-base font-bold text-ink">其他领域（自定义输入）</span>
                <Badge tone="brand">AI 现场出 3 题</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-[13.5px]">
                输入任意计算机或技术方向，AI 将即时为你生成 3 道阶梯诊断题并编排专属知识树与练习代码。
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <input
                  ref={customInputRef}
                  type="text"
                  maxLength={80}
                  value={customDomainInput}
                  onChange={(e) => setCustomDomainInput(e.target.value)}
                  placeholder="输入你想学习的技术领域，例如：Redis 缓存与高可用"
                  className="min-h-11 w-full min-w-0 rounded-control border border-brand-line/80 bg-surface px-4 text-sm text-ink shadow-xs placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:w-auto sm:min-w-[16rem] sm:flex-1"
                />
                <button
                  type="submit"
                  disabled={loadingQuiz || !customDomainInput.trim()}
                  className={buttonClass({ size: "lg", className: "shadow-brand" })}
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
              <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                <span className="mr-1 font-medium text-ink-subtle">热门自定义灵感：</span>
                {CUSTOM_DOMAIN_EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => setCustomDomainInput(example)}
                    className="rounded-pill border border-line bg-surface/90 px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-ink"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </form>
          )}

          {/* 搜索无内置命中时，提供一键转为自定义领域入口 */}
          {normalizedQuery && filteredDomains.length === 0 && (
            <div className="matu-enter matu-glass-strong rounded-2xl border border-brand-line p-6 text-center shadow-card">
              <p className="font-display text-base font-bold text-ink">
                14 个预设领域中未找到「{searchQuery.trim()}」
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">
                没关系，码途支持任意自定义技术主题——可直接让 AI 现场为你生成 3 道阶梯摸底题。
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={loadingQuiz}
                  onClick={() => void triggerCustomQuizGeneration(searchQuery.trim())}
                  className={buttonClass({ size: "md", className: "shadow-brand" })}
                >
                  {loadingQuiz ? (
                    <>
                      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      正在生成 3 道诊断题...
                    </>
                  ) : (
                    <>
                      <Sparkles aria-hidden="true" className="size-4" />
                      以「{searchQuery.trim()}」自定义生成摸底题
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className={buttonClass({ variant: "secondary", size: "md" })}
                >
                  返回查看全部领域
                </button>
              </div>
            </div>
          )}

          {/* 14 大领域分色卡片网格（桌面 3 列、超宽 2xl 4 列，避免 1280px 挤压换行） */}
          {filteredDomains.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {filteredDomains.map((domain) => {
                const theme = GROUP_THEME[domain.group];
                const isRealSandbox = domain.sandboxMode !== "ai-dry-run";
                return (
                  <button
                    key={domain.id}
                    type="button"
                    onClick={() => handleSelectPresetDomain(domain)}
                    className="matu-glass-strong group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-line/90 text-left shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand/55 hover:shadow-elevated motion-safe:hover:-translate-y-0.5"
                  >
                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold",
                            theme.pill
                          )}
                        >
                          <span className={cn("size-1.5 rounded-full", theme.dot)} aria-hidden="true" />
                          {domain.group}
                        </span>
                        <Badge tone={isRealSandbox ? "success" : "neutral"}>
                          {domain.sandboxLabel}
                        </Badge>
                      </div>

                      <h2 className="mt-3 font-display text-[17px] font-bold tracking-tight text-ink transition-colors group-hover:text-brand-ink">
                        {domain.title}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{domain.tagline}</p>
                    </div>

                    {/* 沉降底部场景与进入指示条 */}
                    <div className="flex items-center justify-between gap-2 border-t border-line bg-surface-muted/65 px-4 py-2.5 text-xs text-ink-muted transition-colors group-hover:bg-brand-soft/60 sm:px-5">
                      <span className="truncate font-medium">{domain.scenario}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-display font-semibold text-brand-ink">
                        开始摸底
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 底部自定义领域专属渐变卡片（当未单独切到自定义分类且非空搜索时保底保留） */}
          {!isCustomGroupSelected && (!normalizedQuery || filteredDomains.length > 0) && (
            <form
              onSubmit={handleGenerateCustomQuiz}
              className="rounded-2xl border-2 border-dashed border-brand-line bg-gradient-to-br from-brand-soft/80 via-surface/85 to-teal-soft/55 p-5 shadow-card backdrop-blur-md sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-control bg-brand text-on-brand shadow-xs">
                  <Compass aria-hidden="true" className="size-4" />
                </span>
                <span className="font-display text-base font-bold text-ink">其他领域（自定义输入）</span>
                <Badge tone="brand">AI 现场出 3 题</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-[13.5px]">
                想学上述 14 个主流方向之外的主题？输入任意技术或学科方向（如「Docker 与 Kubernetes」「编译原理」「Redis 底层原理」「Flutter」），AI 将即时生成 3 道阶梯诊断题。
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <input
                  type="text"
                  maxLength={80}
                  value={customDomainInput}
                  onChange={(e) => setCustomDomainInput(e.target.value)}
                  placeholder="输入你想学习的技术领域，例如：Redis 缓存与高可用"
                  className="min-h-11 w-full min-w-0 rounded-control border border-brand-line/80 bg-surface px-4 text-sm text-ink shadow-xs placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:w-auto sm:min-w-[16rem] sm:flex-1"
                />
                <button
                  type="submit"
                  disabled={loadingQuiz || !customDomainInput.trim()}
                  className={buttonClass({ size: "lg", className: "shadow-brand" })}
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
          )}
        </section>
      )}

      {/* STEP 2: 3 题水平摸底 */}
      {step === 2 && (
        <form onSubmit={handleGenerateRoadmap} className="matu-enter space-y-5">
          {/* 当前已选领域主信息栏 + 高辨识度「更换学习领域」按钮 */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-line bg-gradient-to-r from-brand-soft/85 via-surface/88 to-surface/88 p-4 shadow-elevated backdrop-blur-md md:flex-row md:items-center md:px-6 md:py-5">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-on-brand shadow-xs">
                <Compass aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-ink">{selectedDomainTitle}</h2>
                  <Badge tone={isPresetDomain ? "success" : "brand"}>
                    {isPresetDomain ? "本地秒出题 · 0 模型消耗" : "AI 自定义摸底题"}
                  </Badge>
                  <Badge tone="info">{SANDBOX_MODE_LABEL[selectedSandboxMode]}</Badge>
                </div>
                <p className="text-xs leading-relaxed text-ink-muted sm:text-[13px]">
                  {selectedDomainSummary}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setErrorInfo(null);
                setStep(1);
              }}
              className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control border-2 border-brand/45 bg-surface px-4 font-display text-sm font-semibold text-brand-ink shadow-card transition-[background-color,border-color,color,box-shadow,transform] duration-150 hover:border-brand hover:bg-brand hover:text-on-brand hover:shadow-elevated motion-safe:active:scale-[0.98] md:w-auto"
            >
              <ArrowLeftRight aria-hidden="true" className="size-4" />
              更换学习领域
            </button>
          </div>

          {/* 评委/体验者快捷模拟作答工具条（暖琥珀辅助色，与领域栏和题卡明确区分） */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning-line bg-warning-soft/65 px-4 py-3 shadow-card backdrop-blur-md sm:px-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-warning sm:text-[13.5px]">
              <Wand2 aria-hidden="true" className="size-4 shrink-0" />
              <span>想快速对比不同起点的定制路线？一键模拟 3 题作答：</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fillAllSampleAnswers("beginner")}
                className="rounded-pill border border-warning-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-warning shadow-xs transition-colors hover:bg-warning hover:text-white"
              >
                一键填入：零基础 / 典型误区
              </button>
              <button
                type="button"
                onClick={() => fillAllSampleAnswers("proficient")}
                className="rounded-pill border border-success-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-success shadow-xs transition-colors hover:bg-success hover:text-on-success"
              >
                一键填入：有基础 / 回答准确
              </button>
            </div>
          </div>

          {/* 3 道阶梯摸底题卡片（克制边框 + 序号徽章 + 层次分明选项与底槽） */}
          <div className="space-y-5">
            {quizQuestions.map((question, idx) => {
              const style = CHECK_TYPE_STYLE[question.checkType];
              const currentAnswer = answers[question.id] ?? "";
              const isAnswered = currentAnswer.trim().length > 0;
              return (
                <article
                  key={question.id}
                  className={cn(
                    "matu-glass-strong overflow-hidden rounded-2xl border shadow-elevated transition-[border-color] duration-150",
                    isAnswered ? "border-brand-line" : "border-line/90"
                  )}
                >
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 pb-3.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={cn(
                            "num flex size-7 items-center justify-center rounded-lg border font-mono text-xs font-bold",
                            style.numClass
                          )}
                        >
                          Q{idx + 1}
                        </span>
                        <Badge tone={style.tone}>{style.label}</Badge>
                        <span className="text-xs font-semibold text-ink-muted">
                          {question.conceptTag}
                        </span>
                        {isAnswered && (
                          <span className="inline-flex items-center gap-1 rounded-pill border border-success-line bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                            <CheckCircle2 aria-hidden="true" className="size-3" />
                            已作答
                          </span>
                        )}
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
                          className="rounded-chip border border-warning-line/70 bg-warning-soft/50 px-2.5 py-1 text-[11px] font-medium text-warning transition-colors hover:bg-warning-soft"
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
                          className="rounded-chip border border-success-line/70 bg-success-soft/50 px-2.5 py-1 text-[11px] font-medium text-success transition-colors hover:bg-success-soft"
                        >
                          填准确示例
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 text-[15px] leading-relaxed font-medium text-ink sm:text-base">
                      <QuestionText text={question.prompt} />
                    </div>

                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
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
                              "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs leading-relaxed transition-[background-color,border-color,color,box-shadow] duration-150 sm:text-sm",
                              selected
                                ? "border-brand bg-brand-soft/85 font-semibold text-brand-ink shadow-xs ring-1 ring-brand/25"
                                : "border-line bg-surface-muted/55 text-ink-muted hover:border-brand-line hover:bg-surface hover:text-ink hover:shadow-xs"
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                "mt-0.5 size-4 shrink-0 rounded-full border transition-[border-width,border-color] duration-150",
                                selected ? "border-[5px] border-brand" : "border-line-strong bg-surface"
                              )}
                            />
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 rounded-xl border border-line/85 bg-surface-muted/50 p-3.5">
                      <label
                        htmlFor={`quiz-answer-${idx}`}
                        className="block text-xs font-semibold text-ink-muted"
                      >
                        你的判断与理由（点击上方选项，或补充你的真实想法与不确定点）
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
                        className="mt-2 block w-full rounded-control border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* 底部行动收口卡：补充目标 + 完成度进度 + 高亮诊断按钮 */}
          <div className="rounded-2xl border border-brand-line/80 bg-gradient-to-r from-surface/88 via-surface/88 to-brand-soft/55 p-5 shadow-elevated backdrop-blur-md sm:p-6">
            <label htmlFor="learner-goal" className="block font-display text-sm font-bold text-ink">
              补充学习目标（选填）
            </label>
            <input
              id="learner-goal"
              type="text"
              maxLength={200}
              value={learnerGoal}
              onChange={(e) => setLearnerGoal(e.target.value)}
              placeholder="例如：准备期中考试 / 校招技术面 / 做课程项目落地"
              className="mt-2 h-11 w-full rounded-control border border-line bg-surface px-3.5 text-sm text-ink shadow-xs placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
            />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={cn(
                    "num inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 font-mono text-xs font-semibold",
                    allQuestionsAnswered
                      ? "border-success-line bg-success-soft text-success"
                      : "border-warning-line bg-warning-soft text-warning"
                  )}
                >
                  {allQuestionsAnswered ? (
                    <CheckCircle2 aria-hidden="true" className="size-3.5" />
                  ) : null}
                  已完成 {answeredCount} / {quizQuestions.length || 3} 题
                </span>
                <span className="text-xs text-ink-muted sm:text-[13px]">
                  {allQuestionsAnswered
                    ? "全部作答就绪，点击立即诊断并编排你的专属知识树"
                    : "完成全部 3 题后即可生成（也可使用上方一键模拟作答）"}
                </span>
              </div>

              <button
                type="submit"
                disabled={!allQuestionsAnswered || loadingRoadmap}
                className={buttonClass({
                  size: "lg",
                  className: cn(
                    "font-display text-[15px] font-semibold",
                    allQuestionsAnswered && !loadingRoadmap ? "shadow-brand" : ""
                  ),
                })}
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
          <div className="matu-glass-strong overflow-hidden rounded-2xl border border-line/90 shadow-elevated">
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="success">诊断完成</Badge>
                  <Badge tone="info" mono>
                    本阶段 · {generatedRoadmap.nodes.length} 个核心节点
                  </Badge>
                  <Badge tone="neutral">
                    <Code2 aria-hidden="true" className="mr-1 inline size-3" />
                    {SANDBOX_MODE_LABEL[generatedRoadmap.sandboxMode]}（{generatedRoadmap.sandboxLanguage}）
                  </Badge>
                </div>
                <span className="rounded-pill border border-brand-line bg-brand-soft px-3 py-1 font-mono text-xs font-semibold text-brand-ink">
                  推荐起点：{generatedRoadmap.recommendedStartNodeCode}
                </span>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
                  {generatedRoadmap.track.title}
                </h2>
                <button
                  type="button"
                  onClick={handleEnterWorkbench}
                  className={buttonClass({ size: "md", className: "font-display font-semibold shadow-brand" })}
                >
                  进入苏格拉底学习工作台
                  <ArrowRight aria-hidden="true" className="size-4" />
                </button>
              </div>
              <p className="mt-3 rounded-xl border border-brand-line/70 border-l-4 border-l-brand bg-brand-soft/45 px-4 py-3.5 text-sm leading-relaxed text-ink">
                {generatedRoadmap.diagnosisSummary}
              </p>
              <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-ink-subtle">
                <span className="font-semibold text-ink-muted">阶段式路线说明：</span>
                <span>
                  本路线精选你现阶段最值得攻克的 {generatedRoadmap.nodes.length} 个核心主干关口（每关均需通过概念、边界与实战三维验证），并非泛泛罗列全学科目录；学完后可点击「重新定制路线」输入进阶目标，继续生成下一阶段路线。
                </span>
              </p>

              <ol className="mt-5 grid gap-3.5 sm:grid-cols-2">
                {generatedRoadmap.nodes.map((node) => {
                  const prog = generatedRoadmap.nodeProgress[node.code];
                  const status = prog?.status ?? "locked";
                  const isRecommendedStart = node.code === generatedRoadmap.recommendedStartNodeCode;
                  const qCount = generatedRoadmap.questionsByNode[node.code]?.length ?? 0;

                  return (
                    <li
                      key={node.code}
                      className={cn(
                        "rounded-xl border p-4 transition-colors",
                        isRecommendedStart
                          ? "border-brand bg-brand-soft/55 shadow-card ring-1 ring-brand/20"
                          : status === "mastered"
                            ? "border-success-line bg-success-soft/50"
                            : status === "learning"
                              ? "border-info-line bg-info-soft/40"
                              : "border-line bg-surface-muted/55"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-chip border border-brand-line/80 bg-surface px-1.5 py-0.5 font-mono text-xs font-bold text-brand-ink">
                            {node.code}
                          </span>
                          <h3 className="font-display text-[15px] font-bold text-ink">
                            {node.title}
                          </h3>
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

                      <div className="mt-3 flex items-center justify-between border-t border-line/80 pt-2.5 text-[11px] text-ink-subtle">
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

            </div>
          </div>

          {/* 居中收窄悬浮操作岛（移动端与桌面端均保持单行同心全胶囊，移动端紧凑图标+精简主文案避免换行且与右下角滚动按钮完全错开） */}
          <div className="pointer-events-none sticky bottom-4 z-20 flex justify-center sm:bottom-5">
            <div className="matu-navbar-glass pointer-events-auto flex w-fit max-w-[calc(100vw-2rem)] flex-nowrap items-center justify-center gap-1.5 rounded-full border border-line-strong/40 p-1.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.3)] ring-1 ring-white/30 sm:gap-2 dark:ring-white/10">
              <button
                type="button"
                onClick={handleEnterWorkbench}
                className={buttonClass({
                  size: "md",
                  className:
                    "h-9 whitespace-nowrap rounded-full px-4 font-display text-[13px] font-semibold shadow-brand sm:h-10 sm:px-5 sm:text-[14px]",
                })}
              >
                <span className="sm:hidden">进入工作台</span>
                <span className="hidden sm:inline">进入苏格拉底学习工作台</span>
                <ArrowRight aria-hidden="true" className="size-3.5 sm:size-4" />
              </button>
              <span aria-hidden="true" className="h-5 w-px shrink-0 bg-line" />
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  aria-label="修改摸底作答"
                  title="修改摸底作答"
                  className={buttonClass({
                    variant: "ghost",
                    size: "md",
                    className: "h-9 w-9 rounded-full p-0 sm:h-10 sm:w-auto sm:px-3.5 sm:text-[13.5px]",
                  })}
                >
                  <ArrowLeft aria-hidden="true" className="size-4 sm:size-3.5" />
                  <span className="hidden sm:inline">修改作答</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  aria-label="更换学习领域"
                  title="更换学习领域"
                  className={buttonClass({
                    variant: "ghost",
                    size: "md",
                    className: "h-9 w-9 rounded-full p-0 sm:h-10 sm:w-auto sm:px-3.5 sm:text-[13.5px]",
                  })}
                >
                  <ArrowLeftRight aria-hidden="true" className="size-4 sm:size-3.5" />
                  <span className="hidden sm:inline">更换领域</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
