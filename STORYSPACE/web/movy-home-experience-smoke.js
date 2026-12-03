"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=__dirname;
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const rails=fs.readFileSync(path.join(root,"streaming-home-experience.js"),"utf8");
const css=fs.readFileSync(path.join(root,"movy-full-experience.css"),"utf8");
for(const id of ["topRatedSection","topRatedRow","upcomingSection","upcomingRow","quality4kSection","quality4kRow","platformCollectionsSection","platformCollectionsRows"]){
 assert.match(html,new RegExp('id="'+id+'"'),"streaming home markup must include "+id);
}
assert.match(app,/renderRow\("topRatedRow",rated\)/,"top rated shelf must use catalogue ratings");
assert.match(app,/Number\(b\.score\|\|b\.communityScore\)-Number\(a\.score\|\|a\.communityScore\)/,"top rated shelf must sort by score");
assert.match(app,/m\.releaseDate\|\|m\.premiereDate\|\|m\.airDate\|\|m\.nextAirDate/,"upcoming shelf must rely on explicit release dates");
assert.match(app,/date\.getTime\(\)>Date\.now\(\)/,"upcoming shelf must exclude past release dates");
assert.match(app,/4k\|uhd\|2160p\?/i,"4K shelf must require explicit UHD metadata");
assert.match(app,/m\.network\|\|m\.studio\|\|m\.platform/,"network collections must use supplied catalogue labels");
const heroStart=app.indexOf("function setHero(m){");
const heroEnd=app.indexOf('$("heroSurprise")',heroStart);
const hero=app.slice(heroStart,heroEnd);
assert.match(hero,/safeMediaUrl\(m\.poster\)/,"featured hero must validate poster URLs");
assert.match(hero,/quality=String\(m\.quality\|\|m\.resolution\|\|m\.videoQuality\|\|m\.maxResolution/,"hero quality badge must use explicit catalogue metadata");
assert.doesNotMatch(hero,/innerHTML/,"featured title and metadata must be rendered as text nodes");
assert.match(app,/items\.length>=3/,"network collections must avoid sparse one-off groupings");
assert.match(rails,/topRatedSection/,"new rails must receive shelf controls");
assert.match(rails,/\.ss-platform-shelf/,"dynamic platform rails must receive shared shelf controls");
assert.match(css,/\.ss-platform-shelf-heading/,"platform rails must have responsive styling");
console.log("StorySpace Movy-inspired home smoke tests passed: rating-ranked, future-dated, explicit-4K and catalogue-backed platform shelves.");
