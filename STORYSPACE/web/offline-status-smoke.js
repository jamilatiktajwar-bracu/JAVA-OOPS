"use strict";
const assert=require("node:assert/strict"),o=require("./offline-status.js");
assert.deepEqual(o.model(false,0,false),{visible:true,title:"Offline mode",message:"Local browsing and your private journal remain available.",retryVisible:false,retryDisabled:true,lastSuccessAt:0,failed:false});
assert.deepEqual(o.model(true,2,true,1234),{visible:true,title:"Connection restored",message:"2 account library updates waiting to sync.",retryVisible:true,retryDisabled:false,lastSuccessAt:1234,failed:false});
assert.equal(o.model(true,0,true).visible,false);assert.equal(o.model(true,1,false).retryVisible,false);
assert.equal(o.model(true,0,true,9876,true).failed,true);
console.log("Storyspace Offline Status tests passed: offline state, pending count, signed-in retry gating, last-success metadata and failed-sync state.");
