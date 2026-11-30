"use strict";
const assert=require("node:assert/strict");
const {summarize,normalizeActivityLog,timestamp,dayStamp,csvCell}=require("./viewing-insights.js");
const nowDate=new Date(2026,10,30,12),now=nowDate.getTime();
const at=(days,hour=12)=>new Date(2026,10,30-days,hour).getTime();
const catalog=[
 {id:1,apiId:101,title:"Signal Beyond",genre:"Sci-Fi, Mystery",progress:54},
 {id:2,title:"Root & Star",genre:"Drama",progress:97},
 {id:3,title:"Neon Orchard",genres:["Sci-Fi","Music"],progress:0},
 {id:4,title:"Tiny North",genre:"Family",progress:0},
 {id:5,title:"Blue Orbit",genre:"Sci-Fi",progress:0}
];
const events=[
 {id:101,kind:"play",at:at(0,10)},{id:101,kind:"details",at:at(0,11)},
 {id:2,kind:"complete",at:at(1)},{id:3,kind:"save",at:at(2)},
 {id:4,kind:"details",at:at(4)},{id:5,kind:"play",at:at(5)},
 {id:1,kind:"details",at:at(8)},{id:1,kind:"play",at:at(9)},
 {id:5,kind:"details",at:at(10)},{id:3,kind:"details",at:at(15)},
 {id:3,kind:"details",at:at(17)},{id:4,kind:"details",at:at(22)}
];
const seven=summarize({now,periodDays:7,catalog,savedIds:[1,2,3,"missing",1],resumePoints:{"3":{currentTime:300,duration:600}},activityLog:events});
assert.equal(seven.events,6,"seven-day event count");
assert.equal(seven.explored,5,"seven-day distinct titles");
assert.equal(seven.activeDays,5,"multiple actions on one date count as one active day");
assert.equal(seven.inProgress,2,"saved in-progress titles include catalog and resume-point progress");
assert.equal(seven.completed,1,"completed title threshold");
const justCompleted=summarize({now,catalog,savedIds:[4],activityLog:[{id:4,kind:"complete",at:at(1)}]});
assert.equal(justCompleted.completed,1,"completed previews remain countable after resume progress is cleared");
assert.equal(seven.activity.length,7,"seven daily bars");
assert.equal(seven.activity.reduce((sum,item)=>sum+item.count,0),6,"daily bars total recorded events");
assert.equal(seven.recent[0].title,"Signal Beyond","most recent event title");
assert.equal(seven.recent[0].action,"Explored","event labels preserve activity kinds");
assert.equal(seven.topGenres[0].name,"Sci-Fi","current-period genre weighting");
assert.ok(seven.genreMomentum.some(item=>item.name==="Sci-Fi"&&item.direction==="up"),"genre momentum compares current and previous windows");
const thirty=summarize({now,periodDays:30,catalog,activityLog:events});
assert.equal(thirty.events,12,"thirty-day event count");
assert.equal(thirty.activity.length,30,"thirty daily bars");
assert.equal(thirty.activity.reduce((sum,item)=>sum+item.count,0),12,"thirty-day chart totals");
assert.equal(thirty.periodDays,30,"30-day range is normalized");
const declining=summarize({now,periodDays:7,catalog,activityLog:[
 {id:1,kind:"details",at:at(10)},{id:1,kind:"details",at:at(11)},{id:1,kind:"details",at:at(12)},
 {id:4,kind:"details",at:at(1)}
]});
assert.ok(declining.genreMomentum.some(item=>item.name==="Sci-Fi"&&item.direction==="down"),"genres absent from the current range still show declining momentum");
const noEvents=summarize({now,catalog,activityLog:[],history:[{id:1,kind:"play",count:7,at:at(2)}]});
assert.equal(noEvents.events,0,"an explicit empty event ledger must not resurrect cleared legacy data");
assert.equal(noEvents.source,"event-log","empty event ledgers stay authoritative");
const legacy=summarize({now,catalog,history:[{id:1,kind:"play",count:8,at:at(2)}]});
assert.equal(legacy.events,1,"legacy history migrates as one honest latest-touch event");
assert.equal(legacy.source,"legacy","legacy source is labelled for transparency");
const migrated=summarize({now,catalog,activityLog:normalizeActivityLog(undefined,[{id:1,kind:"play",at:at(2)}],now)});
assert.equal(migrated.source,"legacy","migrated legacy entries remain visibly labelled");
assert.equal(normalizeActivityLog(undefined,[{id:1,kind:"save",at:at(1)}],now).length,1,"legacy migration helper");
assert.equal(normalizeActivityLog([{id:1,kind:"details",at:at(1)},{id:1,kind:"details",at:at(1)}],[],now).length,1,"duplicate event records deduplicate");
assert.equal(normalizeActivityLog([{id:1,kind:"details",at:now+600000}],[],now).length,0,"future events are ignored");
assert.equal(timestamp(1764504000),1764504000000,"seconds timestamps normalize");
assert.equal(timestamp(-1),0,"negative timestamps are discarded");
assert.equal(csvCell("=SUM(A1:A2)"), "\"'=SUM(A1:A2)\"","CSV export neutralizes spreadsheet formulas");
assert.equal(dayStamp(nowDate),"2026-11-30","local day stamp is stable");
assert.equal(summarize({now,catalog,activityLog:[],savedIds:[]}).explored,0,"empty profiles are safe");
console.log("Storyspace viewing insights tests passed: 7/30-day trends, profile activity events, genre momentum, exports-ready summaries, legacy compatibility and timestamp safety.");