import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SQL_FOUNDATIONS_TITLE } from "../src/lib/course-catalog.ts";
import { getPublicSqlCurriculum } from "../src/lib/curriculum-server.ts";

const seedPath = path.resolve(process.cwd(), "docs/specs/sql-curriculum-seed.json");
const seed = JSON.parse(fs.readFileSync(seedPath, "utf8")) as {
  track: { title: string };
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

function collectTsFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      files.push(full);
    }
  }
  return files;
}

describe("curriculum public projection parity & secrecy", () => {
  it("matches sql-curriculum-seed.json public fields without drift", () => {
    const { track, nodes, questionsByNode } = getPublicSqlCurriculum();
    assert.equal(SQL_FOUNDATIONS_TITLE, seed.track.title);
    assert.equal(track.title, seed.track.title);
    assert.equal(nodes.length, seed.nodes.length);

    for (const seedNode of seed.nodes) {
      const publicNode = nodes.find((n) => n.code === seedNode.code);
      assert.ok(publicNode, `Missing node ${seedNode.code}`);
      assert.equal(publicNode.slug, seedNode.slug);
      assert.equal(publicNode.title, seedNode.title);
      assert.equal(publicNode.orderIndex, seedNode.order_index);
      assert.deepEqual(publicNode.prerequisites, seedNode.prerequisites);
      assert.deepEqual(publicNode.coreObjectives, seedNode.core_objectives);
      assert.equal(publicNode.dialectNotes, seedNode.dialect_notes);

      const publicQuestions = questionsByNode[seedNode.code];
      assert.equal(publicQuestions.length, seedNode.questions.length);

      for (let i = 0; i < seedNode.questions.length; i++) {
        assert.equal(publicQuestions[i].questionId, seedNode.questions[i].question_id);
        assert.equal(publicQuestions[i].checkType, seedNode.questions[i].check_type);
        assert.equal(publicQuestions[i].promptToStudent, seedNode.questions[i].prompt_to_student);
      }
    }
  });

  it("never leaks reference_key_points, hint_ladder, or misconception_catalog in public projection or client modules", () => {
    const serialized = JSON.stringify(getPublicSqlCurriculum());
    assert.equal(serialized.includes("reference_key_points"), false);
    assert.equal(serialized.includes("hint_ladder"), false);
    assert.equal(serialized.includes("misconception_catalog"), false);

    const clientDirs = [
      path.resolve(process.cwd(), "src/components"),
      path.resolve(process.cwd(), "src/lib/state"),
    ];
    for (const dir of clientDirs) {
      for (const file of collectTsFiles(dir)) {
        const content = fs.readFileSync(file, "utf8");
        assert.equal(
          content.includes("mock-curriculum"),
          false,
          `Client module ${file} must not import mock-curriculum`
        );
        assert.equal(
          content.includes("sql-curriculum-seed.json"),
          false,
          `Client module ${file} must not import sql-curriculum-seed.json`
        );
        assert.equal(
          /import\s+(?!type\b)[^;]*curriculum-server/.test(content),
          false,
          `Client module ${file} must only import types from curriculum-server`
        );
      }
    }
  });
});
