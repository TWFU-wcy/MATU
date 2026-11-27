/**
 * 仅在 Qoder Sites 静态导出时注入（MATU_STATIC_EXPORT=1）：
 * Edge Function 站点缺少无扩展名路径重写，而 Next 静态导出会生成 setup.html 等真实文件。
 * 深层链接若落到 SPA 回退的 index.html，在首帧前把 /setup 改写到 /setup.html。
 * 普通 next dev / next build 不渲染该脚本。
 */
const STATIC_ROUTES = ["/setup", "/learn", "/review"];
const VALID_HTML_ROUTES = ["/index.html", "/404.html", "/setup.html", "/learn.html", "/review.html"];

const script = `(function(){try{var p=location.pathname.replace(/\\/+$/,"");if(!p||p==="/"||p==="/404")return;if(p.indexOf("/_next/")===0||p.indexOf("/functions/")===0||p.indexOf("/api/")===0)return;if(${JSON.stringify(
  VALID_HTML_ROUTES
)}.indexOf(p)>=0)return;if(${JSON.stringify(
  STATIC_ROUTES
)}.indexOf(p)>=0){location.replace(p+".html");return;}if(/\\.[a-z0-9]{1,8}$/i.test(p)&&!/\\.html?$/i.test(p))return;location.replace("/404.html");}catch(e){}})();`;

export function StaticRouteShim() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}