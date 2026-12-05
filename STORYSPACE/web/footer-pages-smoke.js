"use strict";
const fs=require("node:fs"),path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,n),"utf8");
const html=read("index.html"),js=read("footer-pages.js"),css=read("footer-pages.css"),sw=read("sw.js");
for(const key of ["about","privacy","terms","accessibility","help","faq","contact","feedback"])
  if(!html.includes('data-footer-page="'+key+'"')||!js.includes('"'+key+'":{'))
    throw Error("Footer section missing: "+key);
if(!js.includes("window.StoryspaceFooterPages=Object.freeze({open,close,has:key=>Object.prototype.hasOwnProperty.call(pages,key)})")) throw Error("Footer page API must expose open/close/has to app navigation");
if(!read("app.js").includes('else if(action==="Help"){setProfileMenuOpen(false);window.StoryspaceFooterPages?.open?.("help",$("profileButton"));}')) throw Error("Profile Help action must open Help Centre and restore focus");
for(const token of ["showModal()","history.pushState","popstate","restoreFocus","event.target===dialog","footerPageContent","aria-current","not a formal privacy policy","Not legal advice","Known limitation","footerFaqSearch","footerFeedbackForm","URL.createObjectURL","github.com/jamilatiktajwar-bracu/JAVA-OOPS/issues/new","No data was automatically sent"])
  if(!js.includes(token)) throw Error("Footer functionality missing: "+token);
if(!js.includes('.join("\\n")')) throw Error("Feedback report must use real newline separators");
for(const token of [".footer-page-dialog","::backdrop",".footer-page-tabs",".footer-page-feature-grid","@media(max-width:600px)","prefers-reduced-motion",".footer-faq-list",".footer-feedback-form","env(safe-area-inset-bottom","scroll-snap-type:x proximity","min-height:44px","scrollbar-gutter:stable"])
  if(!css.includes(token)) throw Error("Footer styles missing: "+token);
if(!html.includes("footer-pages.css")||!html.includes("footer-pages.js")||!sw.includes("footer-pages.css")||!sw.includes("footer-pages.js")||Number((sw.match(/storyspace-shell-v([0-9]+)/)||[])[1]||0)<200)
  throw Error("Footer files/cache not wired");
console.log("Footer information and support center smoke checks passed");
