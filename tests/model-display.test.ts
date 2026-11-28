import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatModelName } from "../src/lib/model-display.ts";

describe("model display name formatting", () => {
  it("turns vendor model ids into readable names", () => {
    assert.equal(formatModelName("deepseek-v4.1-flash-1017"), "DeepSeek V4.1 Flash");
    assert.equal(formatModelName("deepseek-chat"), "DeepSeek Chat");
    assert.equal(formatModelName("qwen-plus"), "Qwen Plus");
    assert.equal(formatModelName("qwen3-max"), "Qwen3 Max");
    assert.equal(formatModelName("qwen_plus_latest"), "Qwen Plus Latest");
  });

  it("strips only trailing date-like suffixes", () => {
    assert.equal(formatModelName("deepseek-reasoner-2025"), "DeepSeek Reasoner");
    assert.equal(formatModelName("gpt-4o-mini"), "GPT 4o Mini");
    assert.equal(formatModelName("glm-4-flashx"), "GLM 4 Flashx");
  });

  it("returns null for missing values and raw text for unsafe ids", () => {
    assert.equal(formatModelName(undefined), null);
    assert.equal(formatModelName(""), null);
    assert.equal(formatModelName("   "), null);
    assert.equal(formatModelName("model/<script>"), "model/<script>");
    assert.equal(formatModelName("x".repeat(65)), "x".repeat(65));
  });
});
