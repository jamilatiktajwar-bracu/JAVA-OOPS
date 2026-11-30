import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pipeline } from "node:stream/promises";
import { Transform } from "node:stream";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const mediaDir = path.resolve(process.env.STORYSPACE_MEDIA_DIR || path.join(root, "media"));
const stagingDir = path.resolve(process.env.STORYSPACE_MEDIA_STAGING_DIR || path.join(root, ".uploads"));
const catalogFile = path.resolve(process.env.STORYSPACE_MEDIA_CATALOG_FILE || path.join(root, "catalog.json"));
const host = process.env.STORYSPACE_MEDIA_HOST || "127.0.0.1";
if (!["127.0.0.1","::1","localhost"].includes(host)) {
  console.error("STORYSPACE_MEDIA_HOST must be a loopback address (127.0.0.1, ::1, or localhost).");
  process.exit(1);
}
function readIntegerSetting(name, fallback, min, max) {
  const raw = process.env[name];
  const value = raw === undefined || raw === "" ? fallback : Number(raw);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    console.error(name + " must be an integer between " + min + " and " + max + ".");
    process.exit(1);
  }
  return value;
}
const port = readIntegerSetting("STORYSPACE_MEDIA_PORT", 8787, 0, 65535);
const adminToken = String(process.env.STORYSPACE_MEDIA_ADMIN_TOKEN || "");
const uploadToken = String(process.env.STORYSPACE_MEDIA_UPLOAD_TOKEN || "");
const maxUploadBytes = readIntegerSetting("STORYSPACE_MEDIA_MAX_UPLOAD_BYTES", 15 * 1024 ** 3, 1, Number.MAX_SAFE_INTEGER);
const maxChunkBytes = readIntegerSetting("STORYSPACE_MEDIA_MAX_CHUNK_BYTES", 8 * 1024 ** 2, 1, Number.MAX_SAFE_INTEGER);
const uploadSessionTtlMs = readIntegerSetting("STORYSPACE_MEDIA_SESSION_TTL_MS", 7 * 24 * 60 * 60 * 1000, 60 * 60 * 1000, Number.MAX_SAFE_INTEGER);
if (maxChunkBytes > maxUploadBytes) {
  console.error("STORYSPACE_MEDIA_MAX_CHUNK_BYTES cannot exceed STORYSPACE_MEDIA_MAX_UPLOAD_BYTES.");
  process.exit(1);
}

const publicOrigin = String(process.env.STORYSPACE_MEDIA_PUBLIC_ORIGIN || "").replace(/\/+$/, "");
const allowedOrigin = String(process.env.STORYSPACE_MEDIA_CORS_ORIGIN || "*");
const types = new Map([[".mp4","video/mp4"],[".m4v","video/x-m4v"],[".webm","video/webm"],[".mov","video/quicktime"]]);

if (adminToken.length < 32 || uploadToken.length < 32) {
  console.error("Set STORYSPACE_MEDIA_ADMIN_TOKEN and STORYSPACE_MEDIA_UPLOAD_TOKEN to separate random secrets (32+ characters).");
  process.exit(1);
}
fs.mkdirSync(mediaDir, { recursive:true });
fs.mkdirSync(stagingDir, { recursive:true });
if (!fs.existsSync(catalogFile)) fs.writeFileSync(catalogFile, "[]\n", { flag:"wx" });

const sessionLocks = new Map();
function removeExpiredUploadSessions(now=Date.now()) {
  let removed=0;
  let entries;
  try { entries=fs.readdirSync(stagingDir,{withFileTypes:true}); }
  catch(error) {
    if(error.code==="ENOENT")return removed;
    throw error;
  }
  const ids=new Set();
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const temp=entry.name.match(/^([a-f0-9-]{36})\.json\.tmp$/i);
    if (temp) {
      try {
        const file=path.join(stagingDir,entry.name), age=now-fs.statSync(file).mtimeMs;
        if (age>=uploadSessionTtlMs) fs.rmSync(file,{force:true});
      } catch(error) { console.warn("Could not remove stale upload metadata temp file",entry.name,error); }
      continue;
    }
    const match=entry.name.match(/^([a-f0-9-]{36})\.(?:json|part)$/i);
    if (match) ids.add(match[1]);
  }
  for (const id of ids) {
    if(sessionLocks.has(id))continue;
    const files=sessionPaths(id);
    const activity=[files.data,files.part].reduce((latest,file)=>{
      try { return Math.max(latest,fs.statSync(file).mtimeMs); } catch { return latest; }
    },0);
    if (!activity || now-activity < uploadSessionTtlMs)continue;
    try {
      fs.rmSync(files.data,{force:true});
      fs.rmSync(files.part,{force:true});
      removed++;
    } catch(error) {
      console.warn("Could not remove expired upload session",id,error);
    }
  }
  return removed;
}
try { removeExpiredUploadSessions(); }
catch(error) { console.warn("Initial upload session cleanup failed",error); }
const uploadSessionCleanup=setInterval(()=>{
  try{removeExpiredUploadSessions()}catch(error){console.warn("Upload session cleanup failed",error)}
  cleanupOrphanedMediaFiles().catch(error=>console.warn("Orphaned media cleanup failed",error));
},30*60*1000);
uploadSessionCleanup.unref?.();

function isValidCatalogItem(item) {
  if (!item || !/^[a-f0-9-]{36}$/i.test(String(item.id || ""))) return false;
  if (typeof item.fileName !== "string" || path.basename(item.fileName) !== item.fileName) return false;
  const extension = path.extname(item.fileName).toLowerCase();
  return item.fileName === item.id + extension &&
    types.has(extension) && item.contentType === types.get(extension) &&
    safeTitle(item.title) !== "" &&
    Number.isSafeInteger(item.size) && item.size > 0 &&
    typeof item.addedAt === "string";
}
function readCatalog() {
  try {
    const data = JSON.parse(fs.readFileSync(catalogFile, "utf8"));
    return Array.isArray(data) ? data.filter(isValidCatalogItem) : [];
  } catch { return []; }
}
function writeCatalog(items) {
  const temp = catalogFile + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(items, null, 2) + "\n", { flag:"w", mode:0o600 });
  fs.renameSync(temp, catalogFile);
}

// Serialize catalog read-modify-write transactions across different uploads.
let catalogQueue=Promise.resolve();
async function withCatalogLock(task) {
  const previous=catalogQueue;
  let release;
  catalogQueue=new Promise(resolve=>{release=resolve;});
  await previous.catch(()=>{});
  try { return await task(); }
  finally { release(); }
}
function json(res, status, value) {
  res.writeHead(status, { "content-type":"application/json; charset=utf-8", "cache-control":"no-store", "x-content-type-options":"nosniff" });
  res.end(JSON.stringify(value));
}
function secretMatches(supplied, expected) {
  const a = Buffer.from(String(supplied || "")), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a,b);
}
function isAdmin(req) { return secretMatches(req.headers["x-storyspace-admin-token"], adminToken); }
function isUploader(req) { return secretMatches(req.headers["x-storyspace-upload-token"], uploadToken); }
function safeTitle(value) {
  const title = String(value || "").trim().replace(/\s+/g, " ");
  return title.length > 0 && title.length <= 160 && !/[\u0000-\u001f\u007f]/.test(title) ? title : "";
}
function cors(res) {
  if (allowedOrigin === "*") res.setHeader("access-control-allow-origin", "*");
  else res.setHeader("access-control-allow-origin", allowedOrigin);
  res.setHeader("vary", "Origin");
  res.setHeader("access-control-allow-methods", "GET, HEAD, POST, PUT, DELETE, OPTIONS");
  res.setHeader("access-control-allow-headers", "content-type, x-storyspace-admin-token, x-storyspace-upload-token, x-upload-offset, range");
  res.setHeader("access-control-expose-headers", "content-length, content-range, accept-ranges, content-type, upload-offset");
}
const verifiedMedia=new Map();
async function sha256File(file){const hash=crypto.createHash("sha256");for await(const chunk of fs.createReadStream(file))hash.update(chunk);return hash.digest("hex")}
function cleanupOrphanedMediaFilesLocked(now=Date.now()){
  let catalogSnapshot;
  try{catalogSnapshot=JSON.parse(fs.readFileSync(catalogFile,"utf8"))}
  catch(error){throw new Error("Orphan cleanup skipped because the media catalog could not be read",{cause:error})}
  if(!Array.isArray(catalogSnapshot))throw new Error("Orphan cleanup skipped because the media catalog is not an array");
  const referenced=new Set(catalogSnapshot.map(item=>item&&item.fileName).filter(name=>typeof name==="string"&&path.basename(name)===name));
  let removed=0,reclaimedBytes=0;
  for(const entry of fs.readdirSync(mediaDir,{withFileTypes:true})){
    if(!entry.isFile())continue;
    const match=entry.name.match(/^([a-f0-9-]{36})\.(?:mp4|m4v|webm|mov)$/i);
    if(!match||referenced.has(entry.name)||sessionLocks.has(match[1]))continue;
    const file=path.join(mediaDir,entry.name);
    let info;
    try{info=fs.statSync(file)}catch{continue}
    // Keep recently written media: an active direct upload may not have reached
    // its catalog commit yet. Only files older than the upload retention window
    // can be considered abandoned.
    if(!info.isFile()||now-info.mtimeMs<uploadSessionTtlMs)continue;
    try{fs.rmSync(file,{force:true});verifiedMedia.delete(match[1]);removed++;reclaimedBytes+=info.size}
    catch(error){console.warn("Could not remove orphaned media file",entry.name,error)}
  }
  return {removed,reclaimedBytes};
}
async function cleanupOrphanedMediaFiles(now=Date.now()){
  return withCatalogLock(async()=>cleanupOrphanedMediaFilesLocked(now));
}
function publicItem(item) {
  return { id:item.id, title:item.title, fileName:item.fileName, contentType:item.contentType, size:item.size, addedAt:item.addedAt,
    streamUrl:(publicOrigin || "") + "/media/" + item.id, sha256:item.sha256||null };
}
function sessionPaths(id) {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return null;
  return { data:path.join(stagingDir,id+".json"), part:path.join(stagingDir,id+".part") };
}
function readSession(id) {
  const files=sessionPaths(id);
  if (!files || !fs.existsSync(files.data)) return null;
  // Enforce retention during the lifetime of the process, not only at startup.
  // The newest metadata or chunk timestamp represents the session's last activity.
  const activity=[files.data,files.part].reduce((latest,file)=>{
    try { return Math.max(latest,fs.statSync(file).mtimeMs); } catch { return latest; }
  },0);
  if (!activity || Date.now()-activity >= uploadSessionTtlMs) {
    fs.rmSync(files.data,{force:true});
    fs.rmSync(files.part,{force:true});
    return null;
  }
  try {
    const value=JSON.parse(fs.readFileSync(files.data,"utf8"));
    const partStat=fs.statSync(files.part);
    const valid=value.id===id && safeTitle(value.title)!=="" &&
      typeof value.extension==="string" && types.has(value.extension) &&
      value.contentType===types.get(value.extension) &&
      Number.isSafeInteger(value.size) && value.size>0 && value.size<=maxUploadBytes &&
      Number.isSafeInteger(value.offset) && value.offset>=0 && value.offset<=value.size &&
      partStat.isFile() && partStat.size<=value.size;
    if (!valid) {
      fs.rmSync(files.data,{force:true});
      fs.rmSync(files.part,{force:true});
      return null;
    }
    return value;
  } catch {
    fs.rmSync(files.data,{force:true});
    fs.rmSync(files.part,{force:true});
    return null;
  }
}
function writeSession(session) {
  const files=sessionPaths(session.id), temp=files.data+".tmp";
  fs.writeFileSync(temp,JSON.stringify(session),{mode:0o600});
  fs.renameSync(temp,files.data);
}
function findExistingClientUpload(clientUploadId) {
  const catalogItem=readCatalog().find(item=>item.clientUploadId===clientUploadId);
  if(catalogItem)return {catalogItem};
  for(const entry of fs.readdirSync(stagingDir,{withFileTypes:true})){
    if(!entry.isFile()||!entry.name.endsWith(".json"))continue;
    const id=entry.name.slice(0,-5);
    if(!sessionPaths(id))continue;
    try{
      const candidate=JSON.parse(fs.readFileSync(path.join(stagingDir,entry.name),"utf8"));
      if(candidate.clientUploadId!==clientUploadId)continue;
      return {sessionMetadata:candidate};
    }catch{/* Ignore malformed metadata; normal session recovery handles it. */}
  }
  return null;
}

// Reconcile durable staging files after an unclean process exit.
function recoverUploadSessions() {
  for (const entry of fs.readdirSync(stagingDir,{withFileTypes:true})) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const id=entry.name.slice(0,-5), files=sessionPaths(id);
    if (!files) continue;
    let session;
    try { session=JSON.parse(fs.readFileSync(files.data,"utf8")); } catch { session=null; }
    const valid=session && session.id===id && safeTitle(session.title) && types.has(session.extension) &&
      types.get(session.extension)===session.contentType && Number.isSafeInteger(session.size) && session.size>0 &&
      session.size<=maxUploadBytes && Number.isSafeInteger(session.offset) && session.offset>=0;
    if (!valid) {
      fs.rmSync(files.data,{force:true});
      fs.rmSync(files.part,{force:true});
      fs.rmSync(files.data+".tmp",{force:true});
      continue;
    }
    // A missing .part can mean completion renamed the file immediately before
    // the process stopped. Keep its metadata for catalog recovery below.
    if (!fs.existsSync(files.part)) continue;
    const actual=fs.statSync(files.part).size;
    if (actual>session.size) {
      fs.rmSync(files.data,{force:true});
      fs.rmSync(files.part,{force:true});
      continue;
    }
    if (session.offset!==actual) { session.offset=actual; writeSession(session); }
  }
}
recoverUploadSessions();

async function recoverCompletedUploadSessions() {
  let catalog=readCatalog(),catalogChanged=false;
  const recoveredMetadata=[];
  for (const entry of fs.readdirSync(stagingDir,{withFileTypes:true})) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const id=entry.name.slice(0,-5),files=sessionPaths(id);
    if (!files || fs.existsSync(files.part)) continue;
    let session;
    try { session=JSON.parse(fs.readFileSync(files.data,"utf8")); } catch { session=null; }
    const valid=session && session.id===id && safeTitle(session.title) &&
      typeof session.extension==="string" && types.has(session.extension) &&
      session.contentType===types.get(session.extension) && Number.isSafeInteger(session.size) &&
      session.size>0 && session.size<=maxUploadBytes && session.offset===session.size;
    if (!valid) {
      fs.rmSync(files.data,{force:true});
      fs.rmSync(files.data+".tmp",{force:true});
      continue;
    }
    const fileName=id+session.extension,destination=path.join(mediaDir,fileName);
    let stat;
    try { stat=fs.statSync(destination); } catch { stat=null; }
    if (!stat?.isFile() || stat.size!==session.size) {
      console.warn("Completed upload recovery skipped because the final media file is missing or has the wrong size",id);
      fs.rmSync(files.data,{force:true});
      fs.rmSync(files.data+".tmp",{force:true});
      continue;
    }
    const sha256=await sha256File(destination);
    const existing=catalog.find(item=>item.id===id);
    if (existing) {
      if (existing.fileName!==fileName || (existing.sha256 && existing.sha256!==sha256)) {
        console.warn("Completed upload recovery found a catalog integrity conflict",id);
        continue;
      }
      if (!existing.sha256) { existing.sha256=sha256;catalogChanged=true; }
    } else {
      catalog.push({id,title:safeTitle(session.title),fileName,contentType:session.contentType,size:session.size,
        sha256,addedAt:typeof session.createdAt==="string"?session.createdAt:new Date().toISOString(),
        clientUploadId:session.clientUploadId||null,published:false,uploadedBy:"invite"});
      catalogChanged=true;
    }
    recoveredMetadata.push(files.data,files.data+".tmp");
  }
  // Persist the catalog before deleting the only remaining recovery metadata.
  if (catalogChanged) writeCatalog(catalog);
  for (const file of recoveredMetadata) fs.rmSync(file,{force:true});
}
await recoverCompletedUploadSessions();
try{await cleanupOrphanedMediaFiles()}
catch(error){console.warn("Initial orphaned media cleanup skipped",error)}

// Serialize mutations and offset reads for each upload within this server process.
async function withSessionLock(id, task) {
  const previous = sessionLocks.get(id) || Promise.resolve();
  let release;
  const current = new Promise(resolve => { release = resolve; });
  sessionLocks.set(id, current);
  await previous.catch(() => {});
  try { return await task(); }
  finally {
    release();
    if (sessionLocks.get(id) === current) sessionLocks.delete(id);
  }
}
async function readJson(req, limit=16*1024) {
  const chunks=[]; let size=0;
  for await (const chunk of req) { size+=chunk.length; if(size>limit) throw Object.assign(new Error("Request too large"),{statusCode:413}); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw Object.assign(new Error("Invalid JSON"),{statusCode:400}); }
}
async function handle(req,res) {
  cors(res);
  if(req.method==="OPTIONS"){res.writeHead(204);return res.end();}
  const url=new URL(req.url||"/","http://localhost");
  if(url.pathname==="/health"&&req.method==="GET") return json(res,200,{ok:true,service:"storyspace-home-media",version:2});
  if(url.pathname==="/api/catalog"&&req.method==="GET") return json(res,200,readCatalog().filter(x=>x.published===true).map(publicItem));

  // Explicit, non-mutating credential checks let clients distinguish uploader and owner keys.
  if(url.pathname==="/api/auth/verify/uploader"&&req.method==="POST"){
    if(!isUploader(req)) return json(res,401,{error:"Uploader invitation key was rejected"});
    return json(res,200,{ok:true,role:"uploader"});
  }
  if(url.pathname==="/api/auth/verify/admin"&&req.method==="POST"){
    if(!isAdmin(req)) return json(res,401,{error:"Owner admin key was rejected"});
    return json(res,200,{ok:true,role:"admin"});
  }

  if(url.pathname==="/api/uploads/init"&&req.method==="POST"){
    if(!isUploader(req)) return json(res,401,{error:"Upload invitation required"});
    const body=await readJson(req);
    const title=safeTitle(body.title), ext=path.extname(String(body.filename||"")).toLowerCase(), contentType=types.get(ext);
    const size=Number(body.size),clientUploadId=body.clientUploadId==null?"":String(body.clientUploadId).trim();
    if(!title) return json(res,400,{error:"Title must be 1–160 characters"});
    if(!contentType) return json(res,415,{error:"Supported formats: MP4, M4V, WebM, MOV"});
    if(!Number.isSafeInteger(size)||size<1||size>maxUploadBytes) return json(res,413,{error:"Invalid file size or upload limit exceeded"});
    if(clientUploadId&&!/^[a-f0-9-]{36}$/i.test(clientUploadId))return json(res,400,{error:"Invalid client upload ID"});
    const startSession=async()=>{
      if(clientUploadId){
        const existing=findExistingClientUpload(clientUploadId);
        const sendCatalogItem=item=>{
          if(item.title!==title||path.extname(item.fileName).toLowerCase()!==ext||item.size!==size){
            json(res,409,{error:"This client upload ID is already linked to a different video"});return;
          }
          json(res,200,{uploadId:item.id,offset:item.size,size:item.size,chunkSize:maxChunkBytes,
            status:item.published===true?"published":"pending_approval",sha256:item.sha256||null});
        };
        if(existing){
          if(existing.catalogItem){sendCatalogItem(existing.catalogItem);return}
          if(existing.sessionMetadata){
            const metadata=existing.sessionMetadata;
            const handled=await withSessionLock(metadata.id,async()=>{
              const session=readSession(metadata.id);
              if(session){
                if(session.title!==title||session.extension!==ext||session.size!==size){
                  json(res,409,{error:"This client upload ID is already linked to a different video"});return true;
                }
                const actual=fs.statSync(sessionPaths(session.id).part).size;
                if(session.offset!==actual){session.offset=actual;writeSession(session);}
                json(res,200,{uploadId:session.id,offset:actual,size:session.size,chunkSize:maxChunkBytes,status:"uploading"});
                return true;
              }
              const completed=readCatalog().find(item=>item.clientUploadId===clientUploadId);
              if(completed){sendCatalogItem(completed);return true}
              return false;
            });
            if(handled)return;
          }
        }
      }
      const id=crypto.randomUUID(),session={id,title,extension:ext,contentType,size,offset:0,createdAt:new Date().toISOString(),
        ...(clientUploadId?{clientUploadId}: {})};
      const files=sessionPaths(id);
      try {
        fs.writeFileSync(files.part,Buffer.alloc(0),{flag:"wx",mode:0o600});
        writeSession(session);
      } catch(error) {
        // Session creation is atomic from the client's perspective: never leave an
        // untracked .part file if metadata persistence fails.
        fs.rmSync(files.data,{force:true});
        fs.rmSync(files.data+".tmp",{force:true});
        fs.rmSync(files.part,{force:true});
        throw error;
      }
      return json(res,201,{uploadId:id,offset:0,size,chunkSize:maxChunkBytes,status:"uploading"});
    };
    return clientUploadId?withSessionLock("client:"+clientUploadId,startSession):startSession();
  }

  const chunkMatch=url.pathname.match(/^\/api\/uploads\/([a-f0-9-]{36})\/chunk$/i);
  if(chunkMatch&&req.method==="PUT"){
    return withSessionLock(chunkMatch[1], async () => {
    if(!isUploader(req)) return json(res,401,{error:"Upload invitation required"});
    const session=readSession(chunkMatch[1]); if(!session) return json(res,404,{error:"Upload session not found"});
    const files=sessionPaths(session.id), current=fs.statSync(files.part).size;
    const offset=Number(req.headers["x-upload-offset"]);
    if(!Number.isSafeInteger(offset)||offset!==current||offset!==session.offset) return json(res,409,{error:"Upload offset mismatch",offset:current});
    const declaredLength=req.headers["content-length"];
    let expectedLength=null;
    if(declaredLength!==undefined){
      expectedLength=Number(declaredLength);
      if(!Number.isSafeInteger(expectedLength)||expectedLength<0) return json(res,400,{error:"Invalid chunk length"});
      if(expectedLength===0) return json(res,400,{error:"Empty chunk"});
      if(expectedLength>maxChunkBytes||current+expectedLength>session.size) return json(res,413,{error:"Chunk exceeds limit"});
    }
    let received=0;
    const limiter=new Transform({transform(chunk,enc,cb){received+=chunk.length;if(received>maxChunkBytes||current+received>session.size)cb(Object.assign(new Error("Chunk too large"),{statusCode:413}));else cb(null,chunk);}});
    try{
      await pipeline(req,limiter,fs.createWriteStream(files.part,{flags:"a",mode:0o600}));
      if(received===0) return json(res,400,{error:"Empty chunk"});
      if(expectedLength!==null&&received!==expectedLength){
        throw Object.assign(new Error("Chunk length does not match Content-Length"),{statusCode:400});
      }
      session.offset=current+received;writeSession(session);
      return json(res,200,{uploadId:session.id,offset:session.offset,complete:session.offset===session.size});
    }catch(error){
      // A failed stream must not silently commit a partial chunk as resumable data.
      try { if(fs.existsSync(files.part))fs.truncateSync(files.part,current); }
      catch(rollbackError) {
        // If rollback is impossible, discard the session rather than trust a corrupt offset.
        fs.rmSync(files.data,{force:true});
        fs.rmSync(files.part,{force:true});
        return json(res,500,{error:"Chunk rollback failed; upload session was discarded"});
      }
      const message=error.statusCode===413?"Chunk exceeds limit":error.message==="Chunk length does not match Content-Length"?"Chunk length does not match Content-Length":"Chunk upload failed";
      return json(res,error.statusCode||400,{error:message,offset:current});
    }
    });
  }

  const statusMatch=url.pathname.match(/^\/api\/uploads\/([a-f0-9-]{36})$/i);
  if(statusMatch&&req.method==="GET"){
    return withSessionLock(statusMatch[1], async () => {
    if(!isUploader(req)) return json(res,401,{error:"Upload invitation required"});
    const session=readSession(statusMatch[1]);
    if(!session){
      const completed=readCatalog().find(item=>item.id===statusMatch[1]);
      if(!completed)return json(res,404,{error:"Upload session not found"});
      return json(res,200,{uploadId:completed.id,offset:completed.size,size:completed.size,chunkSize:maxChunkBytes,
        status:completed.published===true?"published":"pending_approval",sha256:completed.sha256||null});
    }
    const files=sessionPaths(session.id),offset=fs.existsSync(files.part)?fs.statSync(files.part).size:0;
    if(offset!==session.offset){session.offset=offset;writeSession(session);}
    return json(res,200,{uploadId:session.id,offset:session.offset,size:session.size,chunkSize:maxChunkBytes,status:"uploading"});
    });
  }

  if(statusMatch&&req.method==="DELETE"){
    return withSessionLock(statusMatch[1], async () => {
      if(!isUploader(req)) return json(res,401,{error:"Upload invitation required"});
      const session=readSession(statusMatch[1]);
      if(!session){
        const completed=readCatalog().find(item=>item.id===statusMatch[1]);
        if(completed)return json(res,409,{error:"Upload already completed and cannot be cancelled",uploadId:completed.id,
          offset:completed.size,size:completed.size,status:completed.published===true?"published":"pending_approval",sha256:completed.sha256||null});
        return json(res,404,{error:"Upload session not found"});
      }
      const files=sessionPaths(session.id);
      fs.rmSync(files.part,{force:true});
      fs.rmSync(files.data,{force:true});
      return json(res,200,{uploadId:session.id,status:"cancelled"});
    });
  }

  const completeMatch=url.pathname.match(/^\/api\/uploads\/([a-f0-9-]{36})\/complete$/i);
  if(completeMatch&&req.method==="POST"){
    return withSessionLock(completeMatch[1], async () => {
    if(!isUploader(req)) return json(res,401,{error:"Upload invitation required"});
    const session=readSession(completeMatch[1]);if(!session)return json(res,404,{error:"Upload session not found"});
    const files=sessionPaths(session.id),actual=fs.statSync(files.part).size;
    if(actual!==session.size||session.offset!==session.size)return json(res,409,{error:"Upload is incomplete",offset:actual,size:session.size});
    return withCatalogLock(async()=>{
      const fileName=session.id+session.extension,destination=path.join(mediaDir,fileName);
      if(fs.existsSync(destination)) return json(res,409,{error:"Media destination already exists"});
      const sha256=await sha256File(files.part);
      fs.renameSync(files.part,destination);
      const item={id:session.id,title:session.title,fileName,contentType:session.contentType,size:session.size,sha256,addedAt:new Date().toISOString(),
        ...(session.clientUploadId?{clientUploadId:session.clientUploadId}:{}),published:false,uploadedBy:"invite"};
      try { const items=readCatalog();items.push(item);writeCatalog(items); }
      catch(error) { try { fs.renameSync(destination,files.part); } catch {} throw error; }
      fs.rmSync(files.data,{force:true});
      return json(res,201,{id:item.id,title:item.title,size:item.size,sha256:item.sha256,status:"pending_approval"});
    });
    });
  }

  if(url.pathname==="/admin/maintenance/cleanup"&&req.method==="POST"){
    if(!isAdmin(req))return json(res,401,{error:"Admin authorization required"});
    const expiredSessions=removeExpiredUploadSessions();
    const orphaned=await cleanupOrphanedMediaFiles();
    return json(res,200,{status:"completed",expiredSessions,orphanedMedia:orphaned.removed,orphanedBytes:orphaned.reclaimedBytes});
  }

  if(url.pathname==="/admin/pending"&&req.method==="GET"){
    if(!isAdmin(req))return json(res,401,{error:"Admin authorization required"});
    return json(res,200,readCatalog().filter(x=>x.published!==true).map(x=>({id:x.id,title:x.title,fileName:x.fileName,size:x.size,addedAt:x.addedAt,uploadedBy:x.uploadedBy||"admin"})));
  }
  const reviewMatch=url.pathname.match(/^\/admin\/review\/([a-f0-9-]{36})$/i);
  if(reviewMatch&&req.method==="POST"){
    if(!isAdmin(req))return json(res,401,{error:"Admin authorization required"});
    const body=await readJson(req),action=String(body.action||"");
    if(!["approve","reject"].includes(action))return json(res,400,{error:"Action must be approve or reject"});
    return withCatalogLock(async()=>{
      const items=readCatalog(),index=items.findIndex(x=>x.id===reviewMatch[1]);
      if(index<0||items[index].published===true)return json(res,404,{error:"Pending upload not found"});
      if(action==="approve"){items[index].published=true;items[index].approvedAt=new Date().toISOString();writeCatalog(items);return json(res,200,{id:items[index].id,status:"published"});}
      const item=items[index];items.splice(index,1);writeCatalog(items);fs.rmSync(path.join(mediaDir,item.fileName),{force:true});
      return json(res,200,{id:item.id,status:"rejected"});
    });
  }

  if(url.pathname==="/admin/upload"&&req.method==="POST"){
    if(!isAdmin(req))return json(res,401,{error:"Unauthorized"});
    const title=safeTitle(url.searchParams.get("title")),ext=path.extname(url.searchParams.get("filename")||"").toLowerCase(),contentType=types.get(ext);
    if(!title)return json(res,400,{error:"Provide a valid title"});if(!contentType)return json(res,415,{error:"Unsupported file type"});
    const declared=Number(req.headers["content-length"]||0);if(declared>maxUploadBytes)return json(res,413,{error:"Upload exceeds configured size limit"});
    const id=crypto.randomUUID(),fileName=id+ext,destination=path.join(mediaDir,fileName);
    return withSessionLock(id,async()=>{
      let bytes=0;
      const limiter=new Transform({transform(chunk,enc,cb){bytes+=chunk.length;if(bytes>maxUploadBytes)cb(Object.assign(new Error("Too large"),{statusCode:413}));else cb(null,chunk);}});
      try{
        await pipeline(req,limiter,fs.createWriteStream(destination,{flags:"wx",mode:0o600}));
        if(!bytes){fs.rmSync(destination,{force:true});return json(res,400,{error:"Empty upload"});}
        const sha256=await sha256File(destination);
        const item={id,title,fileName,contentType,size:bytes,sha256,addedAt:new Date().toISOString(),published:false,uploadedBy:"admin"};
        await withCatalogLock(async()=>{const items=readCatalog();items.push(item);writeCatalog(items);});
        return json(res,201,{...publicItem(item),status:"pending_approval"});
      }catch(error){fs.rmSync(destination,{force:true});return json(res,error.statusCode||400,{error:error.statusCode===413?"Upload exceeds configured size limit":"Upload failed"});}
    });
  }

  const match=url.pathname.match(/^\/media\/([a-f0-9-]{36})$/i);
  if(match&&(req.method==="GET"||req.method==="HEAD")){
    const item=readCatalog().find(x=>x.id===match[1]&&x.published===true);
    if(!item)return json(res,404,{error:"Media not found"});
    const file=path.join(mediaDir,item.fileName);let stat;
    try{stat=fs.statSync(file);}catch{return json(res,404,{error:"Media file is offline"});}
    if(!stat.isFile()||path.basename(file)!==item.fileName)return json(res,404,{error:"Media not found"});
    if(stat.size!==item.size)return json(res,503,{error:"Media file failed its catalog size integrity check"});
    if(item.sha256){const fingerprint=stat.size+":"+stat.mtimeMs+":"+stat.ctimeMs+":"+stat.ino;if(verifiedMedia.get(item.id)!==fingerprint){const actual=await sha256File(file);if(actual!==item.sha256)return json(res,503,{error:"Media file failed its SHA-256 integrity check"});verifiedMedia.set(item.id,fingerprint)}}
    const etag=item.sha256?'"'+item.sha256+'"':'"'+stat.size.toString(16)+'-'+Math.trunc(stat.mtimeMs).toString(16)+'"';
    const headers={"content-type":item.contentType,"accept-ranges":"bytes","cache-control":"public, max-age=60","etag":etag,"last-modified":stat.mtime.toUTCString(),"content-disposition":"inline; filename=\""+item.fileName+"\"","x-content-type-options":"nosniff"};
    // If-None-Match uses weak comparison for GET/HEAD and accepts lists or "*".
    const ifNoneMatch=req.headers["if-none-match"];
    let notModified=false;
    if(ifNoneMatch){
      const candidates=ifNoneMatch.split(",").map(value=>value.trim());
      notModified=candidates.includes("*")||candidates.some(value=>value.replace(/^W\//i,"")===etag);
    }else if(req.headers["if-modified-since"]){
      const modifiedSince=Date.parse(req.headers["if-modified-since"]);
      notModified=Number.isFinite(modifiedSince)&&Math.floor(stat.mtimeMs/1000)*1000<=modifiedSince;
    }
    if(notModified){res.writeHead(304,headers);return res.end();}
    let range=req.headers.range;
    const ifRange=req.headers["if-range"];
    if(range&&ifRange){
      // If-Range requires a strong ETag match; weak validators never match.
      const strongEtagMatch=!ifRange.startsWith("W/")&&ifRange===etag;
      const date=Date.parse(ifRange);
      const dateMatch=Number.isFinite(date)&&Math.floor(stat.mtimeMs/1000)*1000<=date;
      if(!strongEtagMatch&&!dateMatch)range=null;
    }
    let start=0,end=stat.size-1,status=200;
    if(range){
      const parsed=/^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if(!parsed||stat.size===0){res.writeHead(416,{"content-range":"bytes */"+stat.size,"cache-control":"no-store"});return res.end();}
      const first=parsed[1],last=parsed[2];
      if(!first&&!last){res.writeHead(416,{"content-range":"bytes */"+stat.size,"cache-control":"no-store"});return res.end();}
      if(!first){
        const suffix=Number(last);
        if(!Number.isSafeInteger(suffix)||suffix<=0){res.writeHead(416,{"content-range":"bytes */"+stat.size,"cache-control":"no-store"});return res.end();}
        start=Math.max(0,stat.size-suffix);
      }else{
        start=Number(first);
        end=last?Number(last):stat.size-1;
        if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||start>=stat.size){res.writeHead(416,{"content-range":"bytes */"+stat.size,"cache-control":"no-store"});return res.end();}
        end=Math.min(end,stat.size-1);
      }
      status=206;
      headers["content-range"]="bytes "+start+"-"+end+"/"+stat.size;
    }
    headers["content-length"]=String(status===206?end-start+1:stat.size);
    res.writeHead(status,headers);
    if(req.method==="HEAD")return res.end();
    await pipeline(fs.createReadStream(file,{start,end}),res);
    return;
  }
  return json(res,404,{error:"Not found"});
}
const server=http.createServer((req,res)=>{handle(req,res).catch(error=>{if(!res.headersSent)json(res,error.statusCode||500,{error:error.statusCode===413?"Request too large":"Internal server error"});else res.destroy();});});
// Bound slow headers and idle keep-alive sockets without imposing a short cap on large uploads.
server.headersTimeout = 15_000;
server.requestTimeout = 30 * 60 * 1000;
server.keepAliveTimeout = 5_000;
server.maxHeadersCount = 100;
server.maxRequestsPerSocket = 1_000;

server.listen(port,host,()=>console.log("Storyspace Home Media listening on http://"+host+":"+port+" (loopback only)"));
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log("Storyspace Home Media received " + signal + "; draining active requests");
  server.close(error => {
    if (error) {
      console.error("Media server shutdown failed:", error);
      process.exitCode = 1;
    }
    process.exit();
  });
  server.closeIdleConnections?.();
  const forceClose = setTimeout(() => {
    console.error("Media server shutdown grace period expired; closing remaining connections");
    server.closeAllConnections?.();
  }, 30_000);
  forceClose.unref();
}
process.on("SIGINT",()=>shutdown("SIGINT"));
process.on("SIGTERM",()=>shutdown("SIGTERM"));
