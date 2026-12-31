/* Synthetic numbers in real-layout style; no patient result or identifiers. */
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const c=vm.createContext({window:{},document:{}});
for(const f of ["extract.js","i18n.js","medical-knowledge.js"])vm.runInContext(fs.readFileSync("dist/static/"+f,"utf8"),c);
const run=s=>vm.runInContext(s,c);
c.lines=[
 "Haemoglobin - Hb 13.2 * g/dL Women: 12 - 15Men: 13 - 17",
 "Packed Cell Volume (PCV) 39 * % 36 - 46",
 "Mean Corpuscular Volume (MCV) 84 fL 80 - 100",
 "Total Red Cell Count (RBC) 4.1 * million Cells/μL Women: 3.8 - 4.9Men: 4.3 - 5.9",
 "Platelets Count 2.1 lakhs/cumm 1.5 - 4.5",
 "Total Count - WBC 7400 * Cells/μL 4000 - 11000",
 "RBC Hb or HCT Clinical information",
 "MCV liver disease explanatory notes",
 "WBC clinical notes",
 "Platelets notes about bleeding"
].map((text,i)=>({text,page:i<6?2:3,method:"PDF text",bbox:[0,.1,.8,.03]}));
const rows=run("summarize([],lines)");
assert.equal(rows.rows.length,6);
assert.equal(rows.duplicates.length,0);
assert(rows.rows.every(r=>r.page===2&&r.value&&r.unit));
assert.equal(rows.rows.filter(r=>r.complete).length,4);
for(const id of ["hb","rbc"]){const r=rows.rows.find(x=>x.id===id);assert.equal(r.referenceOptions.length,2);assert.equal(r.low,"");assert.equal(r.high,"");assert.equal(r.complete,false);}
const dummy={addEventListener(){},querySelector(){return dummy;},classList:{add(){},remove(){}},style:{},focus(){},innerHTML:""};
c.document={querySelector:()=>dummy,querySelectorAll:()=>[],documentElement:{lang:"en"}};
c.window={scrollTo(){}};
vm.runInContext(fs.readFileSync("dist/static/app.js","utf8"),c);
c.row=rows.rows.find(x=>x.id==="hb");
assert(!run("valid(row)"));
assert(run("referencePicker(row)").includes('value="0"'));
run('chooseReference(row,"0")');assert(run("valid(row)"));assert.equal(c.row.low,"12");assert.equal(c.row.high,"15");
run('chooseReference(row,"1")');assert(run("valid(row)"));assert.equal(c.row.low,"13");assert.equal(c.row.high,"17");assert.equal(c.row.verified,false);
run('chooseReference(row,"manual")');assert(!run("valid(row)"));assert(run("referencePicker(row)").includes("Enter applicable printed range manually"));
run('chooseReference(row,"")');assert(!run("valid(row)"));
console.log("6 synthetic real-layout rows, 4 complete, 2 explicit choices, notes ignored, reference selection passed.");
