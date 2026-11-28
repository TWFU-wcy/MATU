import { LOCALE_STORAGE_KEY } from "@/lib/i18n/config";

/** 首帧前落定界面语言，避免刷新时先闪中文再切英文 */
const script = `(function(){try{var l=localStorage.getItem("${LOCALE_STORAGE_KEY}");var en=l==="en";var r=document.documentElement;r.setAttribute("data-locale",en?"en":"zh");if(en)r.lang="en";}catch(e){document.documentElement.setAttribute("data-locale","zh");}})();`;

export function LocaleScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
