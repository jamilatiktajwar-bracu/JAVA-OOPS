"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=__dirname;
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const css=fs.readFileSync(path.join(root,"admin-catalogue-cms.css"),"utf8");

for(const id of ["adminPaymentReconciliation","adminPaymentRefresh","adminPaymentStatus","adminPaymentSummary","adminPaymentList"]){
  assert.match(html,new RegExp('id="'+id+'"'),"admin reconciliation markup must include "+id);
}
assert.match(html,/Settlement remains webhook-only/,"admin copy must explain webhook-only settlement");
assert.match(html,/Never grant PLUS access from this screen/,"admin UI must warn against manual entitlement grants");
assert.match(app,/async function refreshAdminPaymentReconciliation\(\)[\s\S]*?api\("\/admin\/payments\/reconciliation"\)/,"admin console must load the protected reconciliation API");
assert.match(app,/items\.filter\(item=>item\.status==="PENDING"\)/,"queue summary must count pending payments");
assert.match(app,/items\.filter\(item=>item\.status==="EXPIRED"\)/,"queue summary must count expired payments");
assert.match(app,/escapeHTML\(item\.merchantReference/,"provider references must be escaped before rendering");
assert.match(app,/escapeHTML\(item\.providerTransactionId/,"provider transaction IDs must be escaped before rendering");
assert.match(app,/adminPaymentRefresh"\)\.addEventListener\("click",refreshAdminPaymentReconciliation\)/,"refresh button must invoke a fresh queue request");
assert.match(app,/await refreshAdminCms\(\);await refreshAdminPaymentReconciliation\(\)/,"opening the admin console must load reconciliation data");
assert.doesNotMatch(app,/api\("\/admin\/payments\/reconciliation"\s*,\s*\{\s*method:\s*"(POST|PUT|PATCH|DELETE)"/,"reconciliation UI must not mutate or settle payments");
assert.match(css,/\.admin-payment-summary/,"reconciliation summary must be styled");
assert.match(css,/@media\(max-width:480px\)/,"reconciliation summary must adapt to narrow mobile screens");
console.log("Storyspace admin payment reconciliation smoke tests passed: protected queue wiring, pending/expired counts, escaped provider data, refresh, webhook-only settlement and mobile styling.");
