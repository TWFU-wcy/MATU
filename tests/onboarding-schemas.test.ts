import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildGenerateRoadmapPrompts,
  shuffleQuizOptions,
  validateAndNormalizeRoadmap,
  validateGeneratedQuiz,
} from "../src/lib/server/onboarding-schemas.ts";

function makeNode(
  idx: number,
  overrides: Partial<{
    code: string;
    slug: string;
    prerequisites: string[];
    initialStatus: string;
    starterCode: string;
    questions: Array<{ questionId: string; checkType: string; promptToStudent: string }>;
  }> = {}
) {
  const code = overrides.code ?? `PY0${idx}`;
  return {
    code,
    slug: overrides.slug ?? `py0${idx}-topic-${idx}`,
    title: `Python 核心主题 ${idx}`,
    prerequisites: overrides.prerequisites ?? (idx === 1 ? [] : [`PY0${idx - 1}`]),
    initialStatus: overrides.initialStatus ?? "learning",
    coreObjectives: [`掌握主题 ${idx} 核心概念`, `排查主题 ${idx} 常见边界坑`],
    dialectNotes: "以 Python 3.11+ 标准语义为准。",
    starterCode: overrides.starterCode ?? `# ${code} 练习\nprint("hello ${code}")`,
    questions: overrides.questions ?? [
      {
        questionId: `${code}-concept-01`,
        checkType: "concept",
        promptToStudent: `请解释 ${code} 的核心概念。`,
      },
      {
        questionId: `${code}-boundary-01`,
        checkType: "boundary",
        promptToStudent: `请指出 ${code} 的典型边界陷阱。`,
      },
      {
        questionId: `${code}-app-01`,
        checkType: "application",
        promptToStudent: `请写出 ${code} 的实战代码实现。`,
      },
    ],
  };
}

describe("validateGeneratedQuiz", () => {
  it("accepts a valid 3-question quiz and orders checkTypes concept -> boundary -> application", () => {
    const raw = {
      domainTitle: "Docker 与容器化",
      domainSummary: "掌握镜像分层、容器网络与多阶段构建。",
      sandboxMode: "ai-dry-run",
      language: "dockerfile",
      questions: [
        {
          id: "dk-3",
          checkType: "application",
          prompt: "如何减小 Go 服务的 Docker 镜像体积？",
          options: ["A. 使用多阶段构建", "B. 把源码全打包进去"],
          conceptTag: "multi-stage",
          sampleBeginnerAnswer: "直接 FROM ubuntu 装全套工具。",
          sampleProficientAnswer: "使用多阶段构建，在构建阶段编译后仅拷贝二进制到精简基础镜像。",
        },
        {
          id: "dk-1",
          checkType: "concept",
          prompt: "镜像（Image）和容器（Container）的核心区别是什么？",
          options: ["A. 镜像是只读模板，容器是运行实例", "B. 两者完全等价"],
          conceptTag: "image-vs-container",
          sampleBeginnerAnswer: "镜像和容器好像差不多。",
          sampleProficientAnswer: "镜像是只读分层模板，容器是在镜像之上叠加可写层的运行实例。",
        },
        {
          id: "dk-2",
          checkType: "boundary",
          prompt: "为什么在 Dockerfile 中把 COPY . . 写在 RUN npm install 前面会拖慢构建？",
          options: ["A. 会破坏依赖层缓存", "B. 会导致语法报错"],
          conceptTag: "layer-cache",
          sampleBeginnerAnswer: "顺序应该不影响吧。",
          sampleProficientAnswer: "任意业务代码改动都会让 COPY . . 及其后续依赖安装层缓存失效。",
        },
      ],
    };

    const res = validateGeneratedQuiz(raw);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(
        res.value.questions.map((q) => q.checkType),
        ["concept", "boundary", "application"]
      );
      assert.equal(res.value.sandboxMode, "ai-dry-run");
    }
  });

  it("rejects quizzes missing required checkTypes or having wrong question count", () => {
    const missingBoundary = {
      domainTitle: "Rust",
      questions: [
        { id: "1", checkType: "concept", prompt: "Q1", options: ["A", "B"] },
        { id: "2", checkType: "concept", prompt: "Q2", options: ["A", "B"] },
        { id: "3", checkType: "application", prompt: "Q3", options: ["A", "B"] },
      ],
    };
    assert.equal(validateGeneratedQuiz(missingBoundary).ok, false);
    assert.equal(validateGeneratedQuiz({ domainTitle: "Rust", questions: [] }).ok, false);
  });

  it("shuffles quiz options, re-labels A-D, remaps sample answer letters, and avoids all-same answer letters", () => {
    const shuffled = shuffleQuizOptions(
      ["A. 干扰项 1", "B. 正确答案", "C. 干扰项 2", "D. 干扰项 3"],
      "选 A，不确定原理",
      "B. 正确答案，因为符合底层机制",
      () => 0 // deterministic shift
    );
    assert.equal(shuffled.options.length, 4);
    assert.deepEqual(
      shuffled.options.map((opt) => opt.slice(0, 2)),
      ["A.", "B.", "C.", "D."]
    );
    const correctIdx = shuffled.options.findIndex((opt) => opt.includes("正确答案"));
    assert.ok(correctIdx >= 0);
    const expectedLetter = ["A", "B", "C", "D"][correctIdx];
    assert.ok(
      shuffled.sampleProficientAnswer.startsWith(`${expectedLetter}.`),
      `expected proficient answer to start with ${expectedLetter}., got ${shuffled.sampleProficientAnswer}`
    );

    // Ensure 3 questions with all-B original answers never all end up on the same letter
    const allSameInput = {
      domainTitle: "Docker 实战",
      domainSummary: "测试选项打乱",
      sandboxMode: "ai-dry-run",
      language: "dockerfile",
      questions: [
        {
          id: "q1",
          checkType: "concept",
          prompt: "Q1",
          options: ["A. 错1", "B. 对1", "C. 错2", "D. 错3"],
          sampleBeginnerAnswer: "选 A",
          sampleProficientAnswer: "B. 对1",
        },
        {
          id: "q2",
          checkType: "boundary",
          prompt: "Q2",
          options: ["A. 错1", "B. 对2", "C. 错2", "D. 错3"],
          sampleBeginnerAnswer: "选 A",
          sampleProficientAnswer: "B. 对2",
        },
        {
          id: "q3",
          checkType: "application",
          prompt: "Q3",
          options: ["A. 错1", "B. 对3", "C. 错2", "D. 错3"],
          sampleBeginnerAnswer: "选 A",
          sampleProficientAnswer: "B. 对3",
        },
      ],
    };

    for (let trial = 0; trial < 20; trial++) {
      const res = validateGeneratedQuiz(allSameInput);
      assert.equal(res.ok, true);
      if (res.ok) {
        const letters = res.value.questions.map((q) => q.sampleProficientAnswer.slice(0, 1));
        assert.notEqual(
          new Set(letters).size,
          1,
          `all 3 questions ended up on same letter: ${letters.join(",")}`
        );
      }
    }

    // Verify Chinese comma ("C，...") is also remapped accurately
    const commaShuffled = shuffleQuizOptions(
      ["A. 干扰1", "B. 干扰2", "C. String 二进制安全且支持原子自增", "D. 干扰3"],
      "A，我猜是这个",
      "C，String 二进制安全且支持原子自增",
      () => 0
    );
    const strIdx = commaShuffled.options.findIndex((o) => o.includes("String 二进制安全"));
    const strLetter = ["A", "B", "C", "D"][strIdx];
    assert.ok(
      commaShuffled.sampleProficientAnswer.startsWith(`${strLetter}，`),
      `expected Chinese comma answer to remap to ${strLetter}，, got ${commaShuffled.sampleProficientAnswer}`
    );
  });
});

describe("validateAndNormalizeRoadmap", () => {
  it("validates a 5-node DAG, marks mastered roots, and unlocks recommended starting node", () => {
    const raw = {
      diagnosisSummary: "已掌握基础语法，建议直接从默认参数陷阱 PY02 开始学习。",
      sandboxMode: "python",
      sandboxLanguage: "python",
      track: {
        slug: "python-engineering",
        title: "Python 编程与工程",
        dialectPolicy: "采用 Python 3.11 标准语义。",
      },
      nodes: [
        makeNode(1, { initialStatus: "mastered" }),
        makeNode(2, { initialStatus: "learning" }),
        makeNode(3, { initialStatus: "locked" }),
        makeNode(4, { initialStatus: "locked" }),
        makeNode(5, { initialStatus: "locked" }),
      ],
    };

    const res = validateAndNormalizeRoadmap(raw, { domainTitle: "Python 编程与工程" });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.value.nodes.length, 5);
      assert.equal(res.value.nodeProgress.PY01.status, "mastered");
      assert.equal(res.value.nodeProgress.PY01.masteryScore, 100);
      assert.equal(res.value.nodeProgress.PY02.status, "learning");
      assert.equal(res.value.nodeProgress.PY03.status, "locked");
      assert.equal(res.value.recommendedStartNodeCode, "PY02");
      assert.ok(res.value.starterCodeByNode.PY02.includes("PY02"));
    }
  });

  it("prevents skipping unmastered prerequisites and never leaves 0 learning nodes", () => {
    const skipAttempt = {
      nodes: [
        makeNode(1, { initialStatus: "learning" }),
        makeNode(2, { initialStatus: "mastered" }), // Prerequisite PY01 not mastered!
        makeNode(3),
        makeNode(4),
        makeNode(5),
      ],
    };
    const skipRes = validateAndNormalizeRoadmap(skipAttempt, { domainTitle: "Python" });
    assert.equal(skipRes.ok, true);
    if (skipRes.ok) {
      assert.equal(skipRes.value.nodeProgress.PY01.status, "learning");
      assert.equal(skipRes.value.nodeProgress.PY02.status, "locked");
      assert.equal(skipRes.value.recommendedStartNodeCode, "PY01");
    }

    const allMastered = {
      nodes: [
        makeNode(1, { initialStatus: "mastered" }),
        makeNode(2, { initialStatus: "mastered" }),
        makeNode(3, { initialStatus: "mastered" }),
        makeNode(4, { initialStatus: "mastered" }),
        makeNode(5, { initialStatus: "mastered" }),
      ],
    };
    const allRes = validateAndNormalizeRoadmap(allMastered, { domainTitle: "Python" });
    assert.equal(allRes.ok, true);
    if (allRes.ok) {
      assert.equal(allRes.value.nodeProgress.PY05.status, "learning");
      assert.equal(allRes.value.recommendedStartNodeCode, "PY05");
    }
  });

  it("rejects roadmaps with <5 or >6 nodes, cyclic DAGs, self-dependencies, or missing questions", () => {
    // Only 4 nodes
    assert.equal(
      validateAndNormalizeRoadmap(
        { nodes: [makeNode(1), makeNode(2), makeNode(3), makeNode(4)] },
        { domainTitle: "Python" }
      ).ok,
      false
    );

    // Cycle: PY02 <-> PY03
    const cyclic = {
      nodes: [
        makeNode(1, { prerequisites: [] }),
        makeNode(2, { prerequisites: ["PY01", "PY03"] }),
        makeNode(3, { prerequisites: ["PY02"] }),
        makeNode(4, { prerequisites: ["PY03"] }),
        makeNode(5, { prerequisites: ["PY04"] }),
      ],
    };
    const cyclicRes = validateAndNormalizeRoadmap(cyclic, { domainTitle: "Python" });
    assert.equal(cyclicRes.ok, false);
    if (!cyclicRes.ok) {
      assert.match(cyclicRes.reason, /cycle/);
    }

    // Self-dependency
    const selfDep = {
      nodes: [
        makeNode(1, { prerequisites: [] }),
        makeNode(2, { prerequisites: ["PY02"] }),
        makeNode(3),
        makeNode(4),
        makeNode(5),
      ],
    };
    assert.equal(validateAndNormalizeRoadmap(selfDep, { domainTitle: "Python" }).ok, false);

    // Unknown prerequisite
    const unknownPrereq = {
      nodes: [
        makeNode(1, { prerequisites: [] }),
        makeNode(2, { prerequisites: ["NON_EXISTENT"] }),
        makeNode(3),
        makeNode(4),
        makeNode(5),
      ],
    };
    assert.equal(validateAndNormalizeRoadmap(unknownPrereq, { domainTitle: "Python" }).ok, false);

    // Missing application question
    const missingApp = {
      nodes: [
        makeNode(1, {
          questions: [
            { questionId: "q1", checkType: "concept", promptToStudent: "c" },
            { questionId: "q2", checkType: "boundary", promptToStudent: "b" },
            { questionId: "q3", checkType: "boundary", promptToStudent: "b2" },
          ],
        }),
        makeNode(2),
        makeNode(3),
        makeNode(4),
        makeNode(5),
      ],
    };
    assert.equal(validateAndNormalizeRoadmap(missingApp, { domainTitle: "Python" }).ok, false);
  });

  it("converges deterministic starting node for preset SQL answers and reconciles contradictory diagnosisSummary", () => {
    const contradictorySqlRoadmap = {
      diagnosisSummary: "推荐从 SQL01 起步，并将 SQL03 与 SQL06 标为已掌握。",
      sandboxMode: "sql",
      sandboxLanguage: "sql",
      track: { slug: "sql-core", title: "SQL 与关系数据库" },
      nodes: [
        makeNode(1, { code: "SQL01", prerequisites: [], initialStatus: "learning" }),
        makeNode(2, { code: "SQL02", prerequisites: ["SQL01"], initialStatus: "locked" }),
        makeNode(3, { code: "SQL03", prerequisites: ["SQL02"], initialStatus: "mastered" }),
        makeNode(4, { code: "SQL04", prerequisites: ["SQL03"], initialStatus: "locked" }),
        makeNode(5, { code: "SQL05", prerequisites: ["SQL04"], initialStatus: "locked" }),
        makeNode(6, { code: "SQL06", prerequisites: ["SQL05"], initialStatus: "mastered" }),
      ],
    };

    const allCorrectHints = [
      { questionId: "q1", checkType: "concept" as const, prompt: "p1", userAnswer: "C.", isCorrectHint: true },
      { questionId: "q2", checkType: "boundary" as const, prompt: "p2", userAnswer: "A.", isCorrectHint: true },
      { questionId: "q3", checkType: "application" as const, prompt: "p3", userAnswer: "D.", isCorrectHint: true },
    ];

    const res1 = validateAndNormalizeRoadmap(contradictorySqlRoadmap, {
      domainTitle: "SQL 与关系数据库",
      sandboxMode: "sql",
      language: "sql",
      quizAnswers: allCorrectHints,
    });
    assert.equal(res1.ok, true);
    if (res1.ok) {
      assert.equal(res1.value.recommendedStartNodeCode, "SQL03");
      assert.equal(res1.value.nodeProgress.SQL01.status, "mastered");
      assert.equal(res1.value.nodeProgress.SQL02.status, "mastered");
      assert.equal(res1.value.nodeProgress.SQL03.status, "learning");
      assert.equal(res1.value.nodeProgress.SQL06.status, "locked");
      assert.match(res1.value.diagnosisSummary, /SQL03/);
      assert.doesNotMatch(res1.value.diagnosisSummary, /将 SQL03 与 SQL06 标为已掌握/);
    }

    // Without preset hints (custom topic), contradictory diagnosisSummary still reconciles
    const resCustom = validateAndNormalizeRoadmap(contradictorySqlRoadmap, {
      domainTitle: "SQL 与关系数据库",
      sandboxMode: "sql",
      language: "sql",
    });
    assert.equal(resCustom.ok, true);
    if (resCustom.ok) {
      assert.equal(resCustom.value.recommendedStartNodeCode, "SQL01");
      assert.equal(resCustom.value.nodeProgress.SQL03.status, "locked");
      assert.doesNotMatch(resCustom.value.diagnosisSummary, /将 SQL03 与 SQL06 标为已掌握/);
    }
  });
});

describe("buildGenerateRoadmapPrompts difficulty gradient", () => {
  const baseQuizAnswers = [
    {
      questionId: "q-concept-1",
      checkType: "concept" as const,
      prompt: "变量是什么？",
      userAnswer: "不太清楚，可能是存东西的盒子。",
    },
  ];

  it("mandates a zero-base first chapter and monotonic per-chapter difficulty ramp", () => {
    const { system, user } = buildGenerateRoadmapPrompts({
      domainTitle: "Python 编程",
      quizAnswers: baseQuizAnswers,
    });
    assert.match(system, /零基础入门章/);
    assert.match(system, /难度与深度逐章严格递增/);
    assert.match(system, /由易到难/);
    assert.match(system, /仍按零基础编写/);
    assert.match(system, /第一章 starterCode 为 3~6 行/);
    assert.match(user, /Python 编程/);
    assert.match(user, /变量是什么？/);
  });

  it("marks SQL01 as the zero-base entry chapter for the preset SQL track", () => {
    const { system } = buildGenerateRoadmapPrompts({
      domainId: "sql",
      domainTitle: "SQL 与关系数据库",
      sandboxMode: "sql",
      quizAnswers: baseQuizAnswers,
    });
    assert.match(system, /SQL01 是零基础入门章/);
    assert.match(system, /students\(student_no/);
  });
});
