"use strict";
const assert=require("node:assert/strict"),tools=require("./social-discovery-tools.js"),fs=require("node:fs");
const communitySource=fs.readFileSync(require("node:path").join(__dirname,"community.js"),"utf8");
assert.match(communitySource,/followingShelfRequest\+\+;followingShelfLoaded=false;followingStories=\[\]/,"account updates invalidate the following shelf cache and in-flight requests");
assert.match(communitySource,/if\(shelf\)shelf\.hidden=true/,"account updates hide stale shelf UI");
assert.match(communitySource,/if\(list\)list\.replaceChildren\(\)/,"account updates clear stale shelf content");
assert.match(communitySource,/tasteMatchRequest\+\+;const tastePanel=\$\("ssCommunityTasteMatchPanel"\)/,"account updates invalidate and hide stale taste-match suggestions");
assert.match(communitySource,/if\(request!==tasteMatchRequest\)return/,"taste-match requests cancel on account change");
assert.deepEqual(tools.normalizeSaved(["a","a",1,null,"","x".repeat(129)]),["a","1"],"saved profile IDs are normalized and bounded");
assert.deepEqual(tools.toggleSaved(["a","b"],"a"),["b"],"saved profile toggle removes");
assert.deepEqual(tools.toggleSaved(["a"],"c"),["a","c"],"saved profile toggle adds");
const profiles=[{id:"a",displayName:"Zeta",followerCount:9,followingCount:2},{id:"b",displayName:"Alpha",followerCount:3,followingCount:7},{id:"c",displayName:"Beta",followerCount:20,followingCount:1},{id:"self",displayName:"Me",followerCount:100}];
assert.deepEqual(tools.selectProfiles(profiles,{savedIds:["b","c"],mode:"saved",accountId:"self"}).map(p=>p.id),["c","b"],"saved view excludes own profile and orders by popularity");
assert.deepEqual(tools.selectProfiles(profiles,{mode:"following",accountId:"self"}).map(p=>p.id),[],"following view requires actual follow status");
assert.deepEqual(tools.selectProfiles(profiles,{sort:"name",accountId:"self"}).map(p=>p.id),["b","c","a"],"alphabetical directory sort");
assert.deepEqual(tools.selectProfiles(profiles,{sort:"following",accountId:"self"}).map(p=>p.id),["b","a","c"],"following-count sort");
console.log("Storyspace social discovery tests passed: saved profile bookmarks, following filter, sorting and own-profile exclusion.");


const summary=tools.profileSummary({displayName:"  Star Explorer ",bio:"I love thoughtful stories.",joinedAt:"2026-01-01T00:00:00Z",followerCount:8,followingCount:4,publicTitles:[{},{}]},Date.parse("2026-01-11T00:00:00Z"));
assert.equal(summary.displayName,"Star Explorer");assert.equal(summary.memberDays,10);assert.equal(summary.titleCount,2);assert.equal(summary.followerCount,8);
const recent=[{id:"old",displayName:"Old",joinedAt:"2025-01-01T00:00:00Z"},{id:"new",displayName:"New",joinedAt:"2026-02-01T00:00:00Z"}];
assert.deepEqual(tools.selectProfiles(recent,{sort:"joined"}).map(p=>p.id),["new","old"],"recently joined sort");
console.log("Storyspace profile discovery enhancements passed: public metrics and recently joined sorting.");



const following=[{profileId:"a",profileName:"Nova",followOrder:0,title:{name:"Quiet Orbit",genres:["Drama","Sci-Fi"]}},{profileId:"b",profileName:"Mira",followOrder:1,title:{name:"Paper Garden",genres:["Drama"]}},{profileId:"a",profileName:"Nova",followOrder:0,title:{name:"Blue Signal",genres:["Mystery"]}}];
assert.deepEqual(tools.selectFollowingStories(following,{query:"nova"}).map(item=>item.title.name),["Blue Signal","Quiet Orbit"],"following shelf filters by followed profile and maintains followed order");
assert.deepEqual(tools.selectFollowingStories(following,{genre:"drama"}).map(item=>item.title.name),["Quiet Orbit","Paper Garden"],"following shelf filters genre");
assert.deepEqual(tools.selectFollowingStories(following,{sort:"title"}).map(item=>item.title.name),["Blue Signal","Paper Garden","Quiet Orbit"],"following shelf alphabetic sort");
assert.deepEqual(tools.followingGenres(following),["Drama","Mystery","Sci-Fi"],"following shelf genres are unique");
console.log("Storyspace following shelf tests passed: profile-aware filtering, genre selection and stable sorting.");



const storyShelf=tools.selectFollowingStories([{profileName:"A",followOrder:0,title:{name:"Orbit",genres:["Sci-Fi"]}},{profileName:"B",followOrder:1,title:{name:"Garden",genres:["Drama"]}}],{genre:"sci-fi"});
assert.equal(storyShelf.length,1);assert.equal(storyShelf[0].title.name,"Orbit");


const tasteCandidates=[{id:"f",displayName:"Followed",following:true,followerCount:100,publicTitles:[{genres:["Drama","Sci-Fi"]}]},{id:"self",displayName:"Me",publicTitles:[{genres:["Drama"]}]},{id:"saved",displayName:"Saved",publicTitles:[{genres:["Drama"]}]},{id:"match",displayName:"Nova",followerCount:12,publicTitles:[{genres:["Drama","Sci-Fi"]},{genres:["Drama"]}]},{id:"weak",displayName:"Mira",followerCount:5,publicTitles:[{genres:["Drama"]}]},{id:"none",displayName:"No match",publicTitles:[{genres:["Comedy"]}]}];
const tasteMatches=tools.rankProfilesByTaste(tasteCandidates,["Drama","Sci-Fi"],{accountId:"self",savedIds:["saved"],limit:5});
assert.deepEqual(tasteMatches.map(item=>item.profile.id),["match","weak"],"taste suggestions exclude followed, self, saved and no-overlap profiles");
assert.deepEqual(tasteMatches[0].matchedGenres,["drama","sci-fi"],"matched public genres are transparent");
assert.equal(tools.rankProfilesByTaste(tasteCandidates,[],{accountId:"self"}).length,0,"empty taste signals do not invent matches");
console.log("Storyspace taste-match suggestions passed: genre overlap, saved/following/self exclusion and deterministic ordering.");


// Review submission success feedback must target the live status region with the correct state.
const communitySource = require("node:fs").readFileSync(require("node:path").join(__dirname, "community.js"), "utf8");
assert.ok(communitySource.includes('status("ssCommunityReviewStatus","Review submitted. It will appear publicly after administrator approval.","success")'), "review submission must announce success in its status region");
console.log("Community review feedback regression assertion passed.");
