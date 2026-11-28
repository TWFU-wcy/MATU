import { CURRICULUM_EN_A } from "./curriculum-en-a.ts";
import { CURRICULUM_EN_B } from "./curriculum-en-b.ts";
import type { NodeQuestionPrompt, PublicCourseNode } from "./types";

const CURRICULUM_EN = { ...CURRICULUM_EN_A, ...CURRICULUM_EN_B };

const TRACK_TITLE_EN: Record<string, string> = {
  "SQL 与数据库基础路线": "SQL & database fundamentals",
  "SQL 与数据库基础": "SQL & database fundamentals",
};

export function getCurriculumEn(code: string) {
  return CURRICULUM_EN[code];
}

export function localizeTrackTitle(title: string, en: boolean): string {
  if (!en) return title;
  return TRACK_TITLE_EN[title] ?? title;
}

export function localizeNodeTitle(code: string, fallback: string, en: boolean): string {
  return en ? (CURRICULUM_EN[code]?.title ?? fallback) : fallback;
}

export function localizeCoreObjectives(
  code: string,
  fallback: string[],
  en: boolean
): string[] {
  return en ? (CURRICULUM_EN[code]?.coreObjectives ?? fallback) : fallback;
}

export function localizeNode(node: PublicCourseNode, en: boolean): PublicCourseNode {
  if (!en) return node;
  const overlay = CURRICULUM_EN[node.code];
  if (!overlay) return node;
  return {
    ...node,
    title: overlay.title,
    coreObjectives: overlay.coreObjectives,
  };
}

export function localizeQuestion(
  question: NodeQuestionPrompt,
  en: boolean
): NodeQuestionPrompt {
  if (!en) return question;
  const nodeCode = question.questionId?.split("-")[0];
  const overlay = nodeCode ? CURRICULUM_EN[nodeCode] : undefined;
  const promptText = overlay?.questions[question.questionId];
  return promptText ? { ...question, promptToStudent: promptText } : question;
}
