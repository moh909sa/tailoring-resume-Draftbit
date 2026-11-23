const test=require('node:test'),assert=require('node:assert/strict');
const load=require('./helpers/ts-module.cjs');
const OWNER='11111111-1111-4111-8111-111111111111',OTHER='22222222-2222-4222-8222-222222222222',ID='33333333-3333-4333-8333-333333333333';
const signal=()=>new AbortController().signal;
const doc=()=>({tailoring_id:ID,user_id:OWNER,revision:7,updated_at:'2026-11-23T00:00:00Z',resume:{summary:'Saved work'},confirmed_skills:[],job:{title:'Engineer',company:null,description:'A saved job description'},analysis:null});
const original=()=>({id:ID,user_id:OWNER,original_filename:'Original.pdf',processing_status:'ready',created_at:'2026-11-23T00:00:00Z',updated_at:'2026-11-23T00:00:00Z',mime_type:'application/pdf',file_size_bytes:12,is_default:true,engine_resume_id:ID,recovery_required:false});
function memory(){const values=new Map();return {values,getItem:async key=>values.get(key)??null,setItem:async(key,value)=>{values.set(key,value);},getAllKeys:async()=>[...values.keys()],multiGet:async keys=>keys.map(key=>[key,values.get(key)??null]),multiRemove:async keys=>{keys.forEach(key=>values.delete(key));}};}
function environment() {
 const storage=memory(),calls=[];let owner=OWNER,offline=false;
 const tables={cv_originals:[original()],cv_saved_library:[{id:ID,status:'ready',job_title:'Engineer',company:null,created_at:'2026-11-23',updated_at:'2026-11-23'}],cv_saved_documents:[doc()]};
 const client={auth:{getSession:async()=>({error:null,data:{session:owner?{user:{id:owner}}:null}})},from(table){
  const filters=[],entry={table,filters};calls.push(entry);let abort;
  const result=()=>{if(offline)throw Error('Network unavailable');if(abort?.aborted)throw Error('Aborted');const rows=(tables[table]??[]).filter(row=>filters.every(([k,v])=>row[k]===undefined||row[k]===v));return {data:rows,error:null};};
  const query={select(){return query;},eq(k,v){filters.push([k,v]);return query;},order(){return query;},range(a,b){entry.range=[a,b];return query;},abortSignal(s){abort=s;return query;},async maybeSingle(){const r=result();return {...r,data:r.data[0]??null};},then(resolve,reject){return Promise.resolve().then(result).then(resolve,reject);}};return query;
 }};
 const mocks={'@/lib/supabase':{supabase:client},'@react-native-async-storage/async-storage':{__esModule:true,default:storage}};
 return {storage,calls,client,mocks,tables,set owner(v){owner=v;},set offline(v){offline=v;}};
}
test('libraries and saved content read owner-filtered Supabase while Railway is unavailable',async()=>{
 const env=environment(),fetch=global.fetch;let railwayCalls=0;
 global.fetch=async()=>{railwayCalls++;throw Error('Railway unavailable');};
 try {
  const reads=load('lib/documents/reads.ts',env.mocks);
  assert.equal((await reads.readOriginalLibrary(OWNER,signal())).items.length,1);
  assert.equal((await reads.readTailoredLibrary(OWNER,signal())).items.length,1);
  const saved=await reads.readSavedDocument(OWNER,ID,signal());assert.equal(saved.revision,7);assert.equal(saved.resume.summary,'Saved work');
  assert.equal(railwayCalls,0);assert.ok(env.calls.every(call=>call.filters.some(([key,value])=>key==='user_id'&&value===OWNER)));
 } finally {global.fetch=fetch;}
});
test('outages show account-scoped library copies and never call a cached document a fresh revision',async()=>{
 const env=environment(),reads=load('lib/documents/reads.ts',env.mocks);
 await reads.readOriginalLibrary(OWNER,signal());await reads.readTailoredLibrary(OWNER,signal());
 env.offline=true;
 assert.equal((await reads.readOriginalLibrary(OWNER,signal())).deviceCopy,true);
 assert.equal((await reads.readTailoredLibrary(OWNER,signal())).deviceCopy,true);
 await assert.rejects(reads.readSavedDocument(OWNER,ID,signal()),/unavailable/i);
 env.owner=OTHER;await assert.rejects(reads.readOriginalLibrary(OTHER,signal()),/unavailable/i);
});
test('missing or foreign saved documents cannot fall back after an ownership denial',async()=>{
 const env=environment(),reads=load('lib/documents/reads.ts',env.mocks);
 await reads.readOriginalLibrary(OWNER,signal());env.owner=OTHER;
 await assert.rejects(reads.readOriginalLibrary(OWNER,signal()),error=>error.status===401);
 env.owner=OWNER;env.tables.cv_saved_documents=[];
 await assert.rejects(reads.readSavedDocument(OWNER,ID,signal()),error=>error.status===404);
 const controller=new AbortController();controller.abort();await assert.rejects(reads.readOriginalLibrary(OWNER,controller.signal),/canceled/);
});
test('sign-out fences pending writes before clearing private library data',async()=>{
 const env=environment(),cache=load('lib/documents/privateCache.ts',env.mocks);
 const epoch=cache.privateEpoch(OWNER);let finish;env.storage.setItem=async(key,value)=>{await new Promise(resolve=>{finish=resolve;});env.storage.values.set(key,value);};
 const first=cache.savePrivateCopy(OWNER,'originals',[original()],epoch);await new Promise(setImmediate);
 cache.blockPrivateCache(OWNER);const late=cache.savePrivateCopy(OWNER,'late',{secret:true},epoch);finish();await Promise.all([first,late]);await cache.drainPrivateWrites(OWNER);
 assert.equal(await cache.readPrivateCopy(OWNER,'originals'),null);assert.equal(env.storage.values.has(cache.privateKey(OWNER,'late')),false);
 const cleanup=load('lib/account/deviceData.ts',env.mocks);await cleanup.eraseAccountDeviceData(OWNER);assert.equal(env.storage.values.size,0);
});
test('sign-out refuses to discard pending editor changes and clears clean work after authentication succeeds',async()=>{
 let dirty=true,signouts=0,clears=0;
 const actions=load('lib/auth/accountActions.ts',{'@/lib/supabase':{supabase:{auth:{getSession:async()=>({data:{session:{user:{id:OWNER}}},error:null}),signOut:async()=>{signouts++;return {error:null};}}}},'./emailLinks':{authMessage:()=>''},'@/lib/documents/privateCache':{drainPrivateWrites:async()=>{},hasPendingEditorEdits:async()=>dirty},'@/lib/documents/lifetime':{clearPrivateAccount:async owner=>{assert.equal(owner,OWNER);clears++;}}});
 await assert.rejects(actions.signOutOfAccount(OWNER),/Sync your device edits/);assert.equal(signouts,0);assert.equal(clears,0);
 dirty=false;await actions.signOutOfAccount(OWNER);assert.equal(signouts,1);assert.equal(clears,1);
});
test('cached exact-revision PDFs open with no Supabase or Railway request',async()=>{
 const pdf={uri:'file:///private/7.pdf',revision:7,filename:'CV.pdf',dispose:async()=>{}};
 const service=load('lib/editor/pdf.native.ts',{'expo-file-system/legacy':{},'expo-sharing':{},'expo-crypto':{},'@/lib/cv/api':{mobileAccessToken:async()=>assert.fail('Railway must not be used')},'@/lib/documents/artifacts':{pdfArtifact:async()=>assert.fail('Supabase is not required for a downloaded file')},'@/lib/documents/fileCache.native':{readDeviceFile:async(owner,kind,id,revision)=>{assert.deepEqual([owner,kind,id,revision],[OWNER,'pdf',ID,7]);return pdf;}}});
 assert.equal(await service.loadEditorPdf(OWNER,ID,7,signal()),pdf);
});
test('a stored PDF downloads from private Supabase without entering the render path',async()=>{
 const artifact={target:{owner:OWNER,id:ID,kind:'pdf',revision:7,mime:'application/pdf',filename:'CV.pdf'},url:'https://storage.example/signed-file'};
 const pdf={uri:'file:///private/7.pdf',revision:7,dispose:async()=>{}};
 const service=load('lib/editor/pdf.native.ts',{'expo-file-system/legacy':{},'expo-sharing':{},'expo-crypto':{},'@/lib/cv/api':{mobileAccessToken:async()=>assert.fail('No rendering request')},'@/lib/documents/artifacts':{pdfArtifact:async()=>artifact},'@/lib/documents/fileCache.native':{readDeviceFile:async()=>null,downloadPrivateFile:async(target,url)=>{assert.equal(target.revision,7);assert.equal(url,artifact.url);return pdf;}}});
 assert.equal(await service.loadEditorPdf(OWNER,ID,7,signal()),pdf);
});
test('missing PDFs explain the processing dependency and never substitute an older file',async()=>{
 const requested=[];
 const service=load('lib/editor/pdf.native.ts',{'expo-file-system/legacy':{cacheDirectory:'file:///cache/'},'expo-sharing':{},'expo-crypto':{randomUUID:()=>ID},'@/lib/cv/api':{mobileAccessToken:async()=>{throw Error('Railway unavailable');}},'@/lib/documents/artifacts':{pdfArtifact:async(_owner,_id,revision)=>{requested.push(revision);return null;}},'@/lib/documents/fileCache.native':{readDeviceFile:async(_owner,_kind,_id,revision)=>{assert.equal(revision,8);return null;}}});
 await assert.rejects(service.loadEditorPdf(OWNER,ID,8,signal()),/Creating this PDF needs the processing service/);assert.deepEqual(requested,[8]);
});
test('stored artifact metadata must match owner, document and revision before a signed URL is issued',async()=>{
 const env=environment();let signed=0;
 env.tables.cv_pdf_artifacts=[{user_id:OWNER,tailoring_id:ID,revision:7,storage_bucket:'cv-pdf-artifacts',storage_path:OWNER+'/'+ID+'/7.pdf',sha256:'a'.repeat(64),file_size_bytes:12}];
 env.client.storage={from:bucket=>({createSignedUrl:async(path,seconds)=>{signed++;assert.equal(bucket,'cv-pdf-artifacts');assert.equal(seconds,120);assert.equal(path,OWNER+'/'+ID+'/7.pdf');return {data:{signedUrl:'https://private.invalid/signed'},error:null};}})};
 const artifacts=load('lib/documents/artifacts.ts',env.mocks);
 assert.equal((await artifacts.pdfArtifact(OWNER,ID,7,signal())).target.revision,7);assert.equal(signed,1);
 env.tables.cv_pdf_artifacts[0].storage_path=OTHER+'/'+ID+'/7.pdf';await assert.rejects(artifacts.pdfArtifact(OWNER,ID,7,signal()),/could not be verified/);assert.equal(signed,1);
});
test('native files survive new adapters and are rejected after corruption or an owner change',async()=>{
 const env=environment(),files=new Map([['file:///temporary.pdf',{size:12,md5:'valid'}]]);let disposed=0;
 const fs={documentDirectory:'file:///documents/',getInfoAsync:async uri=>files.has(uri)?{exists:true,isDirectory:false,...files.get(uri)}:{exists:false},makeDirectoryAsync:async()=>{},copyAsync:async({from,to})=>{files.set(to,{...files.get(from)});},deleteAsync:async()=>{}};
 const mocks={...env.mocks,'expo-file-system/legacy':fs,'expo-crypto':{}};
 const target={owner:OWNER,id:ID,kind:'pdf',revision:7,mime:'application/pdf',filename:'CV.pdf',size:12};
 const cache=load('lib/documents/fileCache.native.ts',mocks);
 const file=await cache.retainDeviceFile(target,{uri:'file:///temporary.pdf',revision:7,mime:'application/pdf',filename:'CV.pdf',dispose:async()=>{disposed++;}});assert.equal(disposed,1);
 const reopened=load('lib/documents/fileCache.native.ts',mocks);
 assert.equal((await reopened.readDeviceFile(OWNER,'pdf',ID,7)).uri,file.uri);
 assert.equal(await reopened.readDeviceFile(OTHER,'pdf',ID,7),null);
 files.set(file.uri,{size:12,md5:'corrupted'});assert.equal(await reopened.readDeviceFile(OWNER,'pdf',ID,7),null);
});

test('a previously opened CV stays discoverable offline even before the library was visited',async()=>{
 const env=environment(),reads=load('lib/documents/reads.ts',env.mocks);
 await reads.readSavedDocument(OWNER,ID,signal());env.offline=true;
 const library=await reads.readTailoredLibrary(OWNER,signal());assert.equal(library.deviceCopy,true);assert.equal(library.items[0].id,ID);
 const copies=load('lib/documents/editorCopy.ts',env.mocks),raw=await copies.readDeviceEditorBackup(OWNER,ID);
 assert.equal(JSON.parse(raw).document.revision,7);assert.equal(JSON.parse(raw).dirty,false);
 assert.equal(await copies.readDeviceEditorBackup(OTHER,ID),null);
});

test('a stalled session refresh cannot hold the device library behind a network wait',async()=>{
 const env=environment(),reads=load('lib/documents/reads.ts',env.mocks);
 await reads.readOriginalLibrary(OWNER,signal());env.client.auth.getSession=()=>new Promise(()=>{});
 const setTimer=global.setTimeout;global.setTimeout=(fn,ms,...args)=>setTimer(fn,Math.min(ms,5),...args);
 try {assert.equal((await reads.readOriginalLibrary(OWNER,signal())).deviceCopy,true);}
 finally {global.setTimeout=setTimer;}
});
