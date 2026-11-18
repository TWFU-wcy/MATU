import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { MOCK_QUESTIONS_BY_NODE, SQL_CURRICULUM_NODES } from "../src/lib/mock-curriculum.ts";

const seedPath = path.resolve(process.cwd(), "docs/specs/sql-curriculum-seed.json");
const seed = JSON.parse(fs.readFileSync(seedPath, "utf8")) as {
  nodes: Array<{
    code: string;
    slug: string;
    title: string;
    order_index: number;
    prerequisites: string[];
    core_objectives: string[];
    dialect_notes: string;
    questions: Array<{
      question_id: string;
      check_type: string;
      prompt_to_student: string;
    }>;
  }>;
};

describe("curriculum public projection parity & secrecy", () => {
  it("matches sql-curriculum-seed.json public fields without drift", () => {
    assert.equal(SQL_CURRICULUM_NODES.length, seed.nodes.length);

    for (const seedNode of seed.nodes) {
      const publicNode = SQL_CURRICULUM_NODES.find((n) => n.code === seedNode.code);
      assert.ok(publicNode, `Missing node ${seedNode.code}`);
      assert.equal(publicNode.slug, seedNode.slug);
      assert.equal(publicNode.title, seedNode.title);
      assert.equal(publicNode.orderIndex, seedNode.order_index);
      assert.deepEqual(publicNode.prerequisites, seedNode.prerequisites);
      assert.deepEqual(publicNode.coreObjectives, seedNode.core_objectives);
      assert.equal(publicNode.dialectNotes, seedNode.dialect_notes);

      const publicQuestions = MOCK_QUESTIONS_BY_NODE[seedNode.code];
      assert.equal(publicQuestions.length, seedNode.questions.length);

      for (let i = 0; i < seedNode.questions.length; i++) {
        assert.equal(publicQuestions[i].questionId, seedNode.questions[i].question_id);
        assert.equal(publicQuestions[i].checkType, seedNode.questions[i].check_type);
        assert.equal(publicQuestions[i].promptToStudent, seedNode.questions[i].prompt_to_student);
      }
    }
  });

  it("never leaks reference_key_points, hint_ladder, or misconception_catalog into mock-curriculum.ts", () => {
    const rawMockCurriculum = fs.readFileSync(
      path.resolve(process.cwd(), "src/lib/mock-curriculum.ts"),
      "utf8"
    );
    assert.equal(rawMockCurriculum.includes("reference_key_points"), false);
    assert.equal(rawMockCurriculum.includes("hint_ladder"), false);
    assert.equal(rawMockCurriculum.includes("misconception_catalog"), false);
  });
});
