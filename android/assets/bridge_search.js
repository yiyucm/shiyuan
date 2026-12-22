/* [模块] 搜索地址检测 */
(function(){
var C=window.__SY_CORE; if(!C) return; var S=C.S;
var KEY_NAME_RE=/^(search[_-]?(key|word|field|txt|name|str|val)|keyword|key|q|wd|word|s|k|w|search|query|kw|wdkey|keys|find)$/i;
var NON_TEXT_RE=/^(hidden|checkbox|radio|submit|button|image|reset|file|password)$/i;
function absolutize(value,base){
  var v=String(value||"").trim();
  if(!v||/^(data:|mailto:|tel:|#|about:|blob:)/i.test(v)) return v;
  if(/^javascript\s*:/i.test(v)) return "";
  try{ return new URL(v,base).href; }catch(e){ return v; }
}
function syText(el,max){
  var t="";
  try{ t=String(el&&el.textContent||""); }catch(e){ t=""; }
  t=t.replace(/\s+/g," ").trim();
  return t.slice(0,max||100);
}
function pickSearchKeyField(fields,preferName){
  var list=(fields||[]).filter(function(f){ return f&&f.name; });
  if(!list.length) return -1;
  var named=function(f){ return KEY_NAME_RE.test(String(f.name).trim()); };
  var isText=function(f){ return !NON_TEXT_RE.test(String(f.type||"")); };
  if(preferName){
    var p=list.findIndex(function(f){ return String(f.name).trim()===String(preferName).trim(); });
    if(p>=0) return p;
  }
  var filled=[];
  list.forEach(function(f,i2){
    if(isText(f)&&String(f.value||"").trim()) filled.push({f:f,i:i2});
  });
  if(filled.length){
    var hit=filled.find(function(x){ return named(x.f); });
    return (hit||filled[0]).i;
  }
  var i=list.findIndex(function(f){ return named(f); });
  if(i>=0) return i;
  i=list.findIndex(function(f){ return isText(f); });
  return i>=0?i:0;
}
function isLikelySearchUrl(raw,base){
  var u;
  try{ u=new URL(String(raw||"").trim(),base||"https://x.invalid/"); }catch(e){ return false; }
  if(!/^https?:/i.test(u.href)) return false;
  var entries=Array.from(u.searchParams.entries());
  if(!entries.length) return false;
  if(entries.some(function(p){ return KEY_NAME_RE.test(String(p[0]).trim()); })) return true;
  if(/sear|find|query/i.test(u.pathname)) return true;
  return entries.length===1&&entries[0][1]!==""&&!/^\d+$/.test(entries[0][1]);
}
function buildSearchUrl(opt){
  opt=opt||{};
  var act=String(opt.action||"").trim();
  if(!act) return "";
  var list=(opt.fields||[]).filter(function(f){ return f&&f.name; });
  var keyIdx=pickSearchKeyField(list,opt.keyName);
  if(keyIdx<0) return "";
  var pairs=list.map(function(f,i){
    return encodeURIComponent(String(f.name))+"="+(i===keyIdx?"{{key}}":encodeURIComponent(String(f.value==null?"":f.value)));
  });
  var body=pairs.join("&");
  var isPost=String(opt.method||"GET").toUpperCase()==="POST";
  var gbk=/gbk|gb2312|gb18030/i.test(String(opt.charset||""));
  if(isPost){
    var po={method:"POST",body:body};
    if(gbk) po.charset="gbk";
    return act+","+JSON.stringify(po);
  }
  var url=act+(act.includes("?")?"&":"?")+body;
  return gbk?url+","+JSON.stringify({charset:"gbk"}):url;
}
function readFormRequest(form,base){
  if(!form||typeof form.querySelectorAll!=="function") return null;
  var rawAction=String(form.getAttribute("action")||"").trim();
  var action=rawAction?absolutize(rawAction,base)||rawAction:String(base||"");
  if(!action) return null;
  var method=String(form.getAttribute("method")||"GET").toUpperCase()==="POST"?"POST":"GET";
  var fields=[];
  var controls=form.querySelectorAll("input[name],select[name],textarea[name]");
  for(var idx=0;idx<controls.length;idx++){
    var c=controls[idx];
    var type=String(c.getAttribute("type")||c.tagName).toLowerCase();
    if(["submit","button","reset","image","file"].includes(type)) continue;
    var checked=typeof c.checked==="boolean"?c.checked:c.getAttribute("checked")!==null;
    if((type==="checkbox"||type==="radio")&&!checked) continue;
    var value="";
    if(c.tagName==="TEXTAREA") value=typeof c.value==="string"&&c.value!==""?String(c.value):c.textContent||"";
    else if(c.tagName==="SELECT"){
      value=typeof c.value==="string"&&c.value!==""?String(c.value):"";
      if(!value){
        var o=c.querySelector("option[selected]")||c.querySelector("option");
        value=o?(o.getAttribute("value")!=null?o.getAttribute("value"):o.textContent||""):"";
      }
    } else value=typeof c.value==="string"&&c.value!==""?String(c.value):c.getAttribute("value")||"";
    if((type==="checkbox"||type==="radio")&&value==="") value="on";
    fields.push({name:c.getAttribute("name"),value:value,type:type});
  }
  return {action:action,method:method,fields:fields};
}
function looksLikeSearchForm(form,preferName){
  if(!form||typeof form.querySelectorAll!=="function") return false;
  var controls=form.querySelectorAll("input[name],select[name],textarea[name]");
  for(var i=0;i<controls.length;i++){
    var name=String(controls[i].getAttribute("name")||"").trim();
    if(!name) continue;
    if(preferName&&name===String(preferName).trim()) return true;
    if(KEY_NAME_RE.test(name)) return true;
  }
  return false;
}
function searchRuleFromForm(form,base,charset,keyName){
  var req=readFormRequest(form,base);
  if(!req) return "";
  return buildSearchUrl({action:req.action,method:req.method,fields:req.fields,charset:charset,keyName:keyName});
}
function searchRuleFromHref(href,base,charset){
  var u;
  try{ u=new URL(String(href||"").trim(),base); }catch(e){ return ""; }
  if(!/^https?:/i.test(u.href)) return "";
  if(!isLikelySearchUrl(u.href,base)) return "";
  var entries=Array.from(u.searchParams.entries());
  if(!entries.length) return "";
  var fields=entries.map(function(p){ return {name:p[0],value:p[1],type:"text"}; });
  return buildSearchUrl({action:u.origin+u.pathname,method:"GET",fields:fields,charset:charset});
}
function detectSearchUrl(){
  if(!S.root||typeof S.root.querySelectorAll!=="function") return "";
  var prefer=S.searchTypedName||"";
  var forms=[];
  try{ forms=Array.prototype.slice.call(S.root.querySelectorAll("form")); }catch(e){ forms=[]; }
  var scored=[];
  for(var i=0;i<forms.length;i++){
    var f=forms[i];
    var score=0;
    var looks=false;
    try{ looks=looksLikeSearchForm(f,prefer); }catch(e){}
    if(looks) score+=60;
    try{
      var controls=f.querySelectorAll("input[name],select[name],textarea[name]");
      for(var j=0;j<controls.length;j++){
        var c=controls[j];
        var name=String(c.getAttribute("name")||"").trim();
        var type=String(c.getAttribute("type")||c.tagName||"").toLowerCase();
        if(type==="search") score+=25;
        if(name&&KEY_NAME_RE.test(name)) score+=20;
        if(type==="hidden"||type==="checkbox"||type==="radio"||type==="submit"||type==="button"||type==="reset"||type==="image"||type==="file") continue;
        score+=1;
      }
    }catch(e2){}
    if(f.querySelector&&f.querySelector('input[type="search"],input[type="text"]')) score+=5;
    scored.push({form:f,score:score});
  }
  scored.sort(function(a,b){ return b.score-a.score; });
  for(var k=0;k<scored.length;k++){
    var rule="";
    try{ rule=searchRuleFromForm(scored[k].form,S.baseUrl,S.charset,prefer); }catch(e3){ rule=""; }
    if(rule) return String(rule);
  }
  return "";
}
function detectSearchUrlFromLinks(){
  if(!S.root||typeof S.root.querySelectorAll!=="function") return "";
  var links=[];
  try{ links=Array.prototype.slice.call(S.root.querySelectorAll("a[href]"),0,2000); }catch(e){ return ""; }
  var scored=[];
  for(var i=0;i<links.length;i++){
    var a=links[i];
    var href="";
    try{ href=String(a.getAttribute("href")||"").trim(); }catch(e){}
    if(!href||href.charAt(0)==="#") continue;
    var text=syText(a,80);
    var score=0;
    if(/搜索|搜尋|search|搜/i.test(text)) score+=30;
    if(/search|query|keyword|find/i.test(href)) score+=15;
    var rule="";
    try{ rule=searchRuleFromHref(href,S.baseUrl,S.charset); }catch(e2){ rule=""; }
    if(rule) scored.push({rule:rule,score:score});
  }
  scored.sort(function(a,b){ return b.score-a.score; });
  return scored.length?String(scored[0].rule):"";
}
window.__SY=window.__SY||{};
window.__SY.detectSearchUrl=detectSearchUrl;
window.__SY.detectSearchUrlFromLinks=detectSearchUrlFromLinks;
})();
