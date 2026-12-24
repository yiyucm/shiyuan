package cn.shiyuan;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;

/** Pure JS builder for in-page ad cleanup. Keeps WebView injection logic out of MainActivity. */
final class AdBlockManager {
    private AdBlockManager() {}

    private static JSONArray arr(List<String> list) {
        JSONArray a = new JSONArray();
        if (list != null) for (String s : list) {
            String t = s == null ? "" : s.trim();
            if (!t.isEmpty()) a.put(t);
        }
        return a;
    }

    static String buildApplyJs(List<String> selectors, List<String> keep) {
        JSONObject cfg = new JSONObject();
        try {
            cfg.put("sel", arr(selectors));
            cfg.put("keep", arr(keep));
        } catch (Exception ignored) {}
        return "(function(cfg){"
                + "window.__syAdDisabled=false;"
                + "var sel=cfg.sel||[],keep=cfg.keep||[];"
                + "function ensureStyle(){try{var st=document.getElementById('__syAdCss');var css=keep.length?'':sel.map(function(s){return s+'{display:none!important}';}).join('\\n');if(!css){if(st&&st.parentNode)st.parentNode.removeChild(st);return false;}if(!st){st=document.createElement('style');st.id='__syAdCss';(document.documentElement||document.head||document).appendChild(st);}if(st.textContent!==css)st.textContent=css;return true;}catch(e0){return false;}}"
                + "function kept(el){for(var i=0;i<keep.length;i++){try{if(el.matches&&el.matches(keep[i]))return true;if(el.closest&&el.closest(keep[i]))return true;if(el.querySelector&&el.querySelector(keep[i]))return true;}catch(e){}}return false;}"
                + "function hide(el){if(!el||el===document.documentElement||el===document.body)return 0;try{if(el.__syAdHidden)return 0;if(kept(el))return 0;el.__syAdHidden=1;el.__syAdOrigDisplay=el.style.getPropertyValue('display')||'';el.__syAdOrigHidden=!!(el.hasAttribute&&el.hasAttribute('hidden'));el.style.setProperty('display','none','important');if(el.setAttribute)el.setAttribute('hidden','');var arr=window.__syAdHiddenEls=window.__syAdHiddenEls||[];arr.push(el);return 1;}catch(e){return 0;}}"
                + "function apply(asJson){if(window.__syAdDisabled)return asJson?'{\"ok\":0,\"total\":0,\"counts\":[],\"css\":false}':0;var css=ensureStyle();var counts=[],total=0;for(var i=0;i<sel.length;i++){var n=0;try{var list=document.querySelectorAll(sel[i]);for(var j=0;j<list.length;j++)n+=hide(list[j]);}catch(e){}counts.push(n);total+=n;}window.__syAdHits=counts;if(window.__syAdDiag)window.__syAdDiag={total:total,counts:counts,css:css,sel:sel.length};if(asJson)return JSON.stringify({ok:1,total:total,counts:counts,css:css,style:!!document.getElementById('__syAdCss')});return total;}"
                + "window.__syAdApply=apply;"
                + "try{if(window.__syAdObs){window.__syAdObs.disconnect();window.__syAdObs=null;}}catch(e3){}"
                + "if(sel.length){try{window.__syAdObs=new MutationObserver(function(){clearTimeout(window.__syAdTimer);window.__syAdTimer=setTimeout(function(){if(window.__syAdDisabled)return;try{apply(false);}catch(e4){}},450);});window.__syAdObs.observe(document,{childList:true,subtree:true});}catch(e5){}}"
                + "return apply(true);"
                + "})(" + cfg.toString() + ")";
    }

    static String buildDisableJs() {
        return "(function(){"
                + "window.__syAdDisabled=true;"
                + "try{if(window.__syAdTimer){clearTimeout(window.__syAdTimer);window.__syAdTimer=0;}}catch(e){}"
                + "try{if(window.__syAdObs){window.__syAdObs.disconnect();window.__syAdObs=null;}}catch(e2){}"
                + "try{var st=document.getElementById('__syAdCss');if(st&&st.parentNode)st.parentNode.removeChild(st);}catch(e4){}"
                + "var a=window.__syAdHiddenEls||[];var n=0;for(var i=0;i<a.length;i++){var el=a[i];if(!el)continue;try{if(el.__syAdHidden){el.__syAdHidden=0;var d=el.__syAdOrigDisplay||'';if(d)el.style.setProperty('display',d);else el.style.removeProperty('display');if(el.removeAttribute&&!el.__syAdOrigHidden)el.removeAttribute('hidden');n++;}}catch(e3){}}"
                + "window.__syAdHiddenEls=[];window.__syAdHits=[];return n;"
                + "})()";
    }

    static String buildPreviewJs(String selector, List<String> keep) {
        JSONObject cfg = new JSONObject();
        try { cfg.put("sel", selector == null ? "" : selector); cfg.put("keep", arr(keep)); } catch (Exception ignored) {}
        return "(function(cfg){var els=[];try{els=Array.prototype.slice.call(document.querySelectorAll(cfg.sel));}catch(e){}"
                + "var arr=window.__syAdPreviewEls=window.__syAdPreviewEls||[];var n=0;var keep=cfg.keep||[];"
                + "function kept(el){for(var k=0;k<keep.length;k++){try{if(el.matches&&el.matches(keep[k]))return true;if(el.closest&&el.closest(keep[k]))return true;if(el.querySelector&&el.querySelector(keep[k]))return true;}catch(e){}}return false;}"
                + "for(var i=0;i<els.length;i++){var el=els[i];if(!el||el===document.documentElement||el===document.body)continue;"
                + "if(el.__syAdPreviewHidden||el.__syAdHidden||kept(el))continue;"
                + "try{el.__syAdPreviewOrigOutline=el.style.getPropertyValue('outline')||'';el.__syAdPreviewOrigOutlineOffset=el.style.getPropertyValue('outline-offset')||'';el.__syAdPreviewHidden=1;el.style.setProperty('outline','2px dashed #ff3b30','important');el.style.setProperty('outline-offset','2px','important');arr.push(el);n++;}catch(e2){}}"
                + "return n;})(" + cfg.toString() + ")";
    }

    static String buildPreviewClearJs() {
        return "(function(){var arr=window.__syAdPreviewEls||[];var n=0;for(var i=0;i<arr.length;i++){var el=arr[i];if(!el)continue;"
                + "try{if(el.__syAdPreviewHidden){el.__syAdPreviewHidden=0;if(!el.__syAdHidden){var o=el.__syAdPreviewOrigOutline||'';var f=el.__syAdPreviewOrigOutlineOffset||'';if(o)el.style.setProperty('outline',o);else el.style.removeProperty('outline');if(f)el.style.setProperty('outline-offset',f);else el.style.removeProperty('outline-offset');}n++;}}catch(e){}}"
                + "window.__syAdPreviewEls=[];return n;})()";
    }

    static String buildTestJs(String selector, List<String> keep) {
        JSONObject cfg = new JSONObject();
        try { cfg.put("sel", selector == null ? "" : selector); cfg.put("keep", arr(keep)); } catch (Exception ignored) {}
        return "(function(cfg){var out={ok:true,count:0,kept:0,samples:[]};try{var list=document.querySelectorAll(cfg.sel);out.count=list.length;for(var i=0;i<list.length&&i<200;i++){var el=list[i];var k=false;for(var j=0;j<(cfg.keep||[]).length;j++){try{if((el.matches&&el.matches(cfg.keep[j]))||(el.closest&&el.closest(cfg.keep[j]))){k=true;break;}}catch(e){}}if(k)out.kept++;else if(out.samples.length<3)out.samples.push(String(el.tagName||'').toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\\s+/).slice(0,3).join('.'):''));}}catch(e){out.ok=false;out.error=String(e&&e.message||e);}return JSON.stringify(out);})(" + cfg.toString() + ")";
    }
}
