"use strict";
const assert=require("node:assert/strict"),j=require("./story-journal.js");
const title={id:7,title:"The Glass Orchard"};
assert.equal(j.titleKey(title),"local:7");
let store={version:1,entries:[],drafts:{}};
let result=j.appendEntry(store,title,{note:"A quiet ending that lingered.",mood:"moved",prompt:"What stayed?"},100000,"entry-a");
assert.equal(result.ok,true);store=result.store;assert.equal(j.entriesFor(store,title).length,1);assert.equal(j.entriesFor(store,title)[0].mood,"moved");
result=j.appendEntry(store,title,{note:"x"},110000);assert.equal(result.ok,false);
store=j.saveDraft(store,title,{note:"A theory in progress",mood:"curious",prompt:"Look closer"},120000);
assert.equal(store.drafts["local:7"].note,"A theory in progress");
const backup=j.exportJournal(store,"Explorer",130000);assert.equal(backup.format,"storyspace-personal-journal");assert.equal(backup.entries.length,1);
const merged=j.importJournal(store,backup,140000);assert.equal(merged.ok,true);assert.equal(merged.added,0);assert.equal(merged.skipped,1);
const second={...backup,entries:[...backup.entries,{id:"entry-b",titleKey:"api:9",title:"Moon Archive",mood:"joyful",note:"Unexpected joy.",createdAt:new Date(125000).toISOString()}]};
const imported=j.importJournal(store,second,140000);assert.equal(imported.added,1);assert.equal(j.entriesFor(imported.store,"api:9").length,1);
assert.equal(j.importJournal(store,{format:"wrong",version:1,entries:[]}).ok,false);
assert.equal(j.deleteEntry(imported.store,"entry-b").removed,true);assert.equal(j.deleteEntry(store,"missing").removed,false);
assert.equal(j.profileKey("Profile / A"),"storyspace.personalJournal.v1.Profile___A");
const many={version:1,entries:Array.from({length:300},(_,i)=>({id:"e"+i,titleKey:"local:7",title:"A",mood:"curious",note:"N",createdAt:new Date(1000+i).toISOString()})),drafts:{}};
assert.equal(j.normalizeStore(many).entries.length,300);

const summary=j.summarizeJournal([
 {titleKey:"local:7",createdAt:new Date(200000).toISOString()},
 {titleKey:"local:7",createdAt:new Date(200000).toISOString()},
 {titleKey:"api:9",createdAt:new Date(100000).toISOString()}
],250000);
assert.equal(summary.entries,3);assert.equal(summary.stories,2);
const filtered=j.filterJournalEntries([{title:"A",note:"quiet star",mood:"curious",createdAt:"2026-01-01T00:00:00Z"},{title:"B",note:"bright day",mood:"joyful",createdAt:"2026-01-02T00:00:00Z"}],"star","curious","newest");
assert.equal(filtered.length,1);assert.equal(filtered[0].title,"A");
console.log("Storyspace Personal Journal tests passed: title isolation, moods, drafts, entry validation, export/import merge, delete and retention cap.");


const edited=j.updateEntry(imported.store,"entry-b",{note:"A second look revealed a hidden clue.",mood:"curious",tags:["Rewatch","Theory","theory"],pinned:true},150000);
assert.equal(edited.ok,true);assert.equal(edited.entry.pinned,true);assert.deepEqual(edited.entry.tags,["rewatch","theory"]);assert.equal(edited.entry.updatedAt,new Date(150000).toISOString());
assert.equal(j.filterJournalEntries(edited.store.entries,"","all","newest","rewatch")[0].id,"entry-b");
const unpinned=j.setPinned(edited.store,"entry-b",false,160000);assert.equal(unpinned.ok,true);assert.equal(unpinned.entry.pinned,false);
const legacy=j.normalizeEntry({id:"legacy",titleKey:"api:10",title:"Old Notes",note:"Still readable",createdAt:new Date(90000).toISOString()},0,170000);
assert.deepEqual(legacy.tags,[]);assert.equal(legacy.pinned,false);
console.log("Storyspace journal enhancements passed: backward-compatible tags, edit validation, pin state, tag filtering and edit timestamps.");

