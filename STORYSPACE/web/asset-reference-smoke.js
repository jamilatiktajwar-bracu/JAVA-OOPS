"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=__dirname,html=fs.readFileSync(path.join(root,"index.html"),"utf8"),sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]),idCounts={};
ids.forEach(id=>idCounts[id]=(idCounts[id]||0)+1);
const duplicateIds=Object.entries(idCounts).filter(([,count])=>count>1).map(([id,count])=>id+" × "+count);
if(duplicateIds.length)throw Error("Duplicate static HTML ids: "+duplicateIds.join(", "));
const currentNav=[...html.matchAll(/<button\b([^>]*)>/gi)].filter(([,attrs])=>/\bclass\s*=\s*["'][^"']*\bnav-link\b[^"']*["']/i.test(attrs)&&/\baria-current\s*=\s*["']page["']/i.test(attrs));
if(currentNav.length!==1||!/\bactive\b/.test(currentNav[0][1]))throw Error("Main navigation must expose exactly one active page with aria-current");
const htmlStart=html.match(/<html\\b([^>]*)>/i)?.[1]||"";if(!/\\blang\\s*=\\s*["']en["']/i.test(htmlStart))throw Error("Document must declare its language for assistive technology");
if(!/<meta\\b[^>]*name=["']viewport["'][^>]*content=["'][^"']*width=device-width/i.test(html))throw Error("Responsive viewport metadata is required");
if(!/<a\\b[^>]*class=["'][^"']*\\bskip-link\\b[^"']*["'][^>]*href=["']#mainContent["']/i.test(html)||!/<main\\b[^>]*id=["']mainContent["'][^>]*tabindex=["']-1["']/i.test(html))throw Error("Keyboard skip link must target a focusable main landmark");
const fragmentTargets=[...html.matchAll(/href="#([^"]+)"/g)].map(match=>match[1]).filter(Boolean);
const missingFragments=fragmentTargets.filter(id=>!idCounts[id]&&!/^footer-(about|privacy|terms|accessibility|help|faq|contact|feedback)$/.test(id));
if(missingFragments.length)throw Error("Missing local fragment targets: "+missingFragments.join(", "));
const staticButtons=[...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
const namelessButtons=staticButtons.filter(([,attrs,inner])=>!inner.replace(/<[^>]*>/g,"").trim()&&!/\b(aria-label|title)\s*=/.test(attrs));
if(namelessButtons.length)throw Error("Static buttons without accessible names: "+namelessButtons.length);
const buttonTags=[...html.matchAll(/<button\b([^>]*)>/gi)],buttonTypeIssues=buttonTags.filter(([,attrs])=>!/\btype\s*=/.test(attrs));
if(buttonTypeIssues.length)throw Error("Static buttons without explicit type: "+buttonTypeIssues.length);
const labelRanges=[],labelStack=[];
for(const tag of html.matchAll(/<\/?label\b[^>]*>/gi)){
if(tag[0].startsWith("</")){const open=labelStack.pop();if(open)labelRanges.push({start:open.index,end:tag.index,attrs:open.attrs});}
else{const attrs=(tag[0].match(/<label\b([^>]*)>/i)||[])[1]||"";labelStack.push({index:tag.index,attrs});}
}
const controls=[...html.matchAll(/<(input|textarea|select)\b([^>]*)>/gi)];
const unlabeledControls=controls.filter(([,tag,attrs],index)=>{if(/\btype\s*=\s*["']hidden["']/i.test(attrs)||/\bhidden\b/.test(attrs))return false;const id=(attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)||[])[1];const explicit=id&&labelRanges.some(label=>(label.attrs.match(/\bfor\s*=\s*["']([^"']+)["']/i)||[])[1]===id);const wrapped=labelRanges.some(label=>controls[index].index>label.start&&controls[index].index<label.end);return !explicit&&!wrapped&&!/\b(aria-label|aria-labelledby)\s*=\s*["']/i.test(attrs);});
if(unlabeledControls.length)throw Error("Form controls without accessible labels: "+unlabeledControls.map(match=>match[0]).join(", "));
const localRef=ref=>ref.split(/[?#]/,1)[0].replace(/^\.\//,"");
const refs=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(r=>!r.startsWith("https://")&&!r.startsWith("http://")&&!r.startsWith("#")&&!r.startsWith("data:"));
const missingHtml=refs.filter(ref=>!fs.existsSync(path.join(root,localRef(ref))));
if(missingHtml.length)throw Error("Missing local HTML assets: "+missingHtml.join(", "));
const shell=[...sw.matchAll(/["']\.\/([^"']+)["']/g)].map(m=>m[1]);
const cacheableRefs=refs.map(localRef).filter(ref=>/\.(?:css|js)$/.test(ref));
const missingPrecache=cacheableRefs.filter(ref=>!shell.includes(ref));
if(missingPrecache.length)throw Error("HTML styles/scripts missing from PWA shell cache: "+missingPrecache.join(", "));
const missingShell=shell.filter(ref=>!fs.existsSync(path.join(root,ref)));
if(missingShell.length)throw Error("Missing service-worker shell assets: "+missingShell.join(", "));
const stylesheets=[...html.matchAll(/<link\b[^>]*href="([^"]+\.css(?:[?#][^"]*)?)"[^>]*>/gi)].map(m=>m[1]),stylesheetCounts={};stylesheets.forEach(href=>stylesheetCounts[href]=(stylesheetCounts[href]||0)+1);const duplicateStylesheets=Object.entries(stylesheetCounts).filter(([,count])=>count>1).map(([href,count])=>href+" × "+count);if(duplicateStylesheets.length)throw Error("Duplicate stylesheet links: "+duplicateStylesheets.join(", "));
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]),counts={};
scripts.forEach(src=>counts[src]=(counts[src]||0)+1);
const duplicates=Object.entries(counts).filter(([,count])=>count>1).map(([src,count])=>src+" × "+count);
if(duplicates.length)throw Error("Duplicate script tags: "+duplicates.join(", "));
console.log("Storyspace asset integrity passed: "+refs.length+" local HTML refs, "+shell.length+" service-worker entries, "+scripts.length+" unique scripts.");
