package cn.shiyuan;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Locale;

/** Pure JS builder for in-page ad cleanup. Keeps the WebView injection logic out of MainActivity. */
final class AdBlockManager {
    private AdBlockManager() {}

    static boolean hasRules(String adSel, String adImg, String adText) {
        return (adSel != null && !adSel.trim().isEmpty())
                || (adImg != null && !adImg.trim().isEmpty())
                || (adText != null && !adText.trim().isEmpty());
    }

    static String buildApplyJs(String adSel, String adImg, String adText) {
        JSONObject cfg = new JSONObject();
        try {
            JSONArray sels = new JSONArray();
            for (String line : (adSel == null ? "" : adSel).split("\n")) {
                String t = line.trim();
                if (!t.isEmpty()) sels.put(t);
            }
            JSONArray imgs = new JSONArray();
            for (String line : (adImg == null ? "" : adImg).split("[\n,，;；]+")) {
                String t = line.trim().toLowerCase(Locale.US);
                if (!t.isEmpty()) imgs.put(t);
            }
            JSONArray texts = new JSONArray();
            for (String line : (adText == null ? "" : adText).split("[\n,，;；]+")) {
                String t = line.trim();
                if (!t.isEmpty()) texts.put(t);
            }
            cfg.put("sel", sels);
            cfg.put("img", imgs);
            cfg.put("text", texts);
        } catch (Exception ignored) {}
        return "(function(cfg){"
                + "window.__syAdDisabled=false;"
                + "var sel=cfg.sel||[],imgs=cfg.img||[],texts=cfg.text||[];"
                + "function ensureStyle(){try{var css=sel.map(function(s){return s+'{display:none!important}';}).join('\\n');var st=document.getElementById('__syAdCss');if(!st){st=document.createElement('style');st.id='__syAdCss';(document.documentElement||document.head||document).appendChild(st);}if(st.textContent!==css)st.textContent=css;}catch(e0){}}"
                + "function hide(el){if(!el||el===document.documentElement||el===document.body)return 0;try{if(el.__syAdHidden)return 0;el.__syAdHidden=1;el.__syAdOrigDisplay=el.style.getPropertyValue('display')||'';el.__syAdOrigHidden=!!(el.hasAttribute&&el.hasAttribute('hidden'));el.style.setProperty('display','none','important');if(el.setAttribute)el.setAttribute('hidden','');var arr=window.__syAdHiddenEls=window.__syAdHiddenEls||[];arr.push(el);return 1;}catch(e){return 0;}}"
                + "function hiddenAncestor(el){var p=el;while(p&&p!==document.body){if(p.__syAdHidden)return true;p=p.parentElement;}return false;}"
                + "function scanImgs(root){if(!imgs.length||!root||!root.querySelectorAll)return 0;var n=0;var all=root.querySelectorAll('img');for(var a=0;a<all.length;a++){var im=all[a];if(hiddenAncestor(im))continue;var src=String(im.currentSrc||im.src||im.getAttribute('src')||im.getAttribute('data-src')||'').toLowerCase();for(var b=0;b<imgs.length;b++){if(imgs[b]&&src.indexOf(imgs[b])>=0){n+=hide(im);break;}}}return n;}"
                + "function scanText(root){if(!texts.length||!root)return 0;var n=0;try{var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null,false);var node;while(node=w.nextNode()){var t=String(node.nodeValue||'').trim();if(!t||t.length>800)continue;var hit=false;for(var d=0;d<texts.length;d++){if(texts[d]&&t.indexOf(texts[d])>=0){hit=true;break;}}if(!hit)continue;var el=node.parentElement;if(!el||hiddenAncestor(el))continue;var p=el,done=false;while(p&&p!==document.body&&p!==document.documentElement){try{var cs=window.getComputedStyle(p);if(cs.position==='fixed'||cs.position==='absolute'){n+=hide(p);done=true;break;}}catch(e2){}if(!p.parentElement||p.parentElement===document.body)break;p=p.parentElement;}if(!done)n+=hide(el);}}catch(e1){}return n;}"
                + "function apply(){if(window.__syAdDisabled)return 0;ensureStyle();var n=0;for(var i=0;i<sel.length;i++){try{var list=document.querySelectorAll(sel[i]);for(var j=0;j<list.length;j++)n+=hide(list[j]);}catch(e){}}n+=scanImgs(document);n+=scanText(document.body||document.documentElement);return n;}"
                + "window.__syAdApply=apply;"
                + "try{if(window.__syAdObs){window.__syAdObs.disconnect();window.__syAdObs=null;}}catch(e3){}"
                + "if(sel.length||imgs.length||texts.length){try{window.__syAdObs=new MutationObserver(function(){clearTimeout(window.__syAdTimer);window.__syAdTimer=setTimeout(function(){if(window.__syAdDisabled)return;try{apply();}catch(e4){}},450);});window.__syAdObs.observe(document,{childList:true,subtree:true});}catch(e5){}}"
                + "return apply();"
                + "})(" + cfg.toString() + ")";
    }

    static String buildDisableJs() {
        return "(function(){"
                + "window.__syAdDisabled=true;"
                + "try{if(window.__syAdTimer){clearTimeout(window.__syAdTimer);window.__syAdTimer=0;}}catch(e){}"
                + "try{if(window.__syAdObs){window.__syAdObs.disconnect();window.__syAdObs=null;}}catch(e2){}"
                + "try{var st=document.getElementById('__syAdCss');if(st&&st.parentNode)st.parentNode.removeChild(st);}catch(e4){}"
                + "var a=window.__syAdHiddenEls||[];var n=0;for(var i=0;i<a.length;i++){var el=a[i];if(!el)continue;try{if(el.__syAdHidden){el.__syAdHidden=0;var d=el.__syAdOrigDisplay||'';if(d)el.style.setProperty('display',d);else el.style.removeProperty('display');if(el.removeAttribute&&!el.__syAdOrigHidden)el.removeAttribute('hidden');n++;}}catch(e3){}}"
                + "window.__syAdHiddenEls=[];return n;"
                + "})()";
    }

    static String buildPreviewJs(String selector) {
        return "(function(sel){var els=[];try{els=Array.prototype.slice.call(document.querySelectorAll(sel));}catch(e){}"
                + "var arr=window.__syAdPreviewEls=window.__syAdPreviewEls||[];var n=0;"
                + "for(var i=0;i<els.length;i++){var el=els[i];if(!el||el===document.documentElement||el===document.body)continue;"
                + "if(el.__syAdPreviewHidden||el.__syAdHidden)continue;"
                + "try{el.__syAdPreviewOrigDisplay=el.style.getPropertyValue('display')||'';el.__syAdPreviewHidden=1;el.style.setProperty('display','none','important');arr.push(el);n++;}catch(e2){}}"
                + "return n;})(" + JSONObject.quote(selector == null ? "" : selector) + ")";
    }

    static String buildPreviewClearJs() {
        return "(function(){var arr=window.__syAdPreviewEls||[];var n=0;for(var i=0;i<arr.length;i++){var el=arr[i];if(!el)continue;"
                + "try{if(el.__syAdPreviewHidden){el.__syAdPreviewHidden=0;if(!el.__syAdHidden){var d=el.__syAdPreviewOrigDisplay||'';if(d)el.style.setProperty('display',d);else el.style.removeProperty('display');}n++;}}catch(e){}}"
                + "window.__syAdPreviewEls=[];return n;})()";
    }
}
