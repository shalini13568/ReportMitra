const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const ctx=vm.createContext({console,window:{},Number,BigInt,URL,structuredClone,location:{origin:"http://localhost",href:"http://localhost/"}});
vm.runInContext(fs.readFileSync("dist/static/extract.js","utf8"),ctx);
const run=s=>vm.runInContext(s,ctx);
const expected={
 hb:["10.8","g/dL","12.0","16.0"],
 rbc:["4.5","10^6/uL","4.0","5.2"],
 wbc:["12.2","10^3/uL","4.0","11.0"],
 plt:["250","10^3/uL","150","400"],
 hct:["38","%","36","46"],
 mcv:["84","fL","80","100"]
};
let exact=0,total=0;
for(const [id,a] of Object.entries(expected)){
 const [value,unit,low,high]=a,l=Number(low),h=Number(high);
 for(const [v,status] of [[l-.1,"below"],[l,"within"],[(l+h)/2,"within"],[h,"within"],[h+.1,"above"]]){
  ctx.row={id,value:v.toFixed(2),unit,low,high};total++;if(run("compareCBC(row)")===status)exact++;
 }
}
const inputs=JSON.parse(fs.readFileSync(0,"utf8"));
const fixtures=[];
for(const input of inputs){
 ctx.input=input;
 const parsed=run("summarize([],groupItems(input.items,input.width,input.height,input.page,input.engine))");
 let fields=0,complete=0;const errors=[];
 for(const [id,record] of Object.entries(expected)){
  const row=parsed.rows.find(r=>r.id===id);
  let exp=[...record];
  if(input.file==="demo_cbc_scan.png")exp[1]=exp[1].replace("10^6","million").replace("10^3","thousand");
  const keys=["value","unit","low","high"];
  for(let i=0;i<keys.length;i++){
   const actual=row?.[keys[i]]||"";
   const match=i===1?actual.toLowerCase().replace(/\s/g,"")===exp[i].toLowerCase().replace(/\s/g,""):actual!==""&&Number(actual)===Number(exp[i]);
   if(match)fields++;else errors.push({test:id,field:keys[i],expected:exp[i],extracted:actual});
  }
  if(row?.complete)complete++;
 }
 fixtures.push({file:input.file,extraction_engine:input.engine,correct_fields:fields,total_fields:24,field_accuracy_percent:Math.round(fields/24*1000)/10,complete_rows:complete,errors});
}
assert.equal(exact,total);
console.log(JSON.stringify({boundary_comparison:{passed:exact,total,percent:exact/total*100},synthetic_fixture_parser_benchmark:fixtures,limitations:"Native extraction engines plus app JavaScript parser, on three synthetic sample files only. Browser PDF.js/Tesseract.js extraction and patient comprehension remain unvalidated; no population-level accuracy claim."},null,2));
