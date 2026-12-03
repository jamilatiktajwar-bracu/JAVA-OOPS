"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),root=__dirname;
const html=fs.readFileSync(path.join(root,"index.html"),"utf8"),app=fs.readFileSync(path.join(root,"app.js"),"utf8"),js=fs.readFileSync(path.join(root,"movy-home-composition.js"),"utf8"),complete=fs.readFileSync(path.join(root,"movy-complete-experience.js"),"utf8"),css=fs.readFileSync(path.join(root,"movy-full-experience.css"),"utf8"),streaming=fs.readFileSync(path.join(root,"streaming-home-experience.js"),"utf8");
for(const id of ["hero","continueSection","watchlistSection","topSection","upcomingSection","trendingSection","freshSection","originalsSection","topRatedSection","quality4kSection","platformCollectionsSection","popularFilmsSection","popularSeriesSection","ssPopularGenres","demoCinemaSection"])assert.ok(html.includes('id="'+id+'"'),"homepage needs "+id);
assert.match(app,/saved:\(\)=>movies\.filter\(m=>state\.list\.has\(m\.id\)/,"home composition needs the real saved catalogue");
assert.match(app,/renderRow\("watchlistRow",watchlist\)/,"watchlist must use the existing catalogue card renderer");
assert.match(js,/const ORDER=/,"homepage sections must use a deliberate streaming-first order");
assert.match(js,/bridge\?\.saved\?\.\(\)/,"watchlist must reflect actual saved titles");
assert.match(js,/item\.genre\|\|item\.genres/,"genre shelves must use catalogue genre labels");
assert.match(css,/#hero\{min-height:clamp/,"featured hero must receive the cinematic homepage treatment");
assert.match(css,/#topSection \.ss-top-rank/,"Top 10 must show prominent ranking numerals");
console.log("StorySpace homepage composition smoke checks passed: featured hero, saved watchlist, Top 10, discovery rails and catalogue-driven genres.");

// Additional parity checks for populated rails and working discovery actions.
assert.match(app,/const homeSections=\[[^\]]*"ssPopularGenres"/,"Popular Genres must be scoped to the home view and hidden on other views");
assert.match(app,/const setShelf=\(sectionId,rowId,items\)/,"catalogue-driven shelf helper must exist");
assert.match(app,/rankRow\("topRow",ordered\.filter\(kidsSafe\)\.slice\(0,10\)\)/,"Top 10 must be ranked and limited to ten eligible titles");
assert.match(app,/catalogueArtwork\(m,true\)/,"catalogue-backed featured hero must use wide artwork");
assert.match(app,/if\(quality\)addMeta\(quality,"quality"\)/,"hero quality badge must not be invented");
assert.match(js,/button\.dataset\.discovery=name/,"genre chips must trigger the existing discovery search");
assert.match(js,/const ORDER=\["continueSection","watchlistSection","topSection"/,"homepage shelves must follow streaming-first order");
assert.match(css,/#topSection \.movie-card \.ss-top-rank/,"Top 10 must show visible rank numerals");
console.log("StorySpace streaming homepage parity checks passed: real catalogue rails, Top 10 ranking, backdrop validation and genre discovery.");

assert.match(js,/const ORDER=\["continueSection","watchlistSection","topSection","upcomingSection","trendingSection","freshSection","originalsSection","quality4kSection","topRatedSection"/,"homepage must follow a featured-to-ranked-to-fresh streaming discovery sequence");
assert.match(html,/homepage-streaming-composition\.css/,"homepage composition stylesheet must be linked");
assert.match(fs.readFileSync(path.join(root,"sw.js"),"utf8"),/homepage-streaming-composition\.css/,"homepage composition stylesheet must be in the offline shell");
console.log("StorySpace streaming homepage composition order and offline asset checks passed.");

assert.match(streaming,/function scheduleEnhance\(\)/,"streaming shelf updates must be coalesced");
assert.match(streaming,/if\(relevant\)scheduleEnhance\(\)/,"streaming shelf observer must ignore unrelated DOM mutations");
assert.match(streaming,/storyspace:catalog-updated/,"streaming discovery must refresh when the catalogue changes");
assert.match(streaming,/\[\.\.\.record\.addedNodes\]\.some\(matches\)/,"streaming observer must detect newly inserted shelves");
assert.match(streaming,/\.matches\?\.\("\.movie-row,\.ss-platform-shelf,#platformCollectionsRows,#ssPopularGenresList"\)/,"streaming observer must scope newly inserted catalogue nodes");
console.log("StorySpace streaming shelf performance checks passed: coalesced updates, scoped observation and dynamically inserted shelves.");

assert.match(js,/const ORDER=\["continueSection","watchlistSection","topSection","upcomingSection","trendingSection","freshSection","originalsSection","quality4kSection","topRatedSection","platformCollectionsSection","ssPopularGenres","popularFilmsSection","popularSeriesSection"\]/,"homepage must follow the complete Movy-style discovery sequence");
assert.doesNotMatch(js,/const ORDER=\[[^\]]*"demoCinemaSection"/,"demo playback lab stays out of the streaming homepage rails");
assert.match(complete,/upcomingSection:"Current & upcoming TV shows"/,"upcoming rail must clearly identify TV shows");
assert.match(html,/movy-homepage-parity\.css/,"full homepage parity stylesheet must be linked");
console.log("StorySpace full homepage sequence checks passed: hero, ranked shelf, TV updates, trending, fresh, originals, 4K, top rated, platform collections and genres.");
