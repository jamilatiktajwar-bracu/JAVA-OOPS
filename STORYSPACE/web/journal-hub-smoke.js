"use strict";
const assert=require("node:assert/strict"),hub=require("./story-journal.js");
const rows=[
 {titleKey:"local:1",title:"Moon",mood:"curious",note:"A silver city",createdAt:"2026-11-30T10:00:00.000Z"},
 {titleKey:"api:2",title:"Garden",mood:"joyful",note:"A warm ending",createdAt:"2026-11-29T10:00:00.000Z"},
 {titleKey:"local:1",title:"Moon",mood:"curious",note:"A second thought",createdAt:"2026-11-28T10:00:00.000Z"}
];
const summary=hub.summarizeJournal(rows,Date.parse("2026-11-30T22:00:00Z"));
assert.equal(summary.entries,3);assert.equal(summary.stories,2);assert.equal(summary.activeDays30,3);assert.equal(summary.streak,3);
assert.equal(hub.filterJournalEntries(rows,"silver","all").length,1);
assert.equal(hub.filterJournalEntries(rows,"","curious").length,2);
assert.equal(hub.filterJournalEntries(rows,"","all","oldest")[0].title,"Moon");
console.log("Storyspace Journal Hub tests passed: story grouping, 30-day active days, streak and combined search/mood/sort filters.");
