const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const c=vm.createContext({window:{},document:{},DOMException});
vm.runInContext(fs.readFileSync("dist/static/extract.js","utf8"),c);
const run=x=>vm.runInContext(x,c),read=t=>{c.t=t;return run("parseCBCLine({text:t,page:0,bbox:[0,.1,.8,.03]})")};
const cases=[
 ["Hemoglobin 11.2 g/dL 12-15 H","hb","11.2","12","15"],
 ["Hemoglobin 11.2 L g/dL 12-15","hb","11.2","12","15"],
 ["Hemoglobin 11.2 g/dL L 12-15","hb","11.2","12","15"],
 ["Hb 11.2 g/dL 12–15 LOW","hb","11.2","12","15"],
 ["Haemoglobin (Hb) 14 gm% 12 - 15","hb","14","12","15"],
 ["WBC 8.5 x10^3/uL 4-11","wbc","8.5","4","11"],
 ["WBC 8.5 × 10 ^ 3 / µL 4 to 11","wbc","8.5","4","11"],
 ["WBC 8.5 10³/uL 4-11","wbc","8.5","4","11"],
 ["Total leucocyte count 8,500 /cumm 4,000-11,000","wbc","8500","4000","11000"],
 ["RBC 4.5 x10^6/uL 3.8-5.2","rbc","4.5","3.8","5.2"],
 ["RBC 4.5 ×10⁶/µL 3.8-5.2","rbc","4.5","3.8","5.2"],
 ["RBC 4.5 mill/cumm 3.8-5.2","rbc","4.5","3.8","5.2"],
 ["Platelet count 1,80,000 /cumm 1,50,000-4,50,000","plt","180000","150000","450000"],
 ["Platelets 1.8 lakhs/cumm 1.5-4.5","plt","1.8","1.5","4.5"],
 ["Platelets 180 x10^3/uL 150-400","plt","180","150","400"],
 ["PCV 36 % 36–46","hct","36","36","46"],
 ["HCT 36 36-46 %","hct","36","36","46"],
 ["MCV 78 fL 83-101 L","mcv","78","83","101"],
 ["Mean corpuscular volume 88 fL 80 to 100","mcv","88","80","100"],
 ["Hemoglobin: 13.5 | g/dL | 12-15","hb","13.5","12","15"],
];
for(const [text,id,value,low,high] of cases){const r=read(text);assert(r?.complete,text);assert.equal(r.id,id);assert.equal(r.value,value);assert.equal(r.low,low);assert.equal(r.high,high);}
for(const t of ["Hb 11,2 g/dL 12-15","Hb 11.2 mg/dL 12-15","Hb 11.2 g/dL 15-12","Hb 11.2 g/dL <15","Hb 11.2 g/dL","Hb -11.2 g/dL 12-15","Hb 11..2 g/dL 12-15"])assert(!read(t)?.complete,t);
assert.equal(read("Hb 11,2 g/dL 12-15").value,"");
c.native=[{text:"Hb 11.2 g/dL",page:0,bbox:[0,.1,.8,.03]}];
c.ocr=[{text:"Hb 11.2 g/dL 12-15",page:0,bbox:[0,.1,.8,.03]},{text:"MCV 78 fL 80-100",page:0,bbox:[0,.3,.8,.03]}];
assert.equal(run("summarize([],mergePageLines(native,ocr)).rows.filter(r=>r.complete).length"),2);
c.ocr[0].text="Hb 12.2 g/dL 12-15";
assert.equal(run("summarize([],mergePageLines(native,ocr)).rows.find(r=>r.id==='hb').complete"),false);
assert(run("quality([{text:'Hb 11.2 g/dL 12-15'}])>quality([{text:'Hb 11.2 g/dL'},{text:'MCV 78 fL'}])"));
assert.throws(()=>{c.aborted={aborted:true};run("abortCheck(aborted)")},/cancelled/);
console.log(cases.length+" expanded OCR layouts passed, 7 unsafe rows rejected; mixed page conflict and cancellation checks passed.");
