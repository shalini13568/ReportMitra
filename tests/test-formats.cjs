const vm=require("vm"),fs=require("fs"),assert=require("assert");const c={window:{},document:{}};vm.createContext(c);
vm.runInContext(fs.readFileSync("dist/static/extract.js","utf8"),c);
const read=t=>vm.runInContext(`parseCBCLine({text:${JSON.stringify(t)}})`,c);
for(const t of ["Haemoglobin 11.2 g/dL 12.0 - 15.0","Haemoglobin (Hb) 11.2 g/dL 12.0-15.0","Haemoglobin 11.2 gm% 12-15","Total Leucocyte Count 8500 /cumm 4000-11000","Total WBC Count 8,500 cells/cumm 4,000 - 11,000","Platelet Count 1.8 lakhs/cumm 1.5 - 4.5","RBC Count 4.5 mill/cumm 3.8-4.8","PCV 36 % 36 - 46","MCV 78 fl 83 - 101","Hemoglobin 11.2 12.0-15.0 g/dL"])assert(read(t)?.complete,t);
for(const t of ["Hemoglobin 11.2 12.0-15.0","Hemoglobin 11.2 g/dL","Hemoglobin g/dL 12-15","MCV 78 kg 83-101","Hemoglobin 11.2 g/dL 15-12"])assert(!read(t)?.complete,t);
assert.strictEqual(read("Blood Sugar 180 mg/dL 70-110"),null);
console.log("10 layouts read, 5 bad rows rejected, 1 unsupported test ignored");
