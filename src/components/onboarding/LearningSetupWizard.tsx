"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  MessageSquarePlus,
  Search,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { DiagnosisLoadingOverlay } from "@/components/onboarding/DiagnosisLoadingOverlay";
import { T } from "@/components/ui/T";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PageContainer } from "@/components/ui/PageContainer";
import { QuestionText } from "@/components/ui/QuestionText";
import { apiUrl } from "@/lib/api-url";
import type { PublicCourseTrackMeta } from "@/lib/curriculum-server";
import {
  evaluatePresetAnswer,
  getOnboardingDomainById,
  getOnboardingDomainEn,
  ONBOARDING_DOMAINS,
  type OnboardingDomainGroup,
  type OnboardingDomainSpec,
} from "@/lib/onboarding-domains";
import { useLocale } from "@/lib/i18n/locale";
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

const SETUP_DRAFT_STORAGE_KEY = "matu.setup.draft.v1";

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

interface SetupDraftPayload {
  step: 1 | 2 | 3;
  selectedDomainId: string;
  selectedDomainTitle: string;
  selectedDomainSummary: string;
  selectedSandboxMode: SandboxMode;
  selectedLanguage: string;
  isPresetDomain: boolean;
  quizQuestions: Omit<ActiveQuizQuestion, "presetSpec">[];
  selectedOptions: Record<string, string>;
  rationales: Record<string, string>;
  learnerGoal: string;
  generatedRoadmap: RoadmapApiResponse | null;
}

const CHECK_TYPE_STYLE: Record<
  CheckType,
  {
    labelZh: string;
    labelEn: string;
    tone: "brand" | "warning" | "success";
    numClass: string;
  }
> = {
  concept: {
    labelZh: "1 · 核心概念",
    labelEn: "1 · Concept",
    tone: "brand",
    numClass: "border-brand-line bg-brand-soft text-brand-ink",
  },
  boundary: {
    labelZh: "2 · 边界陷阱",
    labelEn: "2 · Boundary trap",
    tone: "warning",
    numClass: "border-warning-line bg-warning-soft text-warning",
  },
  application: {
    labelZh: "3 · 实战应用",
    labelEn: "3 · Hands-on",
    tone: "success",
    numClass: "border-success-line bg-success-soft text-success",
  },
};

const UI_DOMAIN_CATEGORIES = [
  {
    id: "backend-data" as const,
    labelZh: "后端与数据",
    labelEn: "Backend & data",
    groups: ["数据与存储", "后端开发"] as readonly OnboardingDomainGroup[],
    dot: "bg-brand",
  },
  {
    id: "frontend" as const,
    labelZh: "前端与交互",
    labelEn: "Frontend & UX",
    groups: ["前端开发"] as readonly OnboardingDomainGroup[],
    dot: "bg-info",
  },
  {
    id: "systems-cs" as const,
    labelZh: "系统与基础",
    labelEn: "Systems & CS",
    groups: ["系统与底层", "计算机基础"] as readonly OnboardingDomainGroup[],
    dot: "bg-violet",
  },
  {
    id: "ai-eng" as const,
    labelZh: "AI 与工程",
    labelEn: "AI & engineering",
    groups: ["AI 与工程", "工程质量"] as readonly OnboardingDomainGroup[],
    dot: "bg-teal",
  },
] as const;

type DomainCategoryId = "all" | (typeof UI_DOMAIN_CATEGORIES)[number]["id"];

const GROUP_LABEL_EN: Record<OnboardingDomainGroup, string> = {
  "数据与存储": "Data & storage",
  "后端开发": "Backend",
  "前端开发": "Frontend",
  "系统与底层": "Systems & low-level",
  "计算机基础": "CS fundamentals",
  "AI 与工程": "AI & engineering",
  "工程质量": "Engineering quality",
};

const GROUP_DOT_MAP: Record<OnboardingDomainGroup, string> = {
  "数据与存储": "bg-teal",
  "后端开发": "bg-brand",
  "前端开发": "bg-info",
  "系统与底层": "bg-warning",
  "计算机基础": "bg-violet",
  "AI 与工程": "bg-rose",
  "工程质量": "bg-success",
};

const SANDBOX_MODE_LABEL: Record<SandboxMode, string> = {
  sql: "SQLite 浏览器真跑",
  python: "Pyodide 浏览器真跑",
  js: "JS 沙盒真跑",
  "ai-dry-run": "代码台 · AI 推演",
};

const SANDBOX_MODE_LABEL_EN: Record<SandboxMode, string> = {
  sql: "Real SQLite in browser",
  python: "Real Pyodide in browser",
  js: "Real JS sandbox",
  "ai-dry-run": "Code bench · AI reasoning",
};

function sandboxLabel(mode: SandboxMode, en: boolean): string {
  return en ? SANDBOX_MODE_LABEL_EN[mode] : SANDBOX_MODE_LABEL[mode];
}

const CUSTOM_DOMAIN_EXAMPLES = [
  { zh: "Redis 缓存与高可用", en: "Redis caching & high availability" },
  { zh: "Docker 与 Kubernetes", en: "Docker & Kubernetes" },
  { zh: "编译原理基础", en: "Compiler fundamentals" },
  { zh: "分布式一致性 Raft", en: "Distributed consensus (Raft)" },
  { zh: "Flutter 跨端开发", en: "Flutter cross-platform" },
] as const;

const WIZARD_STEPS = [
  { id: 1 as const, titleZh: "选择学习领域", titleEn: "Choose a domain", hintZh: "14 大学科或自定义", hintEn: "14 disciplines or custom" },
  { id: 2 as const, titleZh: "3 题水平摸底", titleEn: "3-question check", hintZh: "概念 · 边界 · 实战", hintEn: "Concept · boundary · practice" },
  { id: 3 as const, titleZh: "确认专属路线", titleEn: "Confirm your path", hintZh: "生成前置知识树", hintEn: "Build the prerequisite tree" },
] as const;

function composeQuestionAnswer(
  optionText?: string,
  rationaleText?: string,
  en = false
): string {
  const opt = (optionText ?? "").trim();
  const rat = (rationaleText ?? "").trim();
  if (opt && rat) return `${opt}\n${en ? "Notes: " : "补充思路："}${rat}`;
  return opt || rat;
}

function splitSampleAnswer(
  question: ActiveQuizQuestion,
  sampleText: string
): { option?: string; rationale: string } {
  const lead = sampleText.trim().match(/^([A-D])(?:[.、,，):：\s]|$)/i)?.[1]?.toUpperCase();
  const matchedOption = lead
    ? question.options.find((opt) => opt.trim().toUpperCase().startsWith(`${lead}.`))
    : undefined;
  if (matchedOption) {
    const rest = sampleText
      .trim()
      .slice(matchedOption.length)
      .replace(/^[（(]/, "")
      .replace(/[）)]$/, "")
      .trim();
    return { option: matchedOption, rationale: rest };
  }
  return { rationale: sampleText.trim() };
}

function hydrateQuestionsWithPreset(
  domainId: string,
  storedQuestions: Omit<ActiveQuizQuestion, "presetSpec">[],
  preferEnglish = false
): ActiveQuizQuestion[] {
  const domain =
    (preferEnglish ? getOnboardingDomainEn(domainId) : undefined) ??
    getOnboardingDomainById(domainId);
  if (!domain) return storedQuestions;
  return storedQuestions.map((q) => ({
    ...q,
    presetSpec: domain.questions.find((pq) => pq.id === q.id),
  }));
}

export function LearningSetupWizard({
  embedded = false,
  onCompleted,
}: {
  embedded?: boolean;
  onCompleted?: () => void;
}) {
  const router = useRouter();
  const locale = useLocale();
  const en = locale === "en";
  const tx = (zh: string, enText: string) => (en ? enText : zh);
  const {
    applyCustomRoadmap,
    hasUserApiKey,
    userProvider,
    setUserApiKey,
    clearUserApiKey,
    getUserApiKeyConfig,
  } = useLearnState();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeCategory, setActiveCategory] = useState<DomainCategoryId>("all");
  const [customPanelOpen, setCustomPanelOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [customDomainInput, setCustomDomainInput] = useState("");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const simMenuRef = useRef<HTMLDivElement>(null);
  const simTriggerRef = useRef<HTMLButtonElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasMountedStepRef = useRef(false);
  const draftRestoredRef = useRef(false);

  const [selectedDomainId, setSelectedDomainId] = useState<string>("");
  const [selectedDomainTitle, setSelectedDomainTitle] = useState<string>("");
  const [selectedDomainSummary, setSelectedDomainSummary] = useState<string>("");
  const [selectedSandboxMode, setSelectedSandboxMode] = useState<SandboxMode>("ai-dry-run");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("text");
  const [isPresetDomain, setIsPresetDomain] = useState(true);

  const [quizQuestions, setQuizQuestions] = useState<ActiveQuizQuestion[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [rationales, setRationales] = useState<Record<string, string>>({});
  const [expandedRationales, setExpandedRationales] = useState<Record<string, boolean>>({});
  const [learnerGoal, setLearnerGoal] = useState("");
  const [generatedRoadmap, setGeneratedRoadmap] = useState<RoadmapApiResponse | null>(null);

  const [simMenuOpen, setSimMenuOpen] = useState(false);
  const [confirmSwitchDomainOpen, setConfirmSwitchDomainOpen] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [errorInfo, setErrorInfo] = useState<{
    status?: number;
    message: string;
    retryAction?: "quiz" | "roadmap";
  } | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [byokNotice, setByokNotice] = useState<{ text: string; retryAction?: "quiz" | "roadmap" } | null>(null);

  const [byokInput, setByokInput] = useState("");
  const [byokProvider, setByokProvider] = useState<UserLlmProvider>(userProvider);

  // 客户端恢复 sessionStorage 草稿（经 rAF 调度以避免首帧水合冲突与 effect 同步 setState，且不存储敏感 Key）
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.sessionStorage.getItem(SETUP_DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SetupDraftPayload;
          if (parsed && (parsed.step === 1 || parsed.step === 2 || parsed.step === 3)) {
            setSelectedDomainId(parsed.selectedDomainId ?? "");
            setSelectedDomainTitle(parsed.selectedDomainTitle ?? "");
            setSelectedDomainSummary(parsed.selectedDomainSummary ?? "");
            setSelectedSandboxMode(parsed.selectedSandboxMode ?? "ai-dry-run");
            setSelectedLanguage(parsed.selectedLanguage ?? "text");
            setIsPresetDomain(Boolean(parsed.isPresetDomain));
            const hydratedQs = hydrateQuestionsWithPreset(
              parsed.selectedDomainId ?? "",
              Array.isArray(parsed.quizQuestions) ? parsed.quizQuestions : [],
              false
            );
            setQuizQuestions(hydratedQs);
            setSelectedOptions(parsed.selectedOptions ?? {});
            setRationales(parsed.rationales ?? {});
            setLearnerGoal(parsed.learnerGoal ?? "");
            setGeneratedRoadmap(parsed.generatedRoadmap ?? null);
            if (parsed.step === 3 && parsed.generatedRoadmap) {
              setStep(3);
            } else if (parsed.step === 2 && hydratedQs.length === 3) {
              setStep(2);
            }
          }
        }
      } catch {
        /* 忽略受限存储或损坏草稿 */
      } finally {
        draftRestoredRef.current = true;
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // 实时持久化向导进度到 sessionStorage
  useEffect(() => {
    if (!draftRestoredRef.current) return;
    try {
      const payload: SetupDraftPayload = {
        step,
        selectedDomainId,
        selectedDomainTitle,
        selectedDomainSummary,
        selectedSandboxMode,
        selectedLanguage,
        isPresetDomain,
        quizQuestions: quizQuestions.map((q) => ({
          id: q.id,
          checkType: q.checkType,
          conceptTag: q.conceptTag,
          prompt: q.prompt,
          options: q.options,
          sampleBeginnerAnswer: q.sampleBeginnerAnswer,
          sampleProficientAnswer: q.sampleProficientAnswer,
        })),
        selectedOptions,
        rationales,
        learnerGoal,
        generatedRoadmap,
      };
      window.sessionStorage.setItem(SETUP_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* 隐私模式忽略 */
    }
  }, [
    step,
    selectedDomainId,
    selectedDomainTitle,
    selectedDomainSummary,
    selectedSandboxMode,
    selectedLanguage,
    isPresetDomain,
    quizQuestions,
    selectedOptions,
    rationales,
    learnerGoal,
    generatedRoadmap,
  ]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!hasMountedStepRef.current) {
      hasMountedStepRef.current = true;
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, [step]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (step === 1 && customPanelOpen) customInputRef.current?.focus();
  }, [step, customPanelOpen]);

  useEffect(() => {
    if (!errorInfo) return;
    errorAlertRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    errorAlertRef.current?.focus({ preventScroll: true });
  }, [errorInfo]);

  useEffect(() => {
    if (!simMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (simMenuRef.current && !simMenuRef.current.contains(event.target as Node)) {
        setSimMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSimMenuOpen(false);
        window.requestAnimationFrame(() => simTriggerRef.current?.focus());
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [simMenuOpen]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const activeCategorySpec = UI_DOMAIN_CATEGORIES.find((c) => c.id === activeCategory) ?? null;

  const filteredDomains = normalizedQuery
    ? ONBOARDING_DOMAINS.filter((d) => {
        const haystack = `${d.title} ${d.tagline} ${d.group} ${d.scenario} ${d.language} ${d.id}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : activeCategorySpec
      ? ONBOARDING_DOMAINS.filter((d) => activeCategorySpec.groups.includes(d.group))
      : ONBOARDING_DOMAINS;

  const answeredCount = quizQuestions.filter(
    (q) => composeQuestionAnswer(selectedOptions[q.id], rationales[q.id], en).length > 0
  ).length;
  const allQuestionsAnswered =
    quizQuestions.length === 3 &&
    quizQuestions.every((q) => composeQuestionAnswer(selectedOptions[q.id], rationales[q.id], en).length > 0);

  const handleCancelGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setLoadingQuiz(false);
    setLoadingRoadmap(false);
    setStatusNote(tx("已取消本次生成，你可以继续调整内容后重试。", "Generation cancelled. Adjust your input and try again."));
  };

  const handleSelectPresetDomain = (domain: OnboardingDomainSpec) => {
    const localized = (en ? getOnboardingDomainEn(domain.id) : undefined) ?? domain;
    setErrorInfo(null);
    setStatusNote(null);
    setByokNotice(null);
    setSelectedDomainId(localized.id);
    setSelectedDomainTitle(localized.title);
    setSelectedDomainSummary(localized.tagline);
    setSelectedSandboxMode(localized.sandboxMode);
    setSelectedLanguage(localized.language);
    setIsPresetDomain(true);
    setQuizQuestions(
      localized.questions.map((q) => ({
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
    setSelectedOptions({});
    setRationales({});
    setExpandedRationales({});
    setGeneratedRoadmap(null);
    setStep(2);
  };

  const triggerCustomQuizGeneration = async (domainText: string) => {
    const trimmed = domainText.trim();
    if (!trimmed) {
      setErrorInfo({
        message: tx(
          "请先输入你想学习的计算机或技术领域（如 Docker、编译原理、分布式系统）。",
          "Enter a computer science topic first (e.g. Docker, compilers, distributed systems)."
        ),
      });
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setCustomDomainInput(trimmed);
    setErrorInfo(null);
    setStatusNote(null);
    setByokNotice(null);
    setLoadingQuiz(true);
    try {
      const keyCfg = getUserApiKeyConfig();
      const resp = await fetch(apiUrl("/api/onboarding"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          action: "generate_quiz",
          domainInput: trimmed,
          locale: en ? "en" : "zh",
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
          retryAction: "quiz",
          message:
            data.error?.message ??
            tx("自定义领域摸底题生成失败，请稍后重试。", "Failed to generate custom questions. Please try again."),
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
      setSelectedOptions({});
      setRationales({});
      setExpandedRationales({});
      setGeneratedRoadmap(null);
      setCustomPanelOpen(false);
      setStep(2);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorInfo({
        retryAction: "quiz",
        message: tx(
          "网络异常，无法连接摸底出题接口，请稍后重试。",
          "Network error: cannot reach the question service. Please try again."
        ),
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setLoadingQuiz(false);
    }
  };

  const handleGenerateCustomQuiz = async (event: React.FormEvent) => {
    event.preventDefault();
    await triggerCustomQuizGeneration(customDomainInput);
  };

  const fillAllSampleAnswers = (level: "beginner" | "proficient") => {
    const nextOptions: Record<string, string> = {};
    const nextRationales = { ...rationales };
    let preservedCount = 0;

    for (const q of quizQuestions) {
      const sample = level === "beginner" ? q.sampleBeginnerAnswer : q.sampleProficientAnswer;
      const parsed = splitSampleAnswer(q, sample);
      if (parsed.option) {
        nextOptions[q.id] = parsed.option;
      } else if (!(rationales[q.id] ?? "").trim()) {
        nextRationales[q.id] = parsed.rationale;
      }
      if ((rationales[q.id] ?? "").trim()) {
        preservedCount += 1;
      }
    }

    setSelectedOptions(nextOptions);
    setRationales(nextRationales);
    setSimMenuOpen(false);
    setErrorInfo(null);
    const levelZh = level === "beginner" ? "零基础/典型误区" : "有基础/准确";
    const levelEn = level === "beginner" ? "beginner / common misconception" : "has basics / accurate";
    setStatusNote(
      preservedCount > 0
        ? tx(
            `已填入${levelZh}选项，并保留了你原有的手写思路。`,
            `Filled the ${levelEn} answers and kept your handwritten notes.`
          )
        : tx(`已一键填入${levelZh}示范作答。`, `Filled the ${levelEn} sample answers.`)
    );
  };

  const runRoadmapGeneration = async () => {
    if (!allQuestionsAnswered) {
      setErrorInfo({
        message: tx(
          "请先完成全部 3 道水平摸底题（也可通过上方「快捷体验 ▾」一键模拟作答）。",
          "Answer all 3 placement questions first (or use “Quick demo ▾” above to fill sample answers)."
        ),
      });
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorInfo(null);
    setStatusNote(null);
    setByokNotice(null);
    setLoadingRoadmap(true);
    try {
      const keyCfg = getUserApiKeyConfig();
      const quizAnswers = quizQuestions.map((q) => {
        const userAnswer = composeQuestionAnswer(selectedOptions[q.id], rationales[q.id], en);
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
        signal: controller.signal,
        body: JSON.stringify({
          action: "generate_roadmap",
          domainId: selectedDomainId,
          domainTitle: selectedDomainTitle,
          sandboxMode: selectedSandboxMode,
          language: selectedLanguage,
          quizAnswers,
          learnerGoal: learnerGoal.trim() || undefined,
          locale: en ? "en" : "zh",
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
          retryAction: "roadmap",
          message:
            data.error?.message ??
            tx("生成专属路线失败，请稍后重试。", "Failed to build your path. Please try again."),
        });
        return;
      }

      setGeneratedRoadmap(data.roadmap);
      setStep(3);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorInfo({
        retryAction: "roadmap",
        message: tx(
          "网络异常，生成路线失败，请检查网络后重试。",
          "Network error while building your path. Check your connection and retry."
        ),
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setLoadingRoadmap(false);
    }
  };

  const handleGenerateRoadmap = async (event: React.FormEvent) => {
    event.preventDefault();
    await runRoadmapGeneration();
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
    try {
      window.sessionStorage.removeItem(SETUP_DRAFT_STORAGE_KEY);
    } catch {
      /* 忽略 */
    }
    if (onCompleted) {
      onCompleted();
    } else {
      router.push("/learn");
    }
  };

  const handleApplyByok = () => {
    if (!byokInput.trim()) return;
    const retryAction = errorInfo?.retryAction;
    setUserApiKey(byokInput.trim(), byokProvider);
    setByokInput("");
    setErrorInfo(null);
    setByokNotice({
      text: tx(
        "已启用自备 API Key（仅存当前浏览器内存），可直接重新生成。",
        "Your own API key is active (memory only). You can retry now."
      ),
      retryAction,
    });
  };

  const requestSwitchToStep1 = () => {
    if (loadingQuiz || loadingRoadmap) return;
    if (step === 2 && answeredCount > 0) {
      setConfirmSwitchDomainOpen(true);
      return;
    }
    setErrorInfo(null);
    setStatusNote(null);
    setStep(1);
  };

  const confirmSwitchToStep1 = () => {
    setConfirmSwitchDomainOpen(false);
    setErrorInfo(null);
    setStatusNote(null);
    setSelectedOptions({});
    setRationales({});
    setStep(1);
  };

  const handleReturnToStep = (target: 1 | 2 | 3) => {
    if (loadingQuiz || loadingRoadmap) return;
    if (target >= step) return;
    if (target === 1) {
      requestSwitchToStep1();
      return;
    }
    setErrorInfo(null);
    setStatusNote(null);
    setStep(target);
  };

  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    question: ActiveQuizQuestion,
    optIndex: number
  ) => {
    const total = question.options.length;
    if (total === 0) return;
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIdx = (optIndex + 1) % total;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIdx = (optIndex - 1 + total) % total;
    }
    if (nextIdx === null) return;
    event.preventDefault();
    const nextOpt = question.options[nextIdx];
    setSelectedOptions((prev) => ({ ...prev, [question.id]: nextOpt }));
    const group = event.currentTarget.closest('[role="radiogroup"]');
    const radios = group?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    radios?.[nextIdx]?.focus();
  };

  const activeStepMeta = WIZARD_STEPS.find((s) => s.id === step) ?? WIZARD_STEPS[0];

  return (
    <div className={cn("w-full", embedded ? "py-4 sm:py-8" : "")}>
      <DiagnosisLoadingOverlay
        open={loadingRoadmap || loadingQuiz}
        mode={loadingRoadmap ? "roadmap" : "quiz"}
        domainTitle={loadingRoadmap ? selectedDomainTitle : customDomainInput.trim()}
        sandboxLabel={loadingRoadmap ? sandboxLabel(selectedSandboxMode, en) : undefined}
        onCancel={handleCancelGeneration}
        cancelAfterSec={12}
      />

      <Dialog
        open={confirmSwitchDomainOpen}
        onClose={() => setConfirmSwitchDomainOpen(false)}
        title={tx("更换学习领域？", "Change the learning domain?")}
        description={tx(
          `你已完成 ${answeredCount} / ${quizQuestions.length || 3} 题作答，返回重选领域将清空当前作答与手写思路。`,
          `You have answered ${answeredCount} / ${quizQuestions.length || 3}. Going back to pick another domain clears your answers and notes.`
        )}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmSwitchDomainOpen(false)}
              className={buttonClass({ variant: "secondary", size: "md" })}
            >
              <T zh="继续当前答题" en="Keep answering" />
            </button>
            <button
              type="button"
              onClick={confirmSwitchToStep1}
              className={buttonClass({ variant: "danger", size: "md" })}
            >
              <T zh="清空并重选领域" en="Clear and choose again" />
            </button>
          </>
        }
      />

      {/* 顶部通栏：全宽深靛底色 + 内部文字严格对齐下方 84rem 正文列 */}
      <header className="relative isolate overflow-hidden border-b border-hero-line bg-hero-bg text-hero-ink">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_15%,var(--matu-hero-glow)_0%,transparent_58%),linear-gradient(135deg,var(--matu-hero-bg)_45%,var(--matu-hero-bg-end)_100%)]"
        />

        <PageContainer
          width="default"
          className="flex flex-col gap-3.5 py-5 sm:py-6 lg:flex-row lg:items-center lg:justify-between lg:py-7"
        >
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-hero-ink sm:text-[28px]">
              <T zh="定制你的专属学习路线" en="Build your own learning path" />
            </h1>
            {step === 1 && (
              <p className="mt-1.5 text-sm leading-relaxed text-hero-ink-soft sm:text-[15.5px]">
                <T
                  zh="选领域完成 3 题摸底，AI 按当前水平生成本阶段 5～6 个核心节点与实时代码台。"
                  en="Pick a domain, finish 3 placement questions, and AI builds 5–6 core nodes plus a live code bench for this stage."
                />
              </p>
            )}
          </div>

          {/* 移动端单行步进条 */}
          <div className="flex items-center justify-between gap-2 border-t border-hero-line-soft pt-3 sm:hidden">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="num inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-hero-btn-bg font-mono text-[11px] font-bold text-hero-btn-ink">
                {step}/3
              </span>
              <span className="truncate font-display font-semibold text-hero-ink">
                {tx(activeStepMeta.titleZh, activeStepMeta.titleEn)}
              </span>
            </div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => handleReturnToStep((step - 1) as 1 | 2)}
                className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-control px-2 text-xs font-semibold text-hero-ink-accent hover:bg-hero-quote"
              >
                <ArrowLeft aria-hidden="true" className="size-3.5" />
                <T zh="上一步" en="Back" />
              </button>
            )}
          </div>

          {/* 桌面/平板端轻量一行式步骤指示 */}
          <ol aria-label={tx("定制步骤", "Customization steps")} className="hidden shrink-0 items-center gap-2 sm:flex">
            {WIZARD_STEPS.map((item, idx) => {
              const isCurrent = step === item.id;
              const isDone = step > item.id;
              const canClick = isDone && !loadingQuiz && !loadingRoadmap;

              const chip = (
                <>
                  <span
                    className={cn(
                      "num flex size-5.5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      isCurrent
                        ? "bg-hero-btn-bg text-hero-btn-ink"
                        : isDone
                          ? "bg-hero-dot-2/20 text-hero-dot-2"
                          : "bg-hero-panel text-hero-ink-muted"
                    )}
                  >
                    {isDone ? <Check aria-hidden="true" className="size-3" /> : item.id}
                  </span>
                  <span className="whitespace-nowrap">
                    {tx(item.titleZh, item.titleEn)}
                  </span>
                  {canClick && (
                    <span className="text-[11px] font-medium text-hero-ink-accent opacity-90 group-hover/step:underline">
                      <T zh="重选" en="Change" />
                    </span>
                  )}
                </>
              );

              return (
                <li key={item.id} className="flex items-center gap-2">
                  {canClick ? (
                    <button
                      type="button"
                      onClick={() => handleReturnToStep(item.id)}
                      className="group/step inline-flex min-h-9 items-center gap-2 rounded-pill border border-hero-line bg-hero-panel/80 px-3.5 py-1.5 text-[13px] font-medium text-hero-ink transition-colors hover:border-hero-ink-accent hover:bg-hero-quote sm:text-sm"
                    >
                      {chip}
                    </button>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex min-h-9 items-center gap-2 rounded-pill border px-3.5 py-1.5 text-[13px] transition-colors sm:text-sm",
                        isCurrent
                          ? "border-hero-ink-accent/60 bg-hero-quote font-semibold text-hero-ink"
                          : "border-hero-line-soft bg-hero-panel/45 text-hero-ink-muted"
                      )}
                    >
                      {chip}
                    </span>
                  )}
                  {idx < WIZARD_STEPS.length - 1 && (
                    <span aria-hidden="true" className="text-xs text-hero-ink-muted/65">
                      /
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </PageContainer>
      </header>

      <PageContainer width="default" className="space-y-5 py-6 sm:py-8">

      {byokNotice && (
        <Alert
          tone="success"
          role="status"
          actions={
            byokNotice.retryAction ? (
              <button
                type="button"
                onClick={() => {
                  const action = byokNotice.retryAction;
                  setByokNotice(null);
                  if (action === "quiz") {
                    void triggerCustomQuizGeneration(customDomainInput);
                  } else {
                    void runRoadmapGeneration();
                  }
                }}
                className={buttonClass({ variant: "success", size: "sm" })}
              >
                <Sparkles aria-hidden="true" className="size-3.5" />
                <T zh="立即重试生成" en="Retry now" />
              </button>
            ) : null
          }
        >
          <p>{byokNotice.text}</p>
        </Alert>
      )}

      {statusNote && !errorInfo && (
        <Alert
          tone="info"
          role="status"
          actions={
            <button
              type="button"
              onClick={() => setStatusNote(null)}
              aria-label={tx("关闭提示", "Dismiss")}
              className="rounded p-1 text-info hover:bg-info/10"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          }
        >
          <p>{statusNote}</p>
        </Alert>
      )}

      {errorInfo && (
        <div ref={errorAlertRef} tabIndex={-1} className="outline-none">
          <Alert tone="danger" role="alert">
            <p>{errorInfo.message}</p>
            {(errorInfo.status === 402 || errorInfo.status === 429 || errorInfo.status === 503) && (
              <details className="mt-3 rounded-control border border-line bg-surface p-3 text-ink">
                <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand-ink">
                  <KeyRound aria-hidden="true" className="size-3.5" />
                  <T
                    zh="展开填入自备 API Key（仅存当前浏览器内存，绝不落盘）"
                    en="Use your own API key (memory only, never persisted)"
                  />
                </summary>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    aria-label={tx("选择模型服务商", "Model provider")}
                    value={byokProvider}
                    onChange={(e) => setByokProvider(e.target.value as UserLlmProvider)}
                    className="h-10 rounded-control border border-line bg-canvas px-2.5 text-xs text-ink"
                  >
                    <option value="dashscope">
                      {tx("阿里云百炼（DashScope）", "Alibaba Cloud Bailian (DashScope)")}
                    </option>
                    <option value="deepseek">DeepSeek</option>
                  </select>
                  <input
                    type="password"
                    aria-label={tx("自备 API Key", "Your API key")}
                    value={byokInput}
                    onChange={(e) => setByokInput(e.target.value)}
                    placeholder="sk-..."
                    className="h-10 w-full min-w-0 rounded-control border border-line bg-canvas px-3 font-mono text-xs text-ink sm:w-auto sm:min-w-[14rem] sm:flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleApplyByok}
                    className={buttonClass({ size: "md" })}
                  >
                    <T zh="启用本次透传" en="Use this key" />
                  </button>
                  {hasUserApiKey && (
                    <button
                      type="button"
                      onClick={clearUserApiKey}
                      className={buttonClass({ variant: "ghost", size: "md" })}
                    >
                      <T zh="清除密钥" en="Clear key" />
                    </button>
                  )}
                </div>
              </details>
            )}
          </Alert>
        </div>
      )}

      {/* STEP 1: 选择学习领域 */}
      {step === 1 && (
        <section className="matu-enter space-y-5" aria-label={tx("选择学习领域", "Choose a learning domain")}>
          {/* 单行横滑分类筛选 + 并排紧凑搜索（外框与内嵌胶囊同心圆角） */}
          <div className="matu-glass-soft rounded-pill border border-line/90 p-1.5 shadow-card sm:p-2">
            <div className="flex items-center justify-between gap-2">
              <div
                className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto [scrollbar-width:none] md:flex-wrap [&::-webkit-scrollbar]:hidden"
                role="group"
                aria-label={tx("领域分类筛选", "Filter domains by category")}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("all");
                    if (searchQuery) setSearchQuery("");
                  }}
                  className={cn(
                    "inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill border px-3.5 py-1.5 font-display text-[13px] font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 md:min-h-9",
                    !normalizedQuery && activeCategory === "all"
                      ? "border-brand bg-brand text-on-brand shadow-xs"
                      : "border-transparent bg-surface/85 text-ink-muted hover:border-line-strong hover:bg-surface hover:text-ink"
                  )}
                >
                  <span>
                    {tx(`全部 (${ONBOARDING_DOMAINS.length})`, `All (${ONBOARDING_DOMAINS.length})`)}
                  </span>
                </button>

                {UI_DOMAIN_CATEGORIES.map((cat) => {
                  const isSelected = !normalizedQuery && activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setCustomPanelOpen(false);
                        if (searchQuery) setSearchQuery("");
                      }}
                      className={cn(
                        "inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill border px-3.5 py-1.5 font-display text-[13px] font-semibold transition-[background-color,border-color,color,box-shadow] duration-150 md:min-h-9",
                        isSelected
                          ? "border-brand bg-brand text-on-brand shadow-xs"
                          : "border-transparent bg-surface/85 text-ink-muted hover:border-line-strong hover:bg-surface hover:text-ink"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-2 rounded-full",
                          isSelected ? "bg-on-brand/85" : cat.dot
                        )}
                      />
                      <span>{tx(cat.labelZh, cat.labelEn)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center">
                {searchOpen || searchQuery ? (
                  <div className="flex h-10 items-center gap-1.5 rounded-pill border border-brand-line bg-surface px-3 shadow-xs focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 md:h-9">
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
                      placeholder={tx("搜学科/语言...", "Search topics...")}
                      aria-label={tx("搜索学习领域", "Search learning domains")}
                      className="w-28 bg-transparent text-[13px] text-ink placeholder:text-ink-subtle focus:outline-none sm:w-44 md:w-52"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSearchOpen(false);
                      }}
                      aria-label={tx("关闭搜索", "Close search")}
                      className="inline-flex size-6 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-label={tx("搜索学习领域", "Search learning domains")}
                    title={tx("搜索学习领域", "Search learning domains")}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-pill border border-line bg-surface/90 text-ink-muted shadow-xs transition-colors hover:border-brand-line hover:bg-brand-soft hover:text-brand-ink md:h-9 md:w-9"
                  >
                    <Search aria-hidden="true" className="size-4" />
                  </button>
                )}
              </div>
            </div>

            {normalizedQuery && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line/75 pt-2 text-xs text-ink-muted">
                <span>
                  {en ? (
                    <>
                      Found{" "}
                      <strong className="num font-mono text-brand-ink">{filteredDomains.length}</strong>{" "}
                      built-in domains for 「
                      <strong className="font-semibold text-ink">{searchQuery.trim()}</strong>」
                    </>
                  ) : (
                    <>
                      搜索「<strong className="font-semibold text-ink">{searchQuery.trim()}</strong>」找到{" "}
                      <strong className="num font-mono text-brand-ink">{filteredDomains.length}</strong> 个内置领域
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className="font-medium text-brand-ink hover:underline"
                >
                  <T zh="清除搜索" en="Clear search" />
                </button>
              </div>
            )}
          </div>

          {/* 展开的自定义领域表单 */}
          {customPanelOpen && !normalizedQuery && (
            <form
              onSubmit={handleGenerateCustomQuiz}
              className="matu-enter rounded-2xl border-2 border-dashed border-brand bg-gradient-to-br from-brand-soft/85 via-surface/90 to-teal-soft/50 p-5 shadow-elevated backdrop-blur-md sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-control bg-brand text-on-brand shadow-xs">
                    <Compass aria-hidden="true" className="size-4" />
                  </span>
                  <span className="font-display text-base font-bold text-ink">
                    <T zh="自定义学习方向" en="Custom learning topic" />
                  </span>
                  <Badge tone="brand">
                    <T zh="AI 现场出 3 题" en="AI writes 3 questions" />
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomPanelOpen(false)}
                  aria-label={tx("收起自定义方向", "Collapse custom topic")}
                  className="inline-flex min-h-9 items-center gap-1 rounded-control px-2.5 text-xs font-medium text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <X aria-hidden="true" className="size-3.5" />
                  <T zh="收起" en="Collapse" />
                </button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                <T
                  zh="输入任意计算机或技术方向，AI 将即时为你生成 3 道阶梯诊断题并编排专属知识树与练习代码。"
                  en="Enter any computing or technical topic; AI instantly writes 3 stepped diagnostic questions and builds your knowledge tree and practice code."
                />
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <input
                  ref={customInputRef}
                  type="text"
                  maxLength={80}
                  value={customDomainInput}
                  onChange={(e) => setCustomDomainInput(e.target.value)}
                  placeholder={tx(
                    "输入你想学习的技术领域，例如：Redis 缓存与高可用",
                    "Enter a technical topic, e.g. Redis caching & high availability"
                  )}
                  aria-label={tx("输入自定义技术领域", "Custom technical topic")}
                  className="min-h-11 w-full min-w-0 rounded-control border border-brand-line/80 bg-surface px-4 text-sm text-ink shadow-xs placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/20 focus:outline-none sm:w-auto sm:min-w-[16rem] sm:flex-1"
                />
                <button
                  type="submit"
                  disabled={loadingQuiz || !customDomainInput.trim()}
                  className={buttonClass({ size: "lg", className: "w-full shadow-brand sm:w-auto" })}
                >
                  {loadingQuiz ? (
                    <>
                      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      <T zh="正在生成 3 道诊断题..." en="Generating 3 questions..." />
                    </>
                  ) : (
                    <>
                      <Sparkles aria-hidden="true" className="size-4" />
                      <T zh="生成自定义摸底题" en="Generate custom questions" />
                    </>
                  )}
                </button>
              </div>
              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
                <span className="mr-1 font-medium text-ink-subtle">
                  <T zh="热门自定义灵感：" en="Popular ideas:" />
                </span>
                {CUSTOM_DOMAIN_EXAMPLES.map((example) => (
                  <button
                    key={example.zh}
                    type="button"
                    onClick={() => setCustomDomainInput(tx(example.zh, example.en))}
                    className="min-h-8 rounded-pill border border-line bg-surface/90 px-3 py-1 text-[13px] font-medium text-ink-muted transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-ink"
                  >
                    {tx(example.zh, example.en)}
                  </button>
                ))}
              </div>
            </form>
          )}

          {/* 搜索无内置命中时，提供一键转为自定义领域入口 */}
          {normalizedQuery && filteredDomains.length === 0 && (
            <div className="matu-enter matu-glass-strong rounded-2xl border border-brand-line p-6 text-center shadow-card">
              <p className="font-display text-base font-bold text-ink">
                {tx(
                  `14 个预设领域中未找到「${searchQuery.trim()}」`,
                  `No built-in domain matches “${searchQuery.trim()}”`
                )}
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">
                <T
                  zh="没关系，码途支持任意自定义技术主题——可直接让 AI 现场为你生成 3 道阶梯摸底题。"
                  en="No problem — MATU supports any custom topic. Let AI write 3 stepped placement questions right now."
                />
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={loadingQuiz}
                  onClick={() => void triggerCustomQuizGeneration(searchQuery.trim())}
                  className={buttonClass({ size: "lg", className: "shadow-brand" })}
                >
                  {loadingQuiz ? (
                    <>
                      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      <T zh="正在生成 3 道诊断题..." en="Generating 3 questions..." />
                    </>
                  ) : (
                    <>
                      <Sparkles aria-hidden="true" className="size-4" />
                      {tx(
                        `以「${searchQuery.trim()}」自定义生成摸底题`,
                        `Generate questions for “${searchQuery.trim()}”`
                      )}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className={buttonClass({ variant: "secondary", size: "lg" })}
                >
                  <T zh="返回查看全部领域" en="Back to all domains" />
                </button>
              </div>
            </div>
          )}

          {/* 3×5 领域卡网格：14 大领域 + 第 15 张虚线自定义卡 */}
          {filteredDomains.length > 0 && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDomains.map((domain) => {
                const display = (en ? getOnboardingDomainEn(domain.id) : undefined) ?? domain;
                const dotClass = GROUP_DOT_MAP[display.group];
                const isRealSandbox = display.sandboxMode !== "ai-dry-run";
                return (
                  <button
                    key={domain.id}
                    type="button"
                    onClick={() => handleSelectPresetDomain(domain)}
                    className="matu-glass-strong group relative flex h-full flex-col justify-between rounded-2xl border border-line/90 p-4 text-left shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-brand/55 hover:shadow-elevated motion-safe:hover:-translate-y-0.5 sm:p-5"
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink-subtle">
                          <span className={cn("size-2 rounded-full", dotClass)} aria-hidden="true" />
                          {tx(domain.group, GROUP_LABEL_EN[domain.group])}
                        </span>
                        <span
                          className={cn(
                            "rounded-pill px-2.5 py-0.5 text-xs font-medium",
                            isRealSandbox
                              ? "bg-success-soft text-success"
                              : "border border-line/80 bg-surface-muted text-ink-muted"
                          )}
                        >
                          {isRealSandbox
                            ? display.sandboxLabel
                            : tx("代码台 · AI 推演", "Code bench · AI reasoning")}
                        </span>
                      </div>

                      <h2 className="mt-3 flex items-center justify-between gap-2 font-display text-xl font-bold tracking-tight text-ink transition-colors group-hover:text-brand-ink">
                        <span>{display.title}</span>
                        <ArrowRight
                          aria-hidden="true"
                          className="size-[18px] shrink-0 text-ink-subtle/70 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-brand-ink"
                        />
                      </h2>
                      <p className="mt-3 truncate border-t border-line/60 pt-2.5 text-[13px] text-ink-subtle">
                        {tx("适用：", "For: ")}
                        {display.scenario}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* 第 15 张网格卡：自定义领域入口（非搜索态展示，填平 3×5 网格） */}
              {!normalizedQuery && (
                <button
                  type="button"
                  onClick={() => setCustomPanelOpen(true)}
                  className={cn(
                    "group relative flex h-full flex-col justify-between rounded-2xl border-2 border-dashed p-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-200 motion-safe:hover:-translate-y-0.5 sm:p-5",
                    customPanelOpen
                      ? "border-brand bg-brand-soft/65 shadow-elevated"
                      : "border-brand-line bg-brand-soft/35 hover:border-brand hover:bg-brand-soft/60 hover:shadow-card"
                  )}
                >
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-brand-ink">
                        <Compass aria-hidden="true" className="size-3.5" />
                        <T zh="其他技术方向" en="Other technical topic" />
                      </span>
                      <span className="rounded-pill border border-brand-line bg-surface px-2.5 py-0.5 text-xs font-medium text-brand-ink">
                        <T zh="AI 现场出 3 题" en="AI writes 3 questions" />
                      </span>
                    </div>

                    <h2 className="mt-3 flex items-center justify-between gap-2 font-display text-xl font-bold tracking-tight text-brand-ink">
                      <span>
                        <T zh="输入自定义领域" en="Enter a custom topic" />
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-[18px] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </h2>
                    <p className="mt-3 truncate border-t border-brand-line/60 pt-2.5 text-[11.5px] text-ink-subtle">
                      <T
                        zh="点击展开输入框 · 支持任意编程或 CS 主题"
                        en="Click to expand · any programming or CS topic"
                      />
                    </p>
                  </div>
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* STEP 2: 3 题水平摸底（仅题目本身作为卡片；顶部与题卡同宽对齐的单行领域与快捷栏） */}
      {step === 2 && (
        <form onSubmit={handleGenerateRoadmap} className="matu-enter space-y-5">
          <div className="relative z-20 flex flex-col justify-between gap-3 border-b border-line/85 pb-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand text-on-brand shadow-xs">
                <Compass aria-hidden="true" className="size-4.5" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                    {selectedDomainTitle}
                  </h2>
                  <Badge tone="info">{sandboxLabel(selectedSandboxMode, en)}</Badge>
                  <span className="hidden text-[13px] text-ink-subtle xl:inline">
                    {tx(
                      `${isPresetDomain ? "本地摸底 0 消耗" : "AI 自定义题"} · 生成路线计 1 轮 AI`,
                      `${isPresetDomain ? "Local placement, 0 turns" : "AI custom questions"} · building the path uses 1 AI turn`
                    )}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[13px] text-ink-muted sm:text-sm">
                  {selectedDomainSummary}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
              <span
                className={cn(
                  "num inline-flex min-h-9 items-center gap-1.5 rounded-pill border px-3 text-[13px] font-semibold",
                  allQuestionsAnswered
                    ? "border-success-line bg-success-soft text-success"
                    : "border-warning-line bg-warning-soft text-warning"
                )}
              >
                {allQuestionsAnswered && <CheckCircle2 aria-hidden="true" className="size-3.5" />}
                {tx(
                  `已完成 ${answeredCount} / ${quizQuestions.length || 3} 题`,
                  `${answeredCount} / ${quizQuestions.length || 3} answered`
                )}
              </span>

              <div ref={simMenuRef} className="relative">
                <button
                  ref={simTriggerRef}
                  type="button"
                  aria-expanded={simMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setSimMenuOpen((prev) => !prev)}
                  className={buttonClass({
                    variant: "secondary",
                    size: "sm",
                    className: "min-h-9 gap-1.5 text-[13px]",
                  })}
                >
                  <Wand2 aria-hidden="true" className="size-3.5 text-warning" />
                  <span>
                    <T zh="快捷体验" en="Quick demo" />
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn("size-3.5 text-ink-subtle transition-transform", simMenuOpen && "rotate-180")}
                  />
                </button>

                {simMenuOpen && (
                  <div
                    role="menu"
                    aria-label={tx("快捷模拟作答菜单", "Sample answer menu")}
                    className="matu-enter absolute top-full left-0 z-50 mt-2 w-max min-w-[14.5rem] max-w-[calc(100vw-2rem)] rounded-card border border-line bg-surface p-2.5 text-left shadow-pop md:right-0 md:left-auto"
                  >
                    <p className="px-1 pb-2 text-[11px] font-medium whitespace-nowrap text-ink-subtle">
                      <T zh="示范作答 · 保留已手写思路" en="Sample answers · keep your notes" />
                    </p>
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => fillAllSampleAnswers("beginner")}
                        className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-control border border-warning-line/85 bg-warning-soft/65 px-3 py-2 text-left text-xs font-semibold text-warning transition-[background-color,border-color,transform] duration-150 hover:border-warning hover:bg-warning-soft active:scale-[0.99]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
                          <T zh="一键填入：零基础 / 典型误区" en="Fill: beginner / common misconception" />
                        </span>
                        <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 opacity-75" />
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => fillAllSampleAnswers("proficient")}
                        className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-control border border-success-line/85 bg-success-soft/65 px-3 py-2 text-left text-xs font-semibold text-success transition-[background-color,border-color,transform] duration-150 hover:border-success hover:bg-success-soft active:scale-[0.99]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                          <T zh="一键填入：有基础 / 回答准确" en="Fill: has basics / accurate" />
                        </span>
                        <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 opacity-75" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={requestSwitchToStep1}
                className={buttonClass({
                  variant: "secondary",
                  size: "sm",
                  className: "min-h-9 whitespace-nowrap border-brand-line text-brand-ink hover:border-brand hover:bg-brand-soft",
                })}
              >
                <ArrowLeftRight aria-hidden="true" className="size-3.5" />
                <T zh="更换领域" en="Change domain" />
              </button>
            </div>
          </div>

          {/* 3 道阶梯摸底题卡片 */}
          <div className="space-y-5">
            {quizQuestions.map((question, idx) => {
              const style = CHECK_TYPE_STYLE[question.checkType];
              const currentOption = selectedOptions[question.id] ?? "";
              const currentRationale = rationales[question.id] ?? "";
              const isAnswered = composeQuestionAnswer(currentOption, currentRationale).length > 0;
              const isRationaleOpen = Boolean(expandedRationales[question.id] || currentRationale.trim());

              return (
                <article
                  key={question.id}
                  className={cn(
                    "matu-glass-strong overflow-hidden rounded-2xl border shadow-elevated transition-[border-color] duration-150",
                    isAnswered ? "border-brand-line" : "border-line/90"
                  )}
                >
                  <div
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2.5 border-b px-5 py-3 transition-colors sm:px-6",
                      isAnswered
                        ? "border-brand/35 bg-brand/[0.14] dark:bg-brand/[0.18]"
                        : "border-line bg-surface-muted/75"
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={cn(
                          "num flex size-7 items-center justify-center rounded-lg border font-mono text-xs font-bold",
                          style.numClass
                        )}
                      >
                        Q{idx + 1}
                      </span>
                      <Badge tone={style.tone}>
                        <T zh={style.labelZh} en={style.labelEn} />
                      </Badge>
                      <span className="text-xs font-semibold text-ink-muted">
                        {question.conceptTag}
                      </span>
                    </div>

                    {isAnswered && (
                      <span className="inline-flex items-center gap-1 rounded-pill border border-success-line bg-success-soft px-2.5 py-0.5 text-[11px] font-semibold text-success">
                        <CheckCircle2 aria-hidden="true" className="size-3" />
                        <T zh="已作答" en="Answered" />
                      </span>
                    )}
                  </div>

                  <div className="p-5 sm:p-6">
                    <div
                      id={`quiz-stem-${idx}`}
                      className="text-[15px] leading-relaxed font-medium text-ink sm:text-base"
                    >
                      <QuestionText text={question.prompt} />
                    </div>

                    <div
                      role="radiogroup"
                      aria-labelledby={`quiz-stem-${idx}`}
                      className="mt-4 grid gap-2.5 sm:grid-cols-2"
                    >
                      {question.options.map((opt, optIndex) => {
                        const optLetter = opt.trim().match(/^([A-E])(?:[.、,，):：\s]|$)/i)?.[1]?.toUpperCase();
                        const ansLetter = currentOption
                          .trim()
                          .match(/^([A-E])(?:[.、,，):：\s]|$)/i)?.[1]
                          ?.toUpperCase();
                        const selected =
                          currentOption === opt ||
                          (Boolean(optLetter) && Boolean(ansLetter) && optLetter === ansLetter);
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() =>
                              setSelectedOptions((prev) => ({ ...prev, [question.id]: opt }))
                            }
                            onKeyDown={(e) => handleOptionKeyDown(e, question, optIndex)}
                            className={cn(
                              "flex min-h-11 items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition-[background-color,border-color,color,box-shadow] duration-150 sm:text-[15px]",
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

                    <div className="mt-4 border-t border-line/70 pt-3">
                      {!isRationaleOpen ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRationales((prev) => ({ ...prev, [question.id]: true }))
                          }
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-control px-2.5 text-[13px] font-semibold text-brand-ink transition-colors hover:bg-brand-soft"
                        >
                          <MessageSquarePlus aria-hidden="true" className="size-3.5" />
                          <T zh="+ 补充思路或不确定点（选填）" en="+ Add reasoning or doubts (optional)" />
                        </button>
                      ) : (
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`quiz-rationale-${idx}`}
                            className="block text-[13px] font-semibold text-ink-muted"
                          >
                            <T
                              zh="你的补充思路或不确定点（切换上方选项不会覆盖这里的手写内容）"
                              en="Your reasoning or uncertainty (choosing another option will not overwrite this)"
                            />
                          </label>
                          <textarea
                            id={`quiz-rationale-${idx}`}
                            rows={2}
                            maxLength={800}
                            value={currentRationale}
                            onChange={(e) =>
                              setRationales((prev) => ({ ...prev, [question.id]: e.target.value }))
                            }
                            placeholder={tx(
                              "选填：写下你的推理过程或拿不准的地方，AI 会据此把路线起点定得更准",
                              "Optional: explain your reasoning or what is unclear; AI uses it to place you more precisely"
                            )}
                            className="matu-autogrow block min-h-[4.25rem] w-full rounded-control border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* 底部行动收口卡 */}
          <div className="rounded-2xl border border-brand-line/80 bg-gradient-to-r from-surface/90 via-surface/90 to-brand-soft/55 p-5 shadow-elevated backdrop-blur-md sm:p-6">
            <label htmlFor="learner-goal" className="block font-display text-sm font-bold text-ink">
              <T zh="补充学习目标（选填）" en="Learning goal (optional)" />
            </label>
            <input
              id="learner-goal"
              type="text"
              maxLength={200}
              value={learnerGoal}
              onChange={(e) => setLearnerGoal(e.target.value)}
              placeholder={tx("如：期中考试 / 校招面试 / 课程项目", "e.g. midterm exam / job interview / course project")}
              className="mt-2 h-11 w-full rounded-control border border-line bg-surface px-3.5 text-sm text-ink shadow-xs placeholder:text-ink-subtle focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none"
            />

            {errorInfo && (
              <p role="alert" className="mt-3 text-xs font-medium text-danger">
                {tx(
                  `提交遇到问题：${errorInfo.message}（详见页面顶部说明与自备 Key 入口）`,
                  `Submission problem: ${errorInfo.message} (see the notice and own-key entry above)`
                )}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={cn(
                    "num inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-semibold",
                    allQuestionsAnswered
                      ? "border-success-line bg-success-soft text-success"
                      : "border-warning-line bg-warning-soft text-warning"
                  )}
                >
                  {allQuestionsAnswered ? (
                    <CheckCircle2 aria-hidden="true" className="size-3.5" />
                  ) : null}
                  {tx(
                  `已完成 ${answeredCount} / ${quizQuestions.length || 3} 题`,
                  `${answeredCount} / ${quizQuestions.length || 3} answered`
                )}
                </span>
                <span className="text-[13px] text-ink-muted sm:text-sm">
                  {allQuestionsAnswered
                    ? tx("全部作答就绪，点击生成你的专属知识树", "All set — generate your knowledge tree")
                    : tx(
                        "完成全部 3 题后即可生成（也可使用顶部「快捷体验」）",
                        "Answer all 3 to continue (or use “Quick demo” above)"
                      )}
                </span>
              </div>

              <button
                type="submit"
                disabled={!allQuestionsAnswered || loadingRoadmap}
                className={buttonClass({
                  size: "lg",
                  className: cn(
                    "w-full font-display text-[15px] font-semibold sm:w-auto",
                    allQuestionsAnswered && !loadingRoadmap ? "shadow-brand" : ""
                  ),
                })}
              >
                {loadingRoadmap ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    <T zh="AI 正在诊断并编排知识树..." en="AI is diagnosing and building your tree..." />
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" className="size-4" />
                    <T zh="诊断水平并生成专属路线" en="Diagnose and build my path" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* STEP 3: 专属路线拓扑预览 */}
      {step === 3 && generatedRoadmap && (
        <section className="matu-enter space-y-5" aria-label={tx("专属路线预览", "Your path preview")}>
          <div className="matu-glass-strong overflow-hidden rounded-2xl border border-line/90 shadow-elevated">
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="success">
                    <T zh="诊断完成" en="Diagnosis complete" />
                  </Badge>
                  <Badge tone="info" className="num">
                    {tx(
                      `本阶段 · ${generatedRoadmap.nodes.length} 个核心节点`,
                      `This stage · ${generatedRoadmap.nodes.length} core nodes`
                    )}
                  </Badge>
                  <Badge tone="neutral">
                    <Code2 aria-hidden="true" className="mr-1 inline size-3" />
                    {sandboxLabel(generatedRoadmap.sandboxMode, en)}
                    {en ? ` (${generatedRoadmap.sandboxLanguage})` : `（${generatedRoadmap.sandboxLanguage}）`}
                  </Badge>
                </div>
                <span className="rounded-pill border border-brand-line bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">
                  {tx("推荐起点：", "Suggested start: ")}
                  <span className="font-mono">{generatedRoadmap.recommendedStartNodeCode}</span>
                </span>
              </div>

              <h2 className="mt-3.5 font-display text-xl font-bold text-ink sm:text-2xl">
                {generatedRoadmap.track.title}
              </h2>

              <p className="mt-3 rounded-xl border border-brand-line/75 bg-brand-soft/45 px-4 py-3.5 text-sm leading-relaxed text-ink">
                {generatedRoadmap.diagnosisSummary}
              </p>
              <p className="mt-2.5 text-[13px] leading-relaxed text-ink-subtle sm:text-sm">
                {tx(
                  `聚焦本阶段最关键的 ${generatedRoadmap.nodes.length} 个主干关口，通关后可输入进阶目标继续生成下一阶段。`,
                  `Focus on the ${generatedRoadmap.nodes.length} most important nodes for this stage. After clearing them, set an advanced goal to generate the next stage.`
                )}
              </p>

              <ol className="mt-5 grid gap-3.5 sm:grid-cols-2">
                {generatedRoadmap.nodes.map((node) => {
                  const prog = generatedRoadmap.nodeProgress[node.code];
                  const status = prog?.status ?? "locked";
                  const isRecommendedStart = node.code === generatedRoadmap.recommendedStartNodeCode;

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
                          <h3 className="font-display text-base font-bold text-ink">
                            {node.title}
                          </h3>
                        </div>
                        {status === "mastered" ? (
                          <Badge tone="success">
                            <CheckCircle2 aria-hidden="true" className="mr-1 inline size-3" />
                            <T zh="已掌握跳过" en="Mastered, skipped" />
                          </Badge>
                        ) : isRecommendedStart ? (
                          <Badge tone="brand">
                            <T zh="推荐起点" en="Suggested start" />
                          </Badge>
                        ) : status === "learning" ? (
                          <Badge tone="info">
                            <T zh="已解锁" en="Unlocked" />
                          </Badge>
                        ) : (
                          <Badge tone="neutral">
                            <Lock aria-hidden="true" className="mr-1 inline size-3" />
                            <T zh="需先掌握前置" en="Prerequisites needed" />
                          </Badge>
                        )}
                      </div>

                      {node.prerequisites.length > 0 && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-subtle">
                          <Layers aria-hidden="true" className="size-3.5" />
                          <span>
                            {tx("前置：", "Requires: ")}
                            <span className="font-mono">{node.prerequisites.join(" → ")}</span>
                          </span>
                        </p>
                      )}

                      <ul className="mt-2.5 space-y-1 text-[13.5px] leading-relaxed text-ink-muted">
                        {node.coreObjectives.slice(0, 2).map((obj) => (
                          <li key={obj}>· {obj}</li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {/* 居中收窄悬浮操作岛（保留清晰短文本标签且热区 >= 40px） */}
          <div className="pointer-events-none sticky bottom-4 z-20 flex justify-center sm:bottom-5">
            <div className="matu-navbar-glass pointer-events-auto flex w-fit max-w-[calc(100vw-1.5rem)] flex-nowrap items-center justify-center gap-1.5 rounded-full border border-line-strong/40 p-1.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.3)] ring-1 ring-white/30 sm:gap-2 dark:ring-white/10">
              <button
                type="button"
                onClick={handleEnterWorkbench}
                className={buttonClass({
                  size: "md",
                  className:
                    "h-10 whitespace-nowrap rounded-full px-4 font-display text-[13.5px] font-semibold shadow-brand sm:px-5 sm:text-[14px]",
                })}
              >
                <span className="sm:hidden">
                  <T zh="进入工作台" en="Open workbench" />
                </span>
                <span className="hidden sm:inline">
                  <T zh="进入苏格拉底学习工作台" en="Open the Socratic workbench" />
                </span>
                <ArrowRight aria-hidden="true" className="size-3.5 sm:size-4" />
              </button>
              <span aria-hidden="true" className="h-5 w-px shrink-0 bg-line" />
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={buttonClass({
                    variant: "ghost",
                    size: "md",
                    className: "h-10 whitespace-nowrap rounded-full px-2.5 text-xs font-medium sm:px-3.5 sm:text-[13.5px]",
                  })}
                >
                  <ArrowLeft aria-hidden="true" className="size-3.5" />
                  <span className="sm:hidden">
                    <T zh="重答" en="Redo" />
                  </span>
                  <span className="hidden sm:inline">
                    <T zh="修改作答" en="Edit answers" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={requestSwitchToStep1}
                  className={buttonClass({
                    variant: "ghost",
                    size: "md",
                    className: "h-10 whitespace-nowrap rounded-full px-2.5 text-xs font-medium sm:px-3.5 sm:text-[13.5px]",
                  })}
                >
                  <ArrowLeftRight aria-hidden="true" className="size-3.5" />
                  <span className="sm:hidden">
                    <T zh="换领域" en="Domain" />
                  </span>
                  <span className="hidden sm:inline">
                    <T zh="更换领域" en="Change domain" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
      </PageContainer>
    </div>
  );
}
