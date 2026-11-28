/**
 * 将上游模型 id 转为适合展示的名称，仅做格式化，不臆造模型。
 * 例：deepseek-v4.1-flash-1017 -> DeepSeek V4.1 Flash；qwen-plus -> Qwen Plus
 */
const VENDOR_NAMES: Record<string, string> = {
  deepseek: "DeepSeek",
  qwen: "Qwen",
  glm: "GLM",
  moonshot: "Moonshot",
  kimi: "Kimi",
  doubao: "Doubao",
  llama: "Llama",
  gpt: "GPT",
  claude: "Claude",
  gemini: "Gemini",
};

const DATE_SUFFIX_PATTERN = /[-_]\d{4,}$/;
const SAFE_ID_PATTERN = /^[A-Za-z0-9._-]+$/;

export function formatModelName(raw: string | null | undefined): string | null {
  const id = raw?.trim();
  if (!id) return null;
  if (id.length > 64 || !SAFE_ID_PATTERN.test(id)) return id;

  const tokens = id.replace(DATE_SUFFIX_PATTERN, "").split(/[-_]+/).filter(Boolean).slice(0, 6);
  const parts = tokens.map((token) => {
    const lower = token.toLowerCase();
    return VENDOR_NAMES[lower] ?? token.charAt(0).toUpperCase() + token.slice(1);
  });

  const label = parts.join(" ");
  return label || id;
}
