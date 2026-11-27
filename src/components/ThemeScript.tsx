export const THEME_STORAGE_KEY = "matu-theme";

/**
 * 在首帧前落定主题：
 * - 所有终端默认浅色模式（防止移动浏览器按系统暗色自动反色/强制暗黑）
 * - 仅当用户显式存过 "dark" 或 "system" 时按对应偏好生效，并同步 <meta name="color-scheme"> 与 theme-color
 */
const script = `(function(){try{var k="${THEME_STORAGE_KEY}";var s=localStorage.getItem(k);var t=s==="dark"?"dark":s==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):"light";var root=document.documentElement;root.setAttribute("data-theme",t);root.style.colorScheme=t;var mc=document.querySelector('meta[name="color-scheme"]');if(mc)mc.setAttribute("content",t==="dark"?"dark":"light");var mt=document.querySelector('meta[name="theme-color"]');if(mt)mt.setAttribute("content",t==="dark"?"#080b12":"#e9eef6");}catch(e){var r=document.documentElement;r.setAttribute("data-theme","light");r.style.colorScheme="light";}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
