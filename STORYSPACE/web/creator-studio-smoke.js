"use strict";
const assert=require("node:assert/strict"),c=require("./creator-studio.js");
const fields={slug:"silver-orbit",name:"Silver Orbit",synopsis:"A story about finding a path home.",genres:"Drama, Sci-Fi",moods:"Curious",language:"English",releaseYear:"2026",ageRating:"13+",format:"FILM",score:"8.2",posterUrl:"https://example.com/poster.jpg",backdropUrl:"",featured:false,original:true};
let result=c.saveDraft({version:1,drafts:[]},fields,{now:1000,ready:true});assert.equal(result.ok,true);assert.equal(result.draft.ready,true);
let store=result.store;result=c.saveDraft(store,{...fields,synopsis:"Updated synopsis"},{id:result.draft.id,now:2000,ready:false});assert.equal(result.updated,true);assert.equal(result.store.drafts.length,1);assert.equal(result.draft.fields.synopsis,"Updated synopsis");
const dup=c.duplicateDraft(store,result.draft.id,3000);assert.equal(dup.ok,true);assert.equal(dup.store.drafts.length,2);
const backup=c.exportDrafts(dup.store,4000);assert.equal(backup.format,"storyspace-creator-drafts");const imported=c.importDrafts(dup.store,backup,5000);assert.equal(imported.added,0);assert.equal(imported.skipped,2);
assert.equal(c.importDrafts(store,{format:"wrong",version:1,drafts:[]}).ok,false);
assert.equal(c.saveDraft(store,{...fields,name:""},{now:6000}).ok,false);
assert.equal(c.deleteDraft(dup.store,dup.draft.id).removed,true);
assert.equal(c.profileKey("Creator / one"),"storyspace.creatorDrafts.v1.Creator___one");
assert.equal(c.template("series").format,"SERIES");assert.equal(c.template("documentary").ageRating,"PG");
const full={version:1,drafts:Array.from({length:40},(_,i)=>({id:"d"+i,name:"Draft "+i,fields,updatedAt:i+1}))};assert.equal(c.saveDraft(full,fields,{now:7000}).ok,false);

const valid=c.validateFields(fields,Date.parse("2026-11-30T00:00:00Z"));assert.equal(valid.valid,true);assert.equal(valid.errors.length,0);
const invalid=c.validateFields({...fields,slug:"Silver Orbit",synopsis:"short",score:"12",posterUrl:"javascript:alert(1)"},Date.parse("2026-11-30T00:00:00Z"));assert.equal(invalid.valid,false);assert.ok(invalid.errors.length>=4);assert.equal(invalid.fields.posterUrl,"");
assert.equal(c.saveDraft({version:1,drafts:[]},{...fields,slug:"bad slug"},{ready:true,now:9000}).ok,false);
assert.equal(c.profileKey("creator@example.com:profile-a")!==c.profileKey("creator@example.com:profile-b"),true);
console.log("Storyspace Creator Studio tests passed: publisher fields, templates, draft update/duplicate/delete, limits and JSON backup merging.");


const collision=c.assessDraft(store,{...fields,slug:store.drafts[0].fields.slug},"another-draft",Date.parse("2026-11-30T00:00:00Z"));
assert.equal(collision.valid,false);assert.ok(collision.errors.some(message=>message.includes("already used")));
assert.equal(collision.completion<100,true);assert.equal(c.assessDraft({version:1,drafts:[]},fields,"",Date.parse("2026-11-30T00:00:00Z")).completion,100);
const normalizedDuplicate=c.normalizeStore({version:1,drafts:[{id:"ready-a",name:"A",fields,ready:true,updatedAt:20},{id:"ready-b",name:"B",fields,ready:true,updatedAt:10}]});
assert.equal(normalizedDuplicate.drafts.filter(d=>d.ready).length,1);
console.log("Storyspace Creator Studio enhancements passed: readiness scoring, duplicate slug prevention and legacy ready-draft normalization.");



const workbench=require("./creator-workbench-tools.js");
const rows=[
{id:"a",name:"Alpha",ready:true,updatedAt:10,fields:{slug:"alpha",synopsis:"Quiet space"}},
{id:"b",name:"Beta",ready:false,updatedAt:30,fields:{slug:"beta",synopsis:"Mystery forest"}},
{id:"c",name:"Gamma",ready:false,updatedAt:20,fields:{slug:"gamma",synopsis:"Quiet ending"}}
];
assert.deepEqual(workbench.filterDrafts(rows,{query:"quiet"}).map(d=>d.id),["c","a"]);
assert.deepEqual(workbench.filterDrafts(rows,{status:"draft",order:"oldest"}).map(d=>d.id),["c","b"]);
assert.deepEqual(workbench.filterDrafts(rows,{order:"name"}).map(d=>d.name),["Alpha","Beta","Gamma"]);
assert.deepEqual(workbench.toggleVisibleSelection([],["a","b"],rows),["a","b"]);
assert.deepEqual(workbench.toggleVisibleSelection(["a","b"],["a","b"],rows),[]);
assert.deepEqual(workbench.selectDrafts(rows,["b","missing"]).map(d=>d.id),["b"]);
assert.equal(workbench.deleteSelected(rows,["a","c"]).removed,2);
assert.deepEqual(workbench.summarizeDrafts(rows),{total:3,ready:1,drafts:2,selected:0});
console.log("Creator Studio workbench tests passed: search, readiness filters, sort, bulk selection, selected export and delete.");


const focusDrafts=[
{id:"art",name:"No poster",ready:false,updatedAt:Date.UTC(2026,10,30),fields:{slug:"no-poster",name:"No poster",synopsis:"This is a sufficiently long synopsis.",genres:"Drama",language:"English",releaseYear:"2026",ageRating:"PG",format:"FILM",score:"8",posterUrl:""}},
{id:"stale",name:"Old draft",ready:false,updatedAt:Date.UTC(2026,8,1),fields:{slug:"old-draft",name:"Old draft",synopsis:"This is a sufficiently long synopsis.",genres:"Drama",language:"English",releaseYear:"2026",ageRating:"PG",format:"FILM",score:"8",posterUrl:"https://example.com/a.jpg"}},
{id:"missing",name:"Needs fields",ready:false,updatedAt:Date.UTC(2026,10,30),fields:{slug:"",name:"Needs fields",synopsis:"short",genres:"",language:"English",releaseYear:"bad",ageRating:"",format:"FILM",score:"8",posterUrl:"https://example.com/needs-fields.jpg"}}
];
const focusNow=Date.UTC(2026,11,1);
assert.deepEqual(workbench.filterDrafts(focusDrafts,{focus:"artwork",now:focusNow}).map(d=>d.id),["art"]);
assert.deepEqual(workbench.filterDrafts(focusDrafts,{focus:"stale",now:focusNow}).map(d=>d.id),["stale"]);
assert.deepEqual(workbench.filterDrafts(focusDrafts,{focus:"incomplete",now:focusNow}).map(d=>d.id),["missing"]);
console.log("Creator Studio focus filters passed: missing artwork, stale updates and incomplete metadata.");
