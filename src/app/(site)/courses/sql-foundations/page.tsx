import { SqlFoundationsClient } from "@/components/courses/SqlFoundationsClient";
import { PageContainer } from "@/components/ui/PageContainer";
import { getPublicSqlCurriculum } from "@/lib/curriculum-server";

export default function SqlFoundationsPage() {
  const { track, nodes, questionsByNode } = getPublicSqlCurriculum();

  return (
    <PageContainer width="wide" className="pt-5 pb-12 sm:pt-8 sm:pb-16">
      <SqlFoundationsClient track={track} nodes={nodes} questionsByNode={questionsByNode} />
    </PageContainer>
  );
}
