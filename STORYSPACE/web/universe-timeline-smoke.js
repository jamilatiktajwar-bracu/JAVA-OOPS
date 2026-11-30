"use strict";
const assert=require("node:assert/strict");
const timeline=require("./universe-timeline.js");
const now=Date.UTC(2026,10,30,12,0,0);
const day=24*60*60*1000;
assert.equal(timeline.normalizeTimestamp(now-2*day,now),now-2*day);
assert.equal(timeline.normalizeTimestamp((now-2*day)/1000,now),now-2*day);
assert.equal(timeline.normalizeTimestamp(new Date(now-2*day).toISOString(),now),now-2*day);
assert.equal(timeline.normalizeTimestamp("not-a-date",now),null);
const titles=[
  {id:1,title:"Recent"},
  {id:2,title:"Seven-day edge"},
  {id:3,title:"Within month"},
  {id:4,title:"Older"},
  {id:5,title:"Undated"},
  {id:6,title:"Future"},
  {id:7,title:"Seconds"}
];
const savedAt={"1":now-2*day,"2":now-7*day,"3":now-8*day,"4":now-31*day,"6":now+6*60*1000,"7":(now-3*day)/1000};
assert.equal(timeline.matches(savedAt,titles[0],"week",now),true);
assert.equal(timeline.matches(savedAt,titles[1],"week",now),true,"7-day boundary must be inclusive");
assert.equal(timeline.matches(savedAt,titles[2],"week",now),false);
assert.equal(timeline.matches(savedAt,titles[2],"month",now),true);
assert.equal(timeline.matches(savedAt,titles[3],"older",now),true);
assert.equal(timeline.matches(savedAt,titles[4],"undated",now),true);
assert.equal(timeline.matches(savedAt,titles[5],"undated",now),true,"future timestamp must be treated as undated");
assert.equal(timeline.matches(savedAt,titles[6],"week",now),true,"seconds timestamps must be normalized");
assert.equal(timeline.matches(savedAt,titles[4],"all",now),true);
assert.equal(timeline.matches(savedAt,titles[0],"invalid-window",now),true,"invalid window must safely fall back to all");
assert.deepEqual(timeline.summarize(titles,savedAt,now),{all:7,week:3,month:4,older:1,undated:2});
console.log("Storyspace saved timeline tests passed: 7-day boundary, 30-day boundary, seconds timestamps, future timestamp, undated records, invalid window and summary counts.");
