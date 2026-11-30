"use strict";
const assert=require("node:assert/strict");
const pins=require("./collection-pins.js");
const shelves=[
  {id:"a",name:"First",pinned:false},
  {id:"b",name:"Pinned one",pinned:true},
  {id:"c",name:"Second",pinned:false},
  {id:"d",name:"Pinned two",pinned:true},
  {id:"e",name:"Legacy"}
];
assert.deepEqual(pins.summarize(shelves),{total:5,pinned:2,unpinned:3},"pin counts must include legacy unpinned shelves");
assert.deepEqual(pins.order(shelves).map(item=>item.id),["b","d","a","c","e"],"pinned-first order must be stable");
assert.deepEqual(pins.order(shelves,true).map(item=>item.id),["b","d"],"pinned-only view must exclude unpinned shelves");
assert.equal(pins.isPinned(shelves[4]),false,"legacy backups without pinned flag default to unpinned");
assert.deepEqual(pins.toggle(shelves,"a"),{id:"a",pinned:true});
assert.equal(shelves[0].pinned,true,"toggle pin must update the persisted source object");
assert.deepEqual(pins.order(shelves).map(item=>item.id),["a","b","d","c","e"]);
const reordered=pins.reorder(shelves,"d","b");
assert.deepEqual(reordered.map(item=>item.id),["a","d","b","c","e"],"pinned group reorder must preserve the unpinned group");
const stableReorder=pins.reorder([{id:"p1",pinned:true},{id:"p2",pinned:true},{id:"u1",pinned:false},{id:"u2",pinned:false}],"p2","p1");
assert.deepEqual(stableReorder.map(item=>item.id),["p2","p1","u1","u2"]);
assert.equal(pins.reorder(shelves,"a","c"),null,"cross-group reorder must be rejected");
assert.equal(pins.reorder(shelves,"missing","a"),null,"missing shelf reorder must be rejected");
assert.equal(pins.toggle(shelves,"missing"),null,"unknown shelf cannot be toggled");
console.log("Storyspace collection pin tests passed: legacy backups, stable pinned-first order, toggle pin, cross-group reorder, pinned-only view and pin counts.");
