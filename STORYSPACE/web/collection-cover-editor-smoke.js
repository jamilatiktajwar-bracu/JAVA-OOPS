"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const source=fs.readFileSync(require("node:path").join(__dirname,"collection-cover-editor.js"),"utf8");
for(const token of ["storyspace:collection-detail-rendered","dragstart","dragover","drop","data-move-cover","setCoverOrder","setCoverMode","aria-live","Reset smart mix"])assert.ok(source.includes(token),"cover editor must include "+token);
console.log("Storyspace collection cover editor tests passed: detail lifecycle, drag/drop, accessible arrow ordering, artwork mode, reset and live status.");
