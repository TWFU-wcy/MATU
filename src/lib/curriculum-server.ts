import seedData from "../../docs/specs/sql-curriculum-seed.json" with { type: "json" };
import type { CheckType, NodeQuestionPrompt, PublicCourseNode } from "./types.ts";

export interface PublicCourseTrackMeta {
  slug: string;
  title: string;
  version: string;
  dialectPolicy: string;
}

export interface PublicSqlCurriculum {
  track: PublicCourseTrackMeta;
  nodes: PublicCourseNode[];
  questionsByNode: Record<string, NodeQuestionPrompt[]>;
}

/**
 * 服务端单一事实来源投影：从 sql-curriculum-seed.json 仅提取允许下发浏览器的公开字段，
 * 严格剥离 reference_key_points、misconception_catalog 与 hint_ladder。
 */
export function getPublicSqlCurriculum(): PublicSqlCurriculum {
  const track: PublicCourseTrackMeta = {
    slug: seedData.track.slug,
    title: seedData.track.title,
    version: seedData.track.version,
    dialectPolicy: `${seedData.track.dialect_policy} 首版暂不执行在线 SQL。`,
  };

  const nodes: PublicCourseNode[] = seedData.nodes.map((node) => ({
    code: node.code,
    slug: node.slug,
    title: node.title,
    orderIndex: node.order_index,
    prerequisites: [...node.prerequisites],
    coreObjectives: [...node.core_objectives],
    dialectNotes: node.dialect_notes,
  }));

  const questionsByNode: Record<string, NodeQuestionPrompt[]> = {};
  for (const node of seedData.nodes) {
    questionsByNode[node.code] = node.questions.map((q) => ({
      questionId: q.question_id,
      checkType: q.check_type as CheckType,
      promptToStudent: q.prompt_to_student,
    }));
  }

  return { track, nodes, questionsByNode };
}
