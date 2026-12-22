/* [模块] 桥接核心与状态 */
(function(){
var href=""; try{ href=String(location.href||""); }catch(e){}
var S={root:document,url:href,baseUrl:href,mode:"rss",rules:{rss:{},book:{}},ctype:"text",scriptImgs:[],scriptVideos:[],charset:"utf-8",searchTypedName:"",pending:null};
var B={origin:null,target:null,pending:null,spec:null,key:"",kind:"",label:"",method:"",attr:"",rows:[],children:[],showHtml:false,picking:false,hoverEl:null,url:href,baseUrl:href,mode:"rss",rules:{rss:{},book:{}},kit:null,ctype:"text",scriptImgs:[],scriptVideos:[]};
window.__SY_CORE={S:S,B:B};
var api=window.__SY=window.__SY||{};
api.sync=function(stateJson){
  var st={};
  try{ st=typeof stateJson==="string"?JSON.parse(stateJson):(stateJson||{}); }catch(e){}
  if(st.url!=null) S.url=String(st.url);
  if(st.baseUrl!=null) S.baseUrl=String(st.baseUrl);
  if(st.mode!=null) S.mode=String(st.mode);
  if(st.ctype!=null) S.ctype=String(st.ctype);
  if(st.rules&&typeof st.rules==="object"){
    S.rules=st.rules;
    if(!S.rules.rss||typeof S.rules.rss!=="object") S.rules.rss={};
    if(!S.rules.book||typeof S.rules.book!=="object") S.rules.book={};
  }
  if(st.kit&&typeof st.kit==="object") S.kit=st.kit;
  if(Array.isArray(st.scriptImgs)) S.scriptImgs=st.scriptImgs.slice();
  if(Array.isArray(st.scriptVideos)) S.scriptVideos=st.scriptVideos.slice();
  if(st.searchTypedName!=null) S.searchTypedName=String(st.searchTypedName);
  B.url=S.url; B.baseUrl=S.baseUrl; B.mode=S.mode; B.rules=S.rules; B.kit=S.kit; B.ctype=S.ctype;
  B.scriptImgs=S.scriptImgs; B.scriptVideos=S.scriptVideos;
  return JSON.stringify({ok:true,url:S.url,baseUrl:S.baseUrl,mode:S.mode,ctype:S.ctype});
};
api.endPick=function(){
  if(typeof window.__SY_END_PICK==="function") return window.__SY_END_PICK();
  return JSON.stringify({ok:true});
};
if(typeof api.netInstall==="function"){ try{ api.netInstall(); }catch(e){} }
})();
