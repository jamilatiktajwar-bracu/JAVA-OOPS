"use strict";
const assert=require("node:assert/strict"),o=require("./offline-status.js");
assert.deepEqual(o.model(false,0,false),{visible:true,title:"Offline mode",message:"Local browsing and your private journal remain available.",retryVisible:false,retryDisabled:true});
assert.deepEqual(o.model(true,2,true),{visible:true,title:"Connection restored",message:"2 account library updates waiting to sync.",retryVisible:true,retryDisabled:false});
assert.equal(o.model(true,0,true).visible,false);assert.equal(o.model(true,1,false).retryVisible,false);
console.log("Storyspace Offline Status tests passed: offline state, pending count, signed-in retry gating and online idle state.");
