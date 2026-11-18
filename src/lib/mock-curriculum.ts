import { getPublicSqlCurriculum } from "./curriculum-server";

/**
 * 仅用于服务端与自动化单测的单源投影转发（严禁在客户端组件或客户端 Store 中直接引入，
 * 以免打包器将原始种子 JSON 带入浏览器 bundle）。
 */
const publicCurriculum = getPublicSqlCurriculum();

export const SQL_TRACK_META = publicCurriculum.track;
export const SQL_CURRICULUM_NODES = publicCurriculum.nodes;
export const MOCK_QUESTIONS_BY_NODE = publicCurriculum.questionsByNode;
