import { LearnWorkbenchClient } from "@/components/learn/LearnWorkbenchClient";
import { getPublicSqlCurriculum } from "@/lib/curriculum-server";

export default function LearnPage() {
  const { track, nodes, questionsByNode } = getPublicSqlCurriculum();

  return <LearnWorkbenchClient track={track} nodes={nodes} questionsByNode={questionsByNode} />;
}
