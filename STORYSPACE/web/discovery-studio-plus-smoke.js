"use strict";
const assert=require("node:assert/strict");
const {genreTokens,analyzeTaste,pickRecommendation,normalizeMode}=require("./discovery-studio-plus.js");
const {normalizeSavedAt,serializeSelection}=require("./universe-bulk-plus.js");
const catalog=[
 {id:1,apiId:101,title:"Signal Beyond",genre:"Sci-Fi",score:9,progress:35},
 {id:2,title:"Orbit of Glass",genre:"Sci-Fi",score:8.8,progress:0},
 {id:3,title:"Tideglass",genre:"Adventure",score:8.5,progress:0},
 {id:4,title:"Root & Star",genre:"Drama",score:8.2,progress:0},
 {id:5,title:"Tiny North",genre:"Family",score:8.4,progress:0},
 {id:6,title:"Demo stream",genre:"Sci-Fi",score:10,progress:0,demo:true}
];
assert.deepEqual(genreTokens({genres:["Sci-Fi, Mystery","Family"]}),["Sci-Fi","Mystery","Family"],"genre arrays and separators normalize");
const taste=analyzeTaste({
 catalog,events:[{id:101,kind:"play"},{id:1,kind:"details"},{id:4,kind:"details"}],savedIds:[1,3]
});
assert.ok(taste.familiar[0].name==="Sci-Fi","recent activity and saved stories establish familiar genres");
assert.ok(taste.fresh.some(item=>item.name==="Family"),"unexplored catalog genres become fresh lanes");
const familiar=pickRecommendation({mode:"because",catalog,taste,scoreOf:m=>m.score});
assert.equal(familiar.movie.id,2,"because-you-like chooses an unseen familiar title");
const fresh=pickRecommendation({mode:"fresh",catalog,taste,scoreOf:m=>m.score});
assert.equal(fresh.genre,"Family","new territory selects an under-explored genre");
const continuation=pickRecommendation({
 mode:"continue",catalog,taste,scoreOf:m=>m.score,
 resumePoints:{"101":{updatedAt:100},"1":{updatedAt:100}}
});
assert.equal(continuation.movie.id,1,"continue lane respects in-progress titles");
const wildcard=pickRecommendation({mode:"wildcard",catalog,taste,scoreOf:m=>m.score});
assert.notEqual(wildcard.movie.id,6,"demo streams never enter personal discovery picks");
const hidden=pickRecommendation({mode:"wildcard",catalog,taste,scoreOf:m=>m.score,isAllowed:m=>m.id!==5});
assert.notEqual(hidden.movie.id,5,"visibility filters are applied before recommendation");
const dismissed=pickRecommendation({mode:"because",catalog,taste,scoreOf:m=>m.score,dismissedIds:[2]});
assert.notEqual(dismissed.movie.id,2,"dismissed suggestions do not reappear");
assert.equal(normalizeMode("unknown"),"because","unknown modes fall back safely");
assert.equal(pickRecommendation({mode:"fresh",catalog:catalog.filter(m=>m.demo),taste}).movie,null,"empty eligible catalogs return no recommendation");
const exported=serializeSelection(catalog.slice(0,2),{profileName:"Explorer",now:1764504000000,savedAt:{"1":1764504000000}});
assert.equal(exported.format,"storyspace-universe-selection","selection export has its own versioned format");
assert.equal(exported.titles.length,2,"only selected titles are exported");
assert.equal(exported.titles[0].savedAt,"2025-11-30T12:00:00.000Z","saved timestamps normalize to ISO");
const legacyExport=serializeSelection([{id:9,title:"Legacy"}],{savedAt:{"9":"2024-01-02T03:04:05.000Z"}});
assert.equal(legacyExport.titles[0].savedAt,"2024-01-02T03:04:05.000Z","legacy ISO saved timestamps remain exportable");
assert.equal(normalizeSavedAt("not-a-date"),null,"invalid saved dates export as null rather than aborting");

assert.equal(JSON.stringify(exported).includes("token"),false,"selection exports do not include authentication data");
console.log("Storyspace Discovery Studio Plus tests passed: taste weighting, fresh lanes, continue ranking, demo exclusion, visibility filters, dismissals and safe bulk export.");
const tasteMap=analyzeTaste({catalog,events:[{id:101},{id:4}],savedIds:[1]});
assert.ok(tasteMap.familiar.every(item=>Number.isFinite(item.unseen)&&item.unseen>=0),"taste lanes report unseen catalog counts");
assert.ok(tasteMap.fresh.every(item=>item.unseen>0),"fresh lanes are backed by unseen titles");
console.log("Discovery Studio taste map tests passed: unseen-title lane counts and fresh-lane validity.");
