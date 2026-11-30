"use strict";
const assert=require("node:assert/strict");
const planner=require("./session-planner.js");
assert.equal(planner.runtimeMinutes("2h 08m"),128);
assert.equal(planner.runtimeMinutes("1 hour 45 minutes"),105);
assert.equal(planner.runtimeMinutes("10 min"),10);
assert.equal(planner.runtimeMinutes("47 sec"),1);
assert.equal(planner.runtimeMinutes("2 Seasons"),null);
assert.equal(planner.runtimeMinutes("Demo clip"),null);
const catalog=[
  {id:1,title:"A",type:"movie",duration:"1h 54m",score:8.1},
  {id:2,title:"B",type:"movie",duration:"1h 42m",score:8.7},
  {id:3,title:"C",type:"movie",duration:"2h 08m",score:9.1},
  {id:4,title:"Series",type:"series",duration:"45 min",score:10},
  {id:5,title:"Sample",type:"movie",duration:"10 min",score:7.5,demo:true},
  {id:6,title:"Unknown",type:"movie",duration:"Demo clip",score:9}
];
assert.deepEqual(planner.rank(catalog,120).map(row=>row.title.id),[1,2]);
assert.deepEqual(planner.rank(catalog,130).map(row=>row.title.id),[3,1,2]);
assert.deepEqual(planner.rank(catalog,15).map(row=>row.title.id),[]);
assert.deepEqual(planner.rank(catalog,15,true).map(row=>row.title.id),[5]);
assert.deepEqual(planner.rank(catalog,null).map(row=>row.title.id),[3,2,1]);
assert.equal(planner.budgets.at(-1),null);
console.log("Storyspace session planner tests passed: runtime parsing, season/demo exclusions, time-budget fit, ranked picks and opt-in sample streams.");
