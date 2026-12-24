package cn.shiyuan;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;

/** Pure JS builder for in-page ad cleanup. Keeps WebView injection logic out of MainActivity. */
final class AdBlockManager {
    private AdBlockManager() {}

    /** Delay before flushing DOM mutations; merges bursts of added nodes. */
    private static final int OBSERVE_DELAY_MS = 700;
    private static final int MAX_PENDING_NODES = 2000;

    private static JSONArray arr(List<String> list) {
        JSONArray a = new JSONArray();
        if (list != null) for (String s : list) {
            String t = s == null ? "" : s.trim();
            if (!t.isEmpty()) a.put(t);
        }
        return a;
    }

    /**
     * Shared whitelist/keep matcher used by apply, preview and test so the three
     * paths cannot drift apart. keepRoots is a cached snapshot of the keep roots
     * for fast path checks; the selector fallbacks stay as a safety net.
     */
    private static final String KEEP_JS =
            "function syAdKeepRoots(keep){var roots=[];if(!keep)return roots;for(var i=0;i<keep.length;i++){var k=keep[i];if(!k)continue;try{var l=document.querySelectorAll(k);for(var j=0;j<l.length;j++)roots.push(l[j]);}catch(e){}}return roots;}"
            + "function syAdKept(el,keep,roots){if(!el)return false;"
            + "if(roots){for(var r=0;r<roots.length;r++){var rt=roots[r];if(!rt)continue;try{if(rt===el||(rt.contains&&rt.contains(el))||(el.contains&&el.contains(rt)))return true;}catch(e0){}}}"
            + "if(!keep)return false;for(var i=0;i<keep.length;i++){var k=keep[i];if(!k)continue;try{if(el.matches&&el.matches(k))return true;if(el.closest&&el.closest(k))return true;if(el.querySelector&&el.querySelector(k))return true;}catch(e){}}return false;}";

    static String buildApplyJs(List<String> selectors, List<String> keep) {
        JSONObject cfg = new JSONObject();
        try {
            cfg.put("sel", arr(selectors));
            cfg.put("keep", arr(keep));
            cfg.put("delay", OBSERVE_DELAY_MS);
            cfg.put("maxPending", MAX_PENDING_NODES);
        } catch (Exception ignored) {}
        return "(function(cfg){"
                + "window.__syAdDisabled=false;"
                + "var sel=cfg.sel||[],keep=cfg.keep||[],delay=cfg.delay||700,maxPending=cfg.maxPending||2000;"
                + "var keepRoots=[];var pending=[];var pendingOverflow=false;"
                + "function ensureStyle(){try{var st=document.getElementById('__syAdCss');var css=keep.length?'':sel.map(function(s){return s+'{display:none!important}';}).join('\\n');if(!css){if(st&&st.parentNode)st.parentNode.removeChild(st);return false;}if(!st){st=document.createElement('style');st.id='__syAdCss';(document.documentElement||document.head||document).appendChild(st);}if(st.textContent!==css)st.textContent=css;return true;}catch(e0){return false;}}"
                + KEEP_JS
                + "function hide(el){if(!el||el===document.documentElement||el===document.body)return 0;try{if(el.__syAdHidden)return 1;if(syAdKept(el,keep,keepRoots))return 0;el.__syAdHidden=1;el.__syAdOrigDisplay=el.style.getPropertyValue('display')||'';el.__syAdOrigHidden=!!(el.hasAttribute&&el.hasAttribute('hidden'));el.style.setProperty('display','none','important');if(el.setAttribute)el.setAttribute('hidden','');var arr=window.__syAdHiddenEls=window.__syAdHiddenEls||[];arr.push(el);return 1;}catch(e){return 0;}}"
                + "function apply(asJson){if(window.__syAdDisabled)return asJson?'{\"ok\":0,\"total\":0,\"counts\":[],\"css\":false}':0;keepRoots=syAdKeepRoots(keep);window.__syAdKeepRoots=keepRoots;var css=ensureStyle();var counts=[],total=0;var seq=(window.__syAdSeq=(window.__syAdSeq||0)+1);for(var i=0;i<sel.length;i++){var n=0;try{var list=document.querySelectorAll(sel[i]);for(var j=0;j<list.length;j++){var el=list[j];if(hide(el)){n++;if(el.__syAdSeq!==seq){el.__syAdSeq=seq;total++;}}}}catch(e){}counts.push(n);}window.__syAdHits=counts;if(window.__syAdDiag)window.__syAdDiag={total:total,counts:counts,css:css,sel:sel.length};if(asJson)return JSON.stringify({ok:1,total:total,counts:counts,css:css,style:!!document.getElementById('__syAdCss')});return total;}"
                + "function insideKeepRoot(node){for(var r=0;r<keepRoots.length;r++){var rt=keepRoots[r];if(!rt)continue;try{if(rt===node||(rt.contains&&rt.contains(node)))return true;}catch(e){}}return false;}"
                + "function applyNode(root){if(!root||root.nodeType!==1)return 0;if(root.id==='__syAdCss')return 0;var canHide=root!==document.documentElement&&root!==document.body;if(canHide&&insideKeepRoot(root))return 0;var n=0;for(var i=0;i<sel.length;i++){try{if(canHide&&root.matches&&root.matches(sel[i]))n+=hide(root);var l=root.querySelectorAll?root.querySelectorAll(sel[i]):null;if(l)for(var j=0;j<l.length;j++)n+=hide(l[j]);}catch(e){}}return n;}"
                + "function flush(){window.__syAdTimer=0;if(window.__syAdDisabled){pending.length=0;pendingOverflow=false;return;}ensureStyle();keepRoots=syAdKeepRoots(keep);window.__syAdKeepRoots=keepRoots;if(pendingOverflow){pending.length=0;pendingOverflow=false;try{apply(false);}catch(e1){}return;}if(!pending.length)return;var nodes=pending.splice(0,pending.length);for(var i=0;i<nodes.length;i++){var nd=nodes[i];if(!nd)continue;var live=false;try{live=nd.isConnected!==undefined?!!nd.isConnected:!!(document.documentElement&&document.documentElement.contains(nd));}catch(e2){live=false;}if(!live)continue;try{applyNode(nd);}catch(e3){}}}"
                + "function onMutations(records){if(window.__syAdDisabled)return;var touched=false,styleGone=false;for(var i=0;i<records.length;i++){var rec=records[i];if(!rec)continue;var removed=rec.removedNodes;if(removed&&removed.length){for(var r=0;r<removed.length;r++){var rn=removed[r];if(!rn)continue;try{if(rn.id==='__syAdCss'||(rn.querySelector&&rn.querySelector('#__syAdCss'))){styleGone=true;break;}}catch(e0){}}}var added=rec.addedNodes;if(added&&added.length){for(var j=0;j<added.length;j++){var nd=added[j];if(!nd||nd.nodeType!==1)continue;if(nd.id==='__syAdCss')continue;if(pending.length<maxPending)pending.push(nd);else pendingOverflow=true;touched=true;}}}if(styleGone){try{ensureStyle();}catch(e1){}}if(touched||styleGone){try{if(window.__syAdTimer)clearTimeout(window.__syAdTimer);}catch(e2){}window.__syAdTimer=setTimeout(flush,delay);}}"
                + "window.__syAdApply=apply;"
                + "try{if(window.__syAdTimer){clearTimeout(window.__syAdTimer);window.__syAdTimer=0;}}catch(e0){}"
                + "try{if(window.__syAdObs){window.__syAdObs.disconnect();window.__syAdObs=null;}}catch(e3){}"
                + "pending.length=0;pendingOverflow=false;"
                + "if(sel.length){try{window.__syAdObs=new MutationObserver(onMutations);window.__syAdObs.observe(document,{childList:true,subtree:true});}catch(e5){}}"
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
                + "window.__syAdHiddenEls=[];window.__syAdHits=[];window.__syAdKeepRoots=[];return n;"
                + "})()";
    }

    static String buildPreviewJs(String selector, List<String> keep) {
        JSONObject cfg = new JSONObject();
        try { cfg.put("sel", selector == null ? "" : selector); cfg.put("keep", arr(keep)); } catch (Exception ignored) {}
        return "(function(cfg){var els=[];try{els=Array.prototype.slice.call(document.querySelectorAll(cfg.sel));}catch(e){}"
                + KEEP_JS
                + "var keep=cfg.keep||[];var keepRoots=syAdKeepRoots(keep);"
                + "var arr=window.__syAdPreviewEls=window.__syAdPreviewEls||[];var n=0;"
                + "for(var i=0;i<els.length;i++){var el=els[i];if(!el||el===document.documentElement||el===document.body)continue;"
                + "if(el.__syAdPreviewHidden||el.__syAdHidden||syAdKept(el,keep,keepRoots))continue;"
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
        return "(function(cfg){var out={ok:true,count:0,kept:0,samples:[]};try{"
                + KEEP_JS
                + "var keep=cfg.keep||[];var keepRoots=syAdKeepRoots(keep);var list=document.querySelectorAll(cfg.sel);out.count=list.length;"
                + "for(var i=0;i<list.length&&i<200;i++){var el=list[i];if(syAdKept(el,keep,keepRoots)){out.kept++;continue;}"
                + "if(out.samples.length<3)out.samples.push(String(el.tagName||'').toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\\s+/).slice(0,3).join('.'):''));}"
                + "}catch(e){out.ok=false;out.error=String(e&&e.message||e);}return JSON.stringify(out);})(" + cfg.toString() + ")";
    }
}
