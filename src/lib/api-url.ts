const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/+$/, "");

/**
 * 同源默认回退 `/api/*`；静态托管到 Qoder Sites 时由构建期 NEXT_PUBLIC_API_BASE
 * 指向站点内置 Edge Function（/functions/v1/app）。
 */
export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}