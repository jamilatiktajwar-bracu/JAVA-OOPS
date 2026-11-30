"use strict";
const assert=require("node:assert/strict"),tools=require("./creator-analytics-tools.js");
const now=Date.parse("2026-12-01T12:00:00Z"),drafts=[
{id:"a",name:"Quiet Orbit",ready:true,updatedAt:now-1*86400000,fields:{slug:"quiet-orbit",name:"Quiet Orbit",synopsis:"A quiet journey through the stars.",genres:"Sci-Fi, Drama",language:"English",releaseYear:"2026",ageRating:"13+",format:"FILM",score:"8.4"}},
{id:"b",name:"Paper Garden",ready:false,updatedAt:now-40*86400000,fields:{slug:"paper-garden",name:"Paper Garden",synopsis:"A family returns to a garden after many years.",genres:"Drama, Family",language:"English",releaseYear:"2025",ageRating:"PG",format:"SERIES",score:"7.8"}},
{id:"c",name:"Mystery Lane",ready:false,updatedAt:now-2*86400000,fields:{slug:"mystery-lane",name:"Mystery Lane",synopsis:"A mystery unfolds in a quiet town.",genres:"Mystery",language:"English",releaseYear:"2024",ageRating:"16+",format:"FILM",score:"9"}}
];
const summary=tools.summarizeDrafts(drafts,now);
assert.equal(summary.total,3);assert.equal(summary.ready,1);assert.equal(summary.inProgress,2);assert.equal(summary.readyPercent,33);assert.equal(summary.recentUpdates,2);assert.equal(summary.stale,1);assert.equal(summary.averageCompleteness,100);
assert.deepEqual(summary.formatCounts,{FILM:2,SERIES:1,OTHER:0});assert.deepEqual(summary.genreMix.map(g=>[g.name,g.count]),[["Drama",2],["Family",1],["Mystery",1],["Sci-Fi",1]]);
assert.equal(summary.activity.length,7);assert.equal(summary.activity.reduce((n,d)=>n+d.count,0),2);assert.equal(summary.latest[0].id,"a");
assert.equal(tools.summarizeDrafts([],now).averageCompleteness,0);assert.equal(tools.completeness({slug:"bad slug"},2026)<100,true);assert.deepEqual(tools.genres("Drama, drama, Mystery"),["Drama","Mystery"]);
console.log("Storyspace Creator Analytics tests passed: local draft KPIs, readiness, recency, genre mix, formats and seven-day activity.");

const recommendationDrafts=[...drafts,{id:"needs",name:"Needs metadata",ready:false,updatedAt:now-3*86400000,fields:{slug:"needs-metadata",name:"Needs metadata",synopsis:"Too short",genres:"",language:"English",releaseYear:"2026",ageRating:"PG",format:"FILM",score:"8",posterUrl:"https://example.com/needs.jpg"}}];
const recommendations=tools.recommendations(recommendationDrafts,now);
assert.deepEqual(recommendations.map(item=>item.id),["incomplete","artwork","stale"]);
assert.equal(recommendations.find(item=>item.id==="artwork").count,3);
assert.equal(tools.recommendations([],now)[0].action,"template");
assert.equal(tools.recommendations([{ready:true,updatedAt:now,fields:{slug:"a-story",name:"A story",synopsis:"This is a sufficiently long synopsis.",genres:"Drama",language:"English",releaseYear:"2026",ageRating:"PG",format:"FILM",score:"8",posterUrl:"https://example.com/a.jpg"}}],now)[0].id,"healthy");
console.log("Creator Analytics recommendations tests passed: incomplete metadata, missing art, stale drafts, empty and healthy states.");
