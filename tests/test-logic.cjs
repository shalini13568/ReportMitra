const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({console,window:{},Number,BigInt,URL,structuredClone,location:{origin:"http://localhost",href:"http://localhost/"}});
for(const f of ["fixtures.js","extract.js"])vm.runInContext(fs.readFileSync("dist/static/"+f,"utf8"),ctx);
const run=s=>vm.runInContext(s,ctx);
(async()=>{
 assert.equal(run("exactCompare('12.000','12')"),0);
 assert.equal(run("exactCompare('0.015','0.01')"),1);
 assert.equal(run("exactCompare('99999999999999.1','99999999999999.2')"),-1);
 assert.equal(run("compareCBC({id:'hb',value:'12',low:'12',high:'16',unit:'g/dL'})"),"within");
 assert.throws(()=>run("compareCBC({id:'hb',value:'10.8',low:'12',high:'16',unit:'mg/dL'})"));
 let line=run("parseCBCLine({text:'Hemoglobin 10.8 g/dL 12.0 - 16.0',page:0,bbox:[0,0,.5,.1],method:'PDF text',confidence:null})");
 assert.equal(line.complete,true);assert.equal(line.value,"10.8");assert.equal(line.low,"12.0");
 assert.equal(run("parseCBCLine({text:'RBC count 4.5 10%6/uL 4.0-5.2',page:0,bbox:[0,0,.5,.1],method:'OCR',confidence:75}).complete"),false);
 assert.equal(run("parseCBCLine({text:'WBC count 12.2 thousand/uL 4.0 - 11.0',page:0,bbox:[0,0,.5,.1],method:'OCR',confidence:90}).complete"),true);
 assert.equal(run("summarize([], [{text:'Hemoglobin 10.8 g/dL 12 - 16',page:0,bbox:[0,0,1,1]}, {text:'Hemoglobin 11 g/dL 12 - 16',page:1,bbox:[0,0,1,1]}]).rows.length"),0);
 for(const kind of ["pdf","scan","challenge"]){
  const fixture=await run(`localAPI('/api/sample/${kind}').then(r=>r.json())`);assert.equal(fixture.rows.length,6);
  let complete=fixture.rows.filter(r=>r.complete).map(r=>({...r,verified:true}));
  ctx.verified=complete;
  const result=await run("localAPI('/api/compare',{body:JSON.stringify(verified)}).then(r=>r.json())");
  assert.equal(result.results.length,complete.length);
  if(kind!=="challenge")assert.equal(result.results.filter(r=>r.status!=="within").length,2);
 }
 assert.equal(await run("localAPI('/api/compare',{body:JSON.stringify([{id:'hb',value:'10',unit:'g/dL',low:'12',high:'16',verified:false}])}).then(r=>r.ok)"),false);
 console.log("Browser engine parser, exact decimal comparisons, sample fixture flow and verification tests passed.");
})().catch(e=>{console.error(e);process.exitCode=1});
