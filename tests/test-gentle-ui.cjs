const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("dist/static/speech.js", "utf8");
assert.doesNotMatch(source, /offlineVoice|speechSynthesis|speech-worker|robotic/i);
const nodes=new Map();
function element(){return {hidden:true,disabled:false,textContent:"",firstChild:{},options:[{},{},{}],classList:{add(){},remove(){},toggle(){}},pause(){},load(){},removeAttribute(){},addEventListener(){},querySelector(key){if(!nodes.has(key))nodes.set(key,element());return nodes.get(key);}};}
const doc={body:{appendChild(){},classList:{add(){},remove(){}}},querySelectorAll:()=>[],createElement:element};
const calls=[];
let capabilities={private_allowed:true,private_neural:{en:true,te:true,hi:true},neural:true};
const context={window:{confirm:()=>true},document:doc,confirm:()=>true,mitraTranslate:(lang,en,te,hi)=>({en,te,hi})[lang],AbortController,fetch:async(url,opts)=>{
 calls.push([url,opts]);if(url.includes("capabilities"))return {ok:true,json:async()=>capabilities};
 // A failed neural request must not start a robotic voice.
 return {ok:false};
}};
vm.createContext(context);vm.runInContext(source,context);
(async()=>{
 for(const lang of ["en","te","hi"]){
  calls.length=0;
  await context.window.mitraSpeak("synthetic full result",lang,{topic:"hb"});
  assert.equal(nodes.get("#privateNeural").hidden,false);
  assert.equal(calls.length,2);
  assert.equal(calls[1][0],"/api/voice/private");
  const body=JSON.parse(calls[1][1].body);
  assert.equal(body.lang,lang);assert.equal(body.text,"synthetic full result");assert.equal(body.speed,.85);
  assert.equal(body.consent,true);
  assert.equal(nodes.get("#privateNeural").disabled,false);
 }
 capabilities={private_allowed:true,private_neural:{en:false},neural:true};
 calls.length=0;await context.window.mitraSpeak("synthetic private result","en",{topic:"hb"});
 assert.equal(nodes.get("#privateNeural").hidden,true);
 assert.equal(nodes.get("#naturalVoice").hidden,false);
 assert.match(nodes.get("#audioStatus").textContent,/SETUP_PRIVATE_VOICES/);
 assert.equal(calls.length,1);
 await nodes.get("#naturalVoice").onclick();
 assert.deepEqual(JSON.parse(calls[1][1].body),{topic:"hb",lang:"en",consent:true,fictional:false});
 capabilities={private_allowed:false,private_neural:{en:false},neural:true};
 await context.window.mitraSpeak("synthetic answer","en");
 assert.equal(nodes.get("#naturalVoice").hidden,true);
 assert.match(nodes.get("#audioStatus").textContent,/local app/);
 capabilities={private_allowed:true,private_neural:{en:true,te:true,hi:true},neural:true,online_full:true};
 for(const lang of ["en","te","hi"]){
  calls.length=0;
  context.window.confirm=()=>false;
  await context.window.mitraSpeak("synthetic full result",lang,{topic:"hb",segments:["synthetic full result","next step"]});
  assert.equal(calls.length,1);
  assert.equal(nodes.get("#onlineFull").hidden,false);
  context.window.confirm=()=>true;
  await nodes.get("#onlineFull").onclick();
  assert.equal(calls.length,2);
  assert.equal(calls[1][0],"/api/voice/online-full");
  assert.deepEqual(JSON.parse(calls[1][1].body),{segments:["synthetic full result","next step"],lang,consent:true,deidentified:true});
  assert.equal(nodes.get("#onlineFull").disabled,false);
 }
 context.window.mitraStop();
 console.log("Gentle-only UI: all 3 languages, unavailable models, consent payload, hosted restriction and no robotic fallback passed.");
})().catch(e=>{console.error(e);process.exitCode=1;});
