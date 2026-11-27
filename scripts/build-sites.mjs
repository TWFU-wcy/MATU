import { access, cp, rename, rm } from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";

/**
 * Qoder Sites 静态部署产物：
 * - 临时让 App Router 的 /api 路由不参与构建（改名为私有目录 _api_disabled）。
 * - 以 MATU_STATIC_EXPORT=1 触发 next.config 的 output: "export"。
 * - 生成 out/（trailingSlash=false，输出 setup.html 等真实文件）。
 */
const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const parkedDir = path.join(root, "src", "app", "_api_disabled");
const outDir = path.join(root, "out");
const buildDir = path.join(root, ".next-sites");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

if (await exists(parkedDir)) {
  console.error("[build-sites] src/app/_api_disabled already exists; refusing to continue.");
  process.exit(1);
}

await rm(outDir, { recursive: true, force: true });
// 清理上一次 dev/build 生成的校验器，避免其仍引用临时移走的 /api 路由。
await rm(path.join(root, ".next", "dev", "types"), { recursive: true, force: true });
await rename(apiDir, parkedDir);

let status = 1;
try {
  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      MATU_STATIC_EXPORT: "1",
      NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE || "/functions/v1/app",
    },
  });
  status = result.status ?? 1;
} finally {
  await rename(parkedDir, apiDir);
}

if (status !== 0) {
  console.error("[build-sites] next build failed.");
  process.exit(status);
}

// 自定义 distDir 时 Next 把静态导出直接写进 distDir；复制到干净的 out/ 供站点上传。
await rm(outDir, { recursive: true, force: true });
await cp(buildDir, outDir, { recursive: true });

const required = ["index.html", "setup.html", "learn.html", "review.html", "404.html", "sql-wasm.wasm"];
for (const file of required) {
  if (!(await exists(path.join(outDir, file)))) {
    console.error(`[build-sites] missing expected artifact: out/${file}`);
    process.exit(1);
  }
}

console.log("[build-sites] static export ready in out/");