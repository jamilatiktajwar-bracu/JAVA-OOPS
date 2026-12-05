"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const app=fs.readFileSync(path.join(__dirname,"app.js"),"utf8");
const css=fs.readFileSync(path.join(__dirname,"movy-full-experience.css"),"utf8");
const allDetails=[...app.matchAll(/function openDetails\(m\)\{/g)];
assert.ok(allDetails.length>=2,"legacy and active details entry points should remain identifiable");
const active=app.slice(allDetails.at(-1).index,app.indexOf("\nwindow.StoryspaceRatingBridge",allDetails.at(-1).index));
assert.match(active,/catalogueArtwork\(m,true\)/,"active details modal must use cinematic landscape artwork");
assert.match(active,/catalogueArtwork\(m,false\)/,"active details must retain a portrait poster fallback");
assert.match(active,/modalCatalogFacts/,"active details must render catalogue facts");
assert.match(active,/m\.language/,"title facts should include catalogue language");
assert.match(active,/m\.network\|\|m\.provider\|\|m\.studio/,"title facts should include studio or network when available");
assert.match(active,/storyspace:details-opened/,"details modal must preserve downstream detail integrations");
const longDemoBlock=app.slice(app.indexOf('{id:101,title:"Big Buck Bunny'),app.indexOf("\\n\\n];",app.indexOf('{id:101,title:"Big Buck Bunny')));
for(const [id,title,duration] of [[101,"Big Buck Bunny","10 min"],[102,"Elephants Dream","10 min"],[103,"Sintel","15 min"],[104,"Cosmos Laundromat","12 min 10 sec"],[105,"Spring","7 min 44 sec"],[106,"Sprite Fright","10 min 30 sec"],[107,"Steamboat Willie","7 min 47 sec"],[109,"Tears of Steel","12 min"],[110,"Subaru Outback","9 min"],[111,"Volkswagen GTI Review","9 min"],[113,"What Car for $1,000?","9 min"]]){
  assert.match(longDemoBlock,new RegExp("id:"+id+"[^\\n]*"+title.replace(/[.*+?^${}()|[\\]\\\\]/g,"\\\\$&")),"long-form sample "+title+" must be present");
  assert.ok(longDemoBlock.includes('duration:"'+duration+'"'),"sample duration for "+title+" must be at least five minutes");
}
for(const shortUrl of ["ForBiggerEscapes.mp4","ForBiggerJoyrides.mp4","ForBiggerMeltdowns.mp4","ForBiggerFun.mp4","ForBiggerBlazes.mp4","WeAreGoingOnBullrun.mp4"]) assert.ok(!longDemoBlock.includes(shortUrl),"sub-five-minute sample clips must not be in the long-form demo shelf");
assert.match(app,/function apiTitle\(t\)[\s\S]*?backdrop:t\.backdropUrl[\s\S]*?apiId:t\.id/,"API title mapping must retain server identifiers and backdrop metadata");
assert.match(app,/const existing=new Map\(movies\.map/,"server catalogue merge must match local titles by normalized title");
assert.match(app,/apiId:serverTitle\.apiId/,"server UUID must be attached to the matching local catalogue entry");
assert.match(app,/poster:serverTitle\.poster\|\|local\.poster/,"server merge must preserve generated local artwork when server artwork is absent");
assert.match(app,/document\.dispatchEvent\(new CustomEvent\("storyspace:catalog-updated"\)\)/,"catalogue updates must refresh homepage discovery");
assert.match(css,/#modalCatalogFacts/,"responsive detail fact styling must exist");
assert.match(css,/#modalArt\{background-position:center 34%;background-size:cover\}/,"details artwork must use a cinematic cover crop");
console.log("StorySpace catalogue integration checks passed: server title linking, generated artwork preservation and responsive detail metadata.");
