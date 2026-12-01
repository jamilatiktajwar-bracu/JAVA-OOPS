"use strict";
const assert=require("node:assert/strict"),tools=require("./queue-insights-tools.js");
assert.equal(tools.parseMinutes("2h 08m"),128);
assert.equal(tools.parseMinutes("1h 54m"),114);
assert.equal(tools.parseMinutes("10 min"),10);
assert.equal(tools.parseMinutes("47 sec"),1);
assert.equal(tools.parseMinutes("2 Seasons"),null);
assert.equal(tools.parseMinutes("Demo clip"),null);
assert.equal(tools.parseMinutes(""),null);
assert.equal(tools.formatMinutes(128),"2h 8m");
assert.equal(tools.formatMinutes(120),"2h");
const queue=[
 {id:1,type:"movie",duration:"2h 08m"},
 {id:2,type:"series",duration:"2 Seasons"},
 {id:3,type:"movie",duration:"47 min"},
 {id:4,type:"series",duration:"1h 10m"},
 {id:5,type:"movie",duration:"10 min"}
];
const summary=tools.summarize(queue,120);
assert.equal(summary.count,5);
assert.equal(summary.knownCount,4);
assert.equal(summary.unknownCount,1);
assert.equal(summary.totalMinutes,255);
assert.equal(summary.films,3);
assert.equal(summary.series,2);
assert.deepEqual(summary.fitIds,["3","4"],"fit plan must preserve queue order and select only items inside the budget");
assert.equal(summary.fitMinutes,117);
assert.equal(summary.overBudgetCount,2);
assert.equal(tools.summarize(queue,0).fitCount,0,"an open-ended budget should not create a restricted plan");
console.log("Storyspace queue insights tests passed: runtime parsing, unknown-duration safety, format counts, deterministic time-fit selection and duration summaries.");
