/* [模块] XHR/fetch 接口采集与 JSON 规则候选 */
(function(){
var W=window;
var api=W.__SY=W.__SY||{};
var ST=api.__netState;
if(!ST){
  ST=api.__netState={items:[],seq:0,total:0,hooked:{xhr:false,fetch:false}};
}
var MAX_ITEMS=30,MAX_BODY=1048576,MAX_TOTAL=4194304,MAX_PREVIEW=200,MAX_CAND=10,SAMPLE=100;
var ALIASES={
  title:["title","name","bookname","articletitle","posttitle","headline","subject","caption","chaptertitle","chaptername"],
  author:["author","authorname","writer","creator","artist","penname"],
  link:["link","url","href","bookurl","chapterurl","tocurl","permalink","weburl","detailurl","articleurl","posturl","sourceurl","path"],
  image:["image","img","pic","picture","cover","coverurl","thumb","thumbnail","thumburl","poster","avatar","imgurl","imageurl","picurl","coverimg","bookcover","src"],
  bookUrl:["bookurl","url","link","href","detailurl","booklink"],
  chapterUrl:["chapterurl","url","link","href","path","chapterlink"],
  chapterList:["chapters","chapter","chapterlist","toc","catalog","catalogs","list","items","data","result","results","contents","episodes","eps"],
  chapterName:["name","title","chaptername","chaptertitle","cname","chapter"],
  content:["content","chaptercontent","text","body","html","article","articlecontent","txt","contenthtml","main"],
  desc:["description","desc","intro","introduction","summary","excerpt","abstract","synopsis","about"],
  date:["pubdate","date","time","publishtime","publishedat","createdat","updatedat","lastupdatetime","timestamp","datetime","publishdate"],
  kind:["kind","category","categories","type","genre","tags","tag","class","classname","section","cate"],
  wordCount:["wordcount","words","size","length","charcount"],
  lastChapter:["lastchapter","latestchapter","lastchaptername","newestchapter","latestchaptertitle","recentchapter","lastchaptertitle"],
  next:["next","nexturl","nextpage","nextchapter","nextcontenturl","nexttocurl"],
  list:["list","items","rows","records","articles","posts","books","chapters","toc","catalog","contents","episodes","eps","videos","sources","search","hits","docs","entries","feeds","stories","news","ranks","nodes","threads","result","results","data"],
  name:["name","title","bookname","chaptername"]
};
function has(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }
function str(v){ return v==null?"":String(v); }
function normKey(s){ return str(s).toLowerCase().replace(/[\s_\-]+/g,""); }
var NALIAS={};
for(var af in ALIASES){
  if(!has(ALIASES,af)) continue;
  var aa=ALIASES[af],nn=[];
  for(var ai=0;ai<aa.length;ai++) nn.push(normKey(aa[ai]));
  NALIAS[af]=nn;
}
function aliasesFor(field){ return NALIAS[field]||[normKey(field)]; }
function matchKeyScore(nk,aliases){
  if(!nk) return 0;
  var best=0;
  for(var i=0;i<aliases.length;i++){
    var a=aliases[i];
    if(!a) continue;
    if(nk===a) return 55;
    if(a.length>=3&&nk.length>=3&&(nk.indexOf(a)>=0||a.indexOf(nk)>=0)) best=Math.max(best,30);
  }
  return best;
}
function byteLen(s){
  s=str(s);
  try{ if(typeof TextEncoder!=="undefined") return new TextEncoder().encode(s).length; }catch(e){}
  var n=0;
  for(var i=0;i<s.length;i++){
    var c=s.charCodeAt(i);
    if(c<128) n+=1;
    else if(c<2048) n+=2;
    else if(c>=0xd800&&c<=0xdbff&&i+1<s.length){ n+=4; i++; }
    else n+=3;
  }
  return n;
}
function cutText(s,max){
  s=str(s);
  var total=byteLen(s);
  if(total<=max) return {text:s,bytes:total,cut:false};
  try{
    if(typeof TextEncoder!=="undefined"&&typeof TextDecoder!=="undefined"){
      var arr=new TextEncoder().encode(s);
      var dec=new TextDecoder("utf-8",{fatal:false});
      return {text:dec.decode(arr.subarray(0,max)),bytes:total,cut:true};
    }
  }catch(e){}
  var lo=0,hi=s.length;
  while(lo<hi){
    var mid=(lo+hi+1)>>1;
    if(byteLen(s.slice(0,mid))<=max) lo=mid; else hi=mid-1;
  }
  return {text:s.slice(0,lo),bytes:total,cut:true};
}
function previewOf(s,n){
  s=str(s).replace(/\s+/g," ").trim();
  if(s.length>n) s=s.slice(0,n)+"…";
  return s;
}
function absUrl(u){
  var s=str(u).trim();
  if(!s) return "";
  try{ return new URL(s,(W.location&&W.location.href)||undefined).href; }catch(e){ return s; }
}
function stripBom(s){
  s=str(s);
  if(s.charCodeAt(0)===0xfeff) s=s.slice(1);
  return s;
}
function stripPrefix(s){
  var t=stripBom(s).replace(/^\s+/,"");
  var guard=0;
  while(guard++<3){
    if(t.indexOf(")]}'")===0){ t=t.slice(4).replace(/^\s+/,""); continue; }
    if(/^while\s*\(\s*1\s*\)\s*;?/.test(t)){ t=t.replace(/^while\s*\(\s*1\s*\)\s*;?/,"").replace(/^\s+/,""); continue; }
    if(t.indexOf("/**/")===0){ t=t.slice(4).replace(/^\s+/,""); continue; }
    break;
  }
  return t;
}
function parseBody(text){
  var s=stripPrefix(text);
  if(!s) return {ok:false,kind:"",json:null,text:s};
  var first=s.charAt(0);
  if(first==="{"||first==="["){
    try{ return {ok:true,kind:"json",json:JSON.parse(s),text:s}; }catch(e){}
  }
  var s2=s.replace(/^[A-Za-z_$][\w$.]*\s*&&\s*/,"");
  var m=/^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(([\s\S]*)\)\s*;?\s*$/.exec(s2);
  if(m){
    var inner=m[2].trim();
    if(inner.charAt(0)==="{"||inner.charAt(0)==="["){
      try{ return {ok:true,kind:"jsonp",json:JSON.parse(inner),text:s,jsonpCallback:m[1]}; }catch(e){}
    }
  }
  return {ok:false,kind:"",json:null,text:s};
}
function looksJsonStart(s){
  var t=stripPrefix(s).trim();
  if(!t) return false;
  if(t.charAt(0)==="{"||t.charAt(0)==="[") return true;
  return /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\s*\(/.test(t);
}
function addItem(o){
  try{
    var text=str(o.text);
    var cut=cutText(text,MAX_BODY);
    var stored=cut.text;
    var sb=byteLen(stored);
    var item={
      id:String(++ST.seq),
      url:str(o.url),
      method:str(o.method||"GET").toUpperCase(),
      status:Number(o.status)||0,
      contentType:str(o.contentType||""),
      kind:o.kind||"json",
      size:Math.max(Number(o.size)||0,cut.bytes),
      time:Number(o.time)||Date.now(),
      duration:Number(o.duration)||0,
      preview:previewOf(stored,MAX_PREVIEW),
      truncated:!!o.truncated||cut.cut,
      parseOk:!!o.parseOk,
      jsonpCallback:o.jsonpCallback||"",
      text:stored,
      _bytes:sb
    };
    while(ST.items.length>=MAX_ITEMS||ST.total+sb>MAX_TOTAL){
      if(!ST.items.length) break;
      var old=ST.items.shift();
      ST.total-=old._bytes||0;
      if(ST.total<0) ST.total=0;
    }
    ST.items.push(item);
    ST.total+=sb;
    return item;
  }catch(e){ return null; }
}
function captureResponse(info,raw,meta){
  try{
    meta=meta||{};
    raw=str(raw);
    if(!raw) return null;
    var ct=str(info.contentType||"");
    var rawBytes=byteLen(raw);
    var fullBytes=meta.size!=null?Math.max(Number(meta.size)||0,rawBytes):rawBytes;
    var truncated=!!meta.truncated||fullBytes>MAX_BODY;
    var kind="text",parseOk=false,cb="";
    if(!truncated){
      var parsed=parseBody(raw);
      if(parsed.ok){ kind=parsed.kind; parseOk=true; cb=parsed.jsonpCallback||""; }
      else if(/json/i.test(ct)&&looksJsonStart(raw)){ kind="text"; }
      else return null;
    } else {
      if(!(/json/i.test(ct)||looksJsonStart(raw))) return null;
      kind="text";
    }
    return addItem({url:info.url,method:info.method,status:info.status,contentType:ct,kind:kind,text:raw,size:fullBytes,truncated:truncated,time:info.time||Date.now(),duration:info.duration||0,parseOk:parseOk,jsonpCallback:cb});
  }catch(e){ return null; }
}
function captureXhr(xhr){
  try{
    var info=xhr.__syNetReq||{};
    var url=info.url||"";
    if(!url) return;
    var status=0;
    try{ status=xhr.status|0; }catch(e){}
    var ct="";
    try{ ct=xhr.getResponseHeader("content-type")||""; }catch(e){}
    var rt="";
    try{ rt=str(xhr.responseType||""); }catch(e){}
    var text="";
    if(rt===""||rt==="text"){
      try{ text=xhr.responseText; }catch(e){ return; }
    } else if(rt==="json"){
      try{ var j=xhr.response; if(j==null) return; text=JSON.stringify(j); ct=ct||"application/json"; }catch(e){ return; }
    } else if(rt==="arraybuffer"){
      try{
        var ab=xhr.response;
        if(!ab) return;
        if(typeof TextDecoder!=="undefined") text=new TextDecoder("utf-8").decode(new Uint8Array(ab));
        else return;
      }catch(e){ return; }
    } else { return; }
    if(!text) return;
    captureResponse({url:url,method:info.method||"GET",status:status,contentType:ct,time:Date.now(),duration:info.start?Date.now()-info.start:0},text,{});
  }catch(e){}
}
function hookXhr(){
  var X=W.XMLHttpRequest;
  if(!X||!X.prototype) return;
  var p=X.prototype;
  if(typeof p.open==="function"&&!p.open.__syNetHook){
    var origOpen=p.open;
    var wrappedOpen=function(method,url){
      try{
        var u=url;
        if(u&&typeof u==="object"&&typeof u.url==="string") u=u.url;
        this.__syNetReq={method:str(method||"GET").toUpperCase(),url:absUrl(u),start:Date.now()};
      }catch(e){}
      return origOpen.apply(this,arguments);
    };
    wrappedOpen.__syNetHook=true;
    try{ p.open=wrappedOpen; }catch(e){}
  }
  if(typeof p.send==="function"&&!p.send.__syNetHook){
    var origSend=p.send;
    var wrappedSend=function(){
      var xhr=this,onEnd=null;
      try{
        if(xhr.__syNetReq) xhr.__syNetReq.start=Date.now();
        onEnd=function(){
          try{ xhr.removeEventListener("loadend",onEnd); }catch(e){}
          captureXhr(xhr);
        };
        xhr.addEventListener("loadend",onEnd);
      }catch(e){}
      try{ return origSend.apply(this,arguments); }
      catch(e){
        try{ if(onEnd) xhr.removeEventListener("loadend",onEnd); }catch(e2){}
        throw e;
      }
    };
    wrappedSend.__syNetHook=true;
    try{ p.send=wrappedSend; }catch(e){}
  }
  ST.hooked.xhr=true;
}
function shouldReadFetch(ct,len){
  var s=str(ct).toLowerCase();
  if(/^(image|audio|video|font)\//.test(s)) return false;
  if(/application\/(octet-stream|pdf|zip|wasm|protobuf|msgpack|event-stream)/.test(s)) return false;
  if(/text\/event-stream/.test(s)) return false;
  if(/(html|xml|css)/.test(s)&&len&&len>MAX_BODY) return false;
  return true;
}
function readFetchText(resp,clone,ct,len,done){
  var called=false;
  function finish(text,bytes,truncated,size){
    if(called) return;
    called=true;
    done(str(text),bytes,!!truncated,size);
  }
  try{
    if(clone.body&&typeof clone.body.getReader==="function"&&typeof TextDecoder!=="undefined"){
      var reader=clone.body.getReader();
      var chunks=[],bytes=0,truncated=false,finished=false;
      function assemble(){
        try{
          var buf=new Uint8Array(bytes),off=0;
          for(var i=0;i<chunks.length;i++){
            var c=chunks[i];
            buf.set(c,off);
            off+=c.length||c.byteLength||0;
          }
          var text="";
          var cs="utf-8";
          try{ var cm=/charset\s*=\s*["']?([\w-]+)/i.exec(str(ct)); if(cm) cs=cm[1]; }catch(e){}
          try{ text=new TextDecoder(cs,{fatal:false}).decode(buf); }catch(e){ try{ text=new TextDecoder("utf-8",{fatal:false}).decode(buf); }catch(e2){} }
          finish(text,bytes,truncated,Math.max(Number(len)||0,bytes));
        }catch(e){ finish("",bytes,true,Math.max(Number(len)||0,bytes)); }
      }
      function pump(){
        if(finished) return;
        var pr=reader.read().then(function(r){
          try{
            if(finished) return;
            if(!r||r.done){ finished=true; assemble(); return; }
            var chunk=r.value;
            if(chunk){
              var clen=chunk.length||chunk.byteLength||0;
              if(bytes+clen>MAX_BODY){
                var take=MAX_BODY-bytes;
                if(take>0) chunks.push(chunk.subarray?chunk.subarray(0,take):chunk.slice(0,take));
                bytes=MAX_BODY;
                truncated=true;
                finished=true;
                try{ reader.cancel(); }catch(e){}
                assemble();
                return;
              }
              chunks.push(chunk);
              bytes+=clen;
            }
            pump();
          }catch(e){ if(finished) return; finished=true; assemble(); }
        },function(){ if(finished) return; finished=true; assemble(); });
        if(pr&&typeof pr.then==="function") pr.then(null,function(){});
      }
      pump();
      return;
    }
  }catch(e){}
  try{
    var p=clone.text();
    if(p&&typeof p.then==="function"){
      var pr=p.then(function(t){
        try{
          var full=str(t);
          var fullBytes=byteLen(full);
          if(fullBytes>MAX_BODY){
            var cut=cutText(full,MAX_BODY);
            finish(cut.text,MAX_BODY,true,fullBytes);
          } else {
            finish(full,fullBytes,false,fullBytes);
          }
        }catch(e){ finish("",0,false,0); }
      },function(){ finish("",0,false,0); });
      if(pr&&typeof pr.then==="function") pr.then(null,function(){});
    } else finish("",0,false,0);
  }catch(e){ finish("",0,false,0); }
}
function hookFetch(){
  var orig=W.fetch;
  if(typeof orig!=="function"||orig.__syNetHook) return;
  var wrapped=function(input,init){
    var info={url:"",method:"GET",start:Date.now()};
    try{
      if(typeof input==="string"||(typeof URL!=="undefined"&&input instanceof URL)) info.url=absUrl(input);
      else if(input&&typeof input.url==="string") info.url=absUrl(input.url);
      else if(input&&typeof input.href==="string") info.url=absUrl(input.href);
      if(init&&init.method) info.method=str(init.method).toUpperCase();
      else if(input&&input.method) info.method=str(input.method).toUpperCase();
      else info.method="GET";
    }catch(e){}
    var ret;
    try{ ret=orig.apply(this,arguments); }catch(e){ throw e; }
    try{
      if(ret&&typeof ret.then==="function"){
        var pr=ret.then(function(resp){
          try{
            if(!resp||typeof resp.clone!=="function") return;
            var ct="";
            try{ ct=resp.headers&&resp.headers.get?str(resp.headers.get("content-type")||""):""; }catch(e){}
            var len=0;
            try{ len=Number(resp.headers&&resp.headers.get?resp.headers.get("content-length"):0)||0; }catch(e){}
            if(!shouldReadFetch(ct,len)) return;
            var clone=resp.clone();
            readFetchText(resp,clone,ct,len,function(text,bytes,truncated,size){
              try{
                if(!text) return;
                captureResponse({url:info.url,method:info.method,status:resp.status,contentType:ct,time:Date.now(),duration:Date.now()-info.start},text,{truncated:truncated,size:size});
              }catch(e){}
            });
          }catch(e){}
        },function(){});
        if(pr&&typeof pr.then==="function") pr.then(null,function(){});
      }
    }catch(e){}
    return ret;
  };
  wrapped.__syNetHook=true;
  try{ wrapped.toString=function(){ return orig.toString(); }; }catch(e){}
  try{ W.fetch=wrapped; }catch(e){}
  ST.hooked.fetch=true;
}
function installHooks(){
  try{ hookXhr(); }catch(e){}
  try{ hookFetch(); }catch(e){}
}
function findItem(id){
  var sid=str(id);
  for(var i=ST.items.length-1;i>=0;i--) if(ST.items[i].id===sid) return ST.items[i];
  return null;
}
function fieldOf(key,kind){
  var k=str(key).trim();
  var kk=str(kind).trim();
  if(!k&&!kk) return "list";
  if(!k) k=kk;
  var lower=k.toLowerCase();
  if(lower==="rulearticles") return "list";
  if(lower==="rulecontent") return "content";
  if(lower==="ruleimage") return "image";
  if(lower==="rulelink") return "link";
  if(lower==="ruletitle") return "title";
  if(lower==="rulepubdate") return "date";
  if(lower==="ruledescription") return "desc";
  if(lower==="rulenextpage"||lower==="rulenextarticles") return "next";
  var part=lower.split(".").pop();
  var p2=part.replace(/^rule/,"");
  var PART={list:"list",booklist:"list",chapterlist:"chapterList",name:"title",author:"author",kind:"kind",wordcount:"wordCount",lastchapter:"lastChapter",intro:"desc",coverurl:"image",bookurl:"bookUrl",chaptername:"chapterName",chapterurl:"chapterUrl",tocurl:"link",nexttocurl:"next",nextcontenturl:"next",title:"title",pubdate:"date",description:"desc",image:"image",link:"link",content:"content",date:"date",desc:"desc"};
  if(PART[p2]) return PART[p2];
  if(PART[part]) return PART[part];
  var kl=kk.toLowerCase();
  if(kl==="element"||kl==="batch") return "list";
  if(kl==="url") return "link";
  if(PART[kl]) return PART[kl];
  if(kl==="image") return "image";
  if(kl==="link") return "link";
  if(kl==="list") return "list";
  return p2||part||"title";
}
function joinPath(base,key){
  var k=str(key);
  if(/^[A-Za-z_$][\w$]*$/.test(k)) return base+"."+k;
  return base+"['"+k.replace(/\\/g,"\\\\").replace(/'/g,"\\'")+"']";
}
function valueScore(v,field){
  var s=typeof v==="string"?v:str(v);
  var t=s.trim();
  if(!t) return -20;
  var len=t.length;
  if(field==="link"||field==="bookUrl"||field==="chapterUrl"||field==="next"||field==="image"){
    if(/^(https?:)?\/\//i.test(t)||/^\/[^\/]/.test(t)||/^\.\.?\//.test(t)||/^[\w.-]+\.(html?|php|aspx?|jsp)(\?|#|$)/i.test(t)) return field==="image"?30:25;
    if(field==="image"&&/\.(jpe?g|png|gif|webp|bmp|svg)(\?|#|$)/i.test(t)) return 30;
    if(/^data:image\//i.test(t)) return field==="image"?10:-10;
    if(/^(javascript:|#|about:|mailto:)/i.test(t)) return -30;
    if(/^\d+$/.test(t)) return -10;
    if(/^[\w.-]+\/[\w./-]+$/.test(t)) return 10;
    return 0;
  }
  if(field==="content"){
    var sc=0;
    if(len>50) sc+=10;
    if(len>300) sc+=12;
    if(/<[a-z][\s\S]*>/i.test(t)) sc+=8;
    if(len<20) sc-=10;
    if(len>20000) sc-=8;
    return Math.max(-20,Math.min(30,sc));
  }
  if(field==="desc"){
    var sd=0;
    if(len>20) sd+=8;
    if(len>80) sd+=8;
    if(len>3000) sd-=8;
    return sd;
  }
  if(field==="date"){
    if(/^\d{10,13}$/.test(t)||/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(t)) return 20;
    if(!isNaN(Date.parse(t))) return 15;
    return 0;
  }
  if(field==="author"){
    var sa=0;
    if(len<=40) sa+=10;
    if(/[,，;；]/.test(t)) sa-=5;
    if(len>100) sa-=10;
    return sa;
  }
  if(field==="wordCount"||field==="kind") return len<=30?5:0;
  if(field==="chapterName"||field==="title"||field==="lastChapter"||field==="name"){
    var st=0;
    if(len<=120) st+=10; else st-=8;
    if(/<[a-z]/i.test(t)) st-=8;
    return st;
  }
  return len<=120?8:0;
}
function scorePathMatch(tokens,field){
  if(!tokens.length) return 0;
  var aliases=aliasesFor(field);
  var last=tokens[tokens.length-1];
  var lastScore=matchKeyScore(normKey(last),aliases);
  var ancScore=0;
  for(var i=0;i<tokens.length-1;i++) ancScore=Math.max(ancScore,matchKeyScore(normKey(tokens[i]),aliases));
  var s=Math.max(lastScore,ancScore?ancScore-15:0);
  if(!lastScore&&ancScore) s-=10;
  return Math.max(0,s);
}
var CONFLICT_FIELDS=["author","image","link","bookUrl","chapterUrl","date","content","desc","kind","wordCount","lastChapter","chapterName"];
function conflictPenalty(tokens,field){
  var penalty=0;
  for(var i=0;i<tokens.length-1;i++){
    var nk=normKey(tokens[i]);
    if(matchKeyScore(nk,aliasesFor(field))>=55) continue;
    for(var j=0;j<CONFLICT_FIELDS.length;j++){
      if(CONFLICT_FIELDS[j]===field) continue;
      if(matchKeyScore(nk,aliasesFor(CONFLICT_FIELDS[j]))>=55){ penalty-=20; break; }
    }
  }
  return penalty;
}
function scopeBonus(field,keyStr,mode){
  var k=str(keyStr).toLowerCase();
  if(mode==="root"){
    if(k.indexOf("rulebookinfo")===0||k.indexOf("rulecontent")===0) return 8;
    return 0;
  }
  if(mode==="item"){
    if(k.indexOf("rulesearch")===0||k.indexOf("ruleexplore")===0||k.indexOf("ruletoc")===0) return 8;
    if(field==="chapterName"||field==="chapterUrl"||field==="chapterList") return 5;
    return 4;
  }
  return 0;
}
function isChapterKey(nk){ return /chapter|toc|catalog|episode|(^|s)contents?$/.test(nk); }
function scoreList(c,targetField){
  var arr=c.array,len=arr.length;
  if(!len) return null;
  var objCount=0,strCount=0,sampleObj=null,fieldMap={},sampleStr="";
  for(var i=0;i<Math.min(len,20);i++){
    var el=arr[i];
    if(el&&typeof el==="object"&&!Array.isArray(el)){
      objCount++;
      if(!sampleObj) sampleObj=el;
      for(var f in el) if(has(el,f)) fieldMap[f]=1;
    } else if(typeof el==="string"){
      strCount++;
      if(!sampleStr) sampleStr=el;
    }
  }
  var isObj=objCount>0&&objCount>=len/2;
  var isStr=strCount>0&&strCount>=len/2;
  if(!isObj&&!isStr) return null;
  var nk=normKey(c.key);
  var aliases=aliasesFor(targetField==="chapterList"?"chapterList":"list");
  var keyScore=matchKeyScore(nk,aliases);
  var score=15;
  if(keyScore) score+=Math.round(keyScore*0.8);
  if(len>=2) score+=10;
  if(len>=5) score+=5;
  if(len>=20) score+=5;
  if(len===1) score-=20;
  if(isObj){
    score+=15;
    var fcount=0;
    for(var ff in fieldMap) if(has(fieldMap,ff)) fcount++;
    if(fcount>=3) score+=5;
    if(fcount<2) score-=5;
    var hint=0;
    for(var hf in fieldMap){
      if(!has(fieldMap,hf)) continue;
      var nh=normKey(hf);
      if(matchKeyScore(nh,aliasesFor("title"))>=30||matchKeyScore(nh,aliasesFor("link"))>=30||matchKeyScore(nh,aliasesFor("image"))>=30||matchKeyScore(nh,aliasesFor("author"))>=30) hint++;
    }
    if(hint) score+=8;
    if(targetField==="chapterList"){
      var chHint=0;
      for(var cf in fieldMap){
        if(!has(fieldMap,cf)) continue;
        var nc=normKey(cf);
        if(matchKeyScore(nc,aliasesFor("chapterName"))>=30||matchKeyScore(nc,aliasesFor("chapterUrl"))>=30) chHint++;
      }
      if(chHint>=1) score+=8;
    }
  }
  if(isStr&&targetField!=="chapterList") score-=15;
  score-=Math.min(18,Math.max(0,(c.depth||0)-1)*3);
  if(c.path==="$") score+=8;
  var chapterLike=isChapterKey(nk);
  if(targetField==="chapterList"){
    if(!chapterLike) score-=8;
  } else if(chapterLike) score-=18;
  if(/^(ads?|banner|banners|menu|menus|nav|navigation|config|configs|setting|settings|tags?|breadcrumb|links)$/.test(nk)) score-=12;
  if(/^(comments?|recommend|recommends)$/.test(nk)) score-=8;
  score=Math.max(0,Math.min(100,Math.round(score)));
  var fieldNames=[];
  for(var fn in fieldMap) if(has(fieldMap,fn)) fieldNames.push(fn);
  fieldNames=fieldNames.slice(0,6);
  var preview="";
  try{
    if(isObj) preview=previewOf(JSON.stringify(sampleObj),200);
    else preview=previewOf(sampleStr,160);
  }catch(e){ preview=""; }
  var reasonParts=[];
  if(c.path==="$") reasonParts.push("响应根数组");
  else if(keyScore>=55) reasonParts.push("键名 "+c.key+" 匹配"+(targetField==="chapterList"?"目录":"列表"));
  else if(keyScore) reasonParts.push("键名含列表语义");
  else reasonParts.push("嵌套数组");
  reasonParts.push(len+" 条"+(isObj?"对象":"字符串"));
  if(fieldNames.length) reasonParts.push("字段含 "+fieldNames.join("/"));
  return {rule:"@json:"+c.path,path:c.path,scope:"root",base:"",baseRule:"",score:score,reason:reasonParts.join("，"),preview:preview,count:len,type:isObj?"object":"string",_key:c.key,_depth:c.depth||0,array:arr};
}
function findLists(root,targetField){
  var out=[],visited=0;
  function visit(node,path,depth){
    if(!node||typeof node!=="object"||Array.isArray(node)) return;
    if(depth>8||visited>5000) return;
    for(var k in node){
      if(!has(node,k)) continue;
      if(++visited>5000) return;
      var v=node[k],p=joinPath(path,k);
      if(Array.isArray(v)) out.push({path:p,key:k,array:v,depth:depth+1});
      else if(v&&typeof v==="object") visit(v,p,depth+1);
    }
  }
  if(Array.isArray(root)) out.push({path:"$",key:"",array:root,depth:0});
  else if(root&&typeof root==="object") visit(root,"$",0);
  var res=[];
  for(var i=0;i<out.length;i++){
    var sc=scoreList(out[i],targetField);
    if(sc) res.push(sc);
  }
  return res;
}
function collectFieldMap(items,base){
  var map={};
  function walk(node,path,depth,tokens){
    if(!node||typeof node!=="object"||Array.isArray(node)) return;
    for(var k in node){
      if(!has(node,k)) continue;
      var v=node[k],p=joinPath(path,k),toks=tokens.concat([k]);
      if(v==null) continue;
      if(typeof v==="string"||typeof v==="number"||typeof v==="boolean"){
        if(typeof v==="string"&&!v.trim()) continue;
        var rec=map[p];
        if(!rec) rec=map[p]={path:p,key:k,tokens:toks,count:0,sample:v,type:typeof v};
        rec.count++;
      } else if(v&&typeof v==="object"&&!Array.isArray(v)){
        if(depth<3) walk(v,p,depth+1,toks);
      }
    }
  }
  for(var i=0;i<items.length;i++) walk(items[i],base,0,[]);
  return map;
}
function scoreFieldMap(map,total,scope,field,keyStr,baseList){
  var out=[];
  for(var p in map){
    if(!has(map,p)) continue;
    var r=map[p];
    var keyMatch=scorePathMatch(r.tokens,field);
    if(!keyMatch) continue;
    var vs=valueScore(r.sample,field);
    var coverage=total>0?r.count/total:0;
    var cov=Math.round(coverage*15);
    if(coverage<0.5) cov-=8;
    var depthPen=-Math.min(12,Math.max(0,r.tokens.length-1)*4);
    var conflict=conflictPenalty(r.tokens,field);
    var basePen=0;
    if(scope==="item"&&baseList&&baseList._key&&isChapterKey(normKey(baseList._key))&&field!=="chapterName"&&field!=="chapterUrl"&&field!=="chapterList") basePen=-25;
    var score=keyMatch+Math.max(-20,Math.min(30,vs))+cov+depthPen+conflict+basePen+scopeBonus(field,keyStr,scope);
    score=Math.max(0,Math.min(100,Math.round(score)));
    var reasonParts=[];
    reasonParts.push(keyMatch>=55?"键名 "+r.key+" 匹配":"上级键名匹配");
    reasonParts.push(scope==="item"?"相对列表项":"相对响应根");
    if(total>1) reasonParts.push(r.count+"/"+total+" 条有值");
    if(r.type==="number") reasonParts.push("数值");
    out.push({
      rule:"@json:"+r.path,path:r.path,scope:scope,
      base:scope==="item"&&baseList?baseList.path:"",
      baseRule:scope==="item"&&baseList?"@json:"+baseList.path:"",
      score:score,reason:reasonParts.join("，"),preview:previewOf(r.sample,160),count:r.count,total:total,type:r.type,_key:r.key
    });
  }
  return out;
}
function fieldCandidatesFromObject(obj,base,scope,total,field,keyStr,baseList){
  return scoreFieldMap(collectFieldMap([obj],base),total,scope,field,keyStr,baseList);
}
function fieldCandidatesFromArray(arr,baseList,field,keyStr){
  var sampled=arr.slice(0,Math.min(arr.length,SAMPLE));
  var objs=[];
  for(var i=0;i<sampled.length;i++){
    var el=sampled[i];
    if(el&&typeof el==="object"&&!Array.isArray(el)) objs.push(el);
  }
  if(!objs.length) return [];
  return scoreFieldMap(collectFieldMap(objs,"$"),sampled.length,"item",field,keyStr,baseList);
}
function stringItemCandidates(arr,baseList,field,keyStr){
  var total=arr.length,sampled=Math.min(total,SAMPLE),count=0,sample="";
  for(var i=0;i<sampled;i++){
    var s=str(arr[i]);
    if(s.trim()){ count++; if(!sample) sample=s; }
  }
  if(!count) return [];
  var vs=valueScore(sample,field);
  if(field==="content"&&sample.length<20) return [];
  if((field==="link"||field==="image"||field==="bookUrl"||field==="chapterUrl")&&vs<=0) return [];
  if(field==="desc"&&sample.length<8) return [];
  var score=45+Math.max(-20,Math.min(30,vs))+Math.round(count/total*15)+scopeBonus(field,keyStr,"item")-8;
  score=Math.max(0,Math.min(100,Math.round(score)));
  return [{rule:"@json:$",path:"$",scope:"item",base:baseList.path,baseRule:"@json:"+baseList.path,score:score,reason:"列表元素为字符串，直接取元素本身",preview:previewOf(sample,160),count:count,total:sampled,type:"string",_key:""}];
}
function dedupeSort(cands,limit){
  var by={},out=[];
  for(var i=0;i<cands.length;i++){
    var c=cands[i];
    var k=c.rule+"|"+c.scope+"|"+c.base;
    if(!by[k]||c.score>by[k].score) by[k]=c;
  }
  for(var kk in by) if(has(by,kk)) out.push(by[kk]);
  out.sort(function(a,b){
    if(b.score!==a.score) return b.score-a.score;
    if((b.count||0)!==(a.count||0)) return (b.count||0)-(a.count||0);
    return str(a.path).length-str(b.path).length;
  });
  return out.slice(0,limit||MAX_CAND);
}
function addRecursive(cands,isList){
  var out=cands.slice();
  var added=0;
  for(var i=0;i<cands.length&&added<2;i++){
    var c=cands[i];
    if(isList){
      if(!c._key) continue;
      if(!/^[A-Za-z_$][\w$]*$/.test(c._key)) continue;
      var rp="$.."+c._key;
      if(c.path===rp) continue;
      var rc={rule:"@json:"+rp,path:rp,scope:c.scope||"root",base:c.base||"",baseRule:c.baseRule||"",score:Math.max(0,c.score-8),reason:c.reason+"；递归匹配键名",preview:c.preview,count:c.count,type:c.type};
      if(!hasRule(out,rc.rule)){ out.push(rc); added++; }
    } else {
      var last=c.path.split(".").pop();
      if(!c.path||c.path.indexOf(".")<0) continue;
      if(!/^[A-Za-z_$][\w$]*$/.test(last)) continue;
      var rp2="$.."+last;
      if(c.path===rp2) continue;
      var rc2={rule:"@json:"+rp2,path:rp2,scope:c.scope,base:c.base||"",baseRule:c.baseRule||"",score:Math.max(0,c.score-8),reason:c.reason+"；递归匹配键名",preview:c.preview,count:c.count,total:c.total,type:c.type};
      if(!hasRule(out,rc2.rule)){ out.push(rc2); added++; }
    }
  }
  return out;
}
function hasRule(list,rule){
  for(var i=0;i<list.length;i++) if(list[i].rule===rule) return true;
  return false;
}
function cleanCand(c){
  var o={rule:c.rule,path:c.path,score:c.score,reason:c.reason,preview:c.preview,count:c.count};
  if(c.scope) o.scope=c.scope;
  if(c.base) o.base=c.base;
  if(c.baseRule) o.baseRule=c.baseRule;
  if(c.total!=null) o.total=c.total;
  if(c.type) o.type=c.type;
  return o;
}
api.netList=function(){
  try{
    installHooks();
    var items=[];
    for(var i=ST.items.length-1;i>=0;i--){
      var it=ST.items[i];
      items.push({id:it.id,url:it.url,method:it.method,status:it.status,kind:it.kind,size:it.size,time:it.time,preview:it.preview,contentType:it.contentType,truncated:it.truncated,duration:it.duration});
    }
    return {ok:true,items:items,count:items.length,bytes:ST.total};
  }catch(e){ return {ok:false,error:str(e&&e.message||e),items:[]}; }
};
api.netDetail=function(id){
  try{
    var it=findItem(id);
    if(!it) return {ok:false,error:"未找到该请求"};
    var parsed=null;
    if(!it.truncated) parsed=parseBody(it.text);
    var ok=!!(parsed&&parsed.ok);
    return {
      ok:true,id:it.id,url:it.url,method:it.method,status:it.status,contentType:it.contentType,
      kind:it.kind,size:it.size,time:it.time,duration:it.duration,truncated:it.truncated,
      preview:it.preview,json:ok?parsed.json:null,text:it.text,parseOk:ok,
      jsonp:ok&&parsed.kind==="jsonp",jsonpCallback:ok?(parsed.jsonpCallback||""):(it.jsonpCallback||"")
    };
  }catch(e){ return {ok:false,error:str(e&&e.message||e)}; }
};
api.netCandidates=function(id,key,kind){
  try{
    var it=findItem(id);
    if(!it) return {ok:false,error:"未找到该请求"};
    var keyStr=str(key);
    var field=fieldOf(key,kind);
    if(it.truncated) return {ok:false,id:it.id,key:keyStr,field:field,error:"响应过大已截断，无法解析为 JSON",truncated:true};
    var parsed=parseBody(it.text);
    if(!parsed.ok) return {ok:false,id:it.id,key:keyStr,field:field,error:"响应不是可解析的 JSON",truncated:it.truncated};
    var root=parsed.json;
    var isListField=field==="list"||field==="chapterList";
    var listTarget=(field==="chapterList"||field==="chapterName"||field==="chapterUrl")?"chapterList":"list";
    if(isListField){
      if(!root||typeof root!=="object") return {ok:false,id:it.id,key:keyStr,field:field,error:"响应不是对象或数组"};
      var lc=findLists(root,field);
      lc=dedupeSort(lc,MAX_CAND);
      lc=dedupeSort(addRecursive(lc,true),MAX_CAND);
      var lclean=[];
      for(var li=0;li<lc.length;li++) lclean.push(cleanCand(lc[li]));
      var lbest=lclean[0]||null;
      return {
        ok:true,id:it.id,key:keyStr,field:field,mode:"list",
        candidates:lclean,best:lbest,
        apply:lbest?{key:keyStr,rule:lbest.rule,path:lbest.path}:null
      };
    }
    if(!root||typeof root!=="object") return {ok:false,id:it.id,key:keyStr,field:field,error:"响应不是对象或数组"};
    var listCands=findLists(root,listTarget);
    listCands.sort(function(a,b){ return b.score-a.score; });
    var baseList=listCands[0]||null;
    var all=[];
    if(!Array.isArray(root)){
      all=all.concat(fieldCandidatesFromObject(root,"$","root",1,field,keyStr,null));
    }
    var baseInfo=null;
    if(baseList){
      var arr=baseList.array;
      var sampled=arr.slice(0,Math.min(arr.length,SAMPLE));
      var strCount=0,objCount=0;
      for(var si=0;si<sampled.length;si++){
        if(typeof sampled[si]==="string") strCount++;
        else if(sampled[si]&&typeof sampled[si]==="object"&&!Array.isArray(sampled[si])) objCount++;
      }
      if(objCount>=strCount&&objCount>0){
        all=all.concat(fieldCandidatesFromArray(sampled,baseList,field,keyStr));
      } else if(strCount>0){
        all=all.concat(stringItemCandidates(sampled,baseList,field,keyStr));
      }
      baseInfo={rule:baseList.rule,path:baseList.path,score:baseList.score,reason:baseList.reason,preview:baseList.preview,count:baseList.count};
    }
    all=dedupeSort(all,MAX_CAND);
    all=dedupeSort(addRecursive(all,false),MAX_CAND);
    var clean=[];
    for(var ci=0;ci<all.length;ci++) clean.push(cleanCand(all[ci]));
    var best=clean[0]||null;
    return {
      ok:true,id:it.id,key:keyStr,field:field,mode:"field",list:baseInfo,
      candidates:clean,best:best,
      apply:best?{key:keyStr,rule:best.rule,baseRule:best.baseRule||"",scope:best.scope||"",path:best.path}:null
    };
  }catch(e){ return {ok:false,error:str(e&&e.message||e)}; }
};
api.netClear=function(){
  ST.items=[]; ST.total=0;
  return {ok:true};
};
api.netInstall=function(){ installHooks(); return {ok:true}; };
installHooks();
})();
