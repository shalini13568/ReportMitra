/* ReportMitra: browser-side CBC extraction. No upload to a remote model or API. */
"use strict";
const CBC_FIELDS={
 hb:["Hemoglobin","(?:hemoglobin|haemoglobin)(?:\\s*[-–]\\s*(?:hb|hgb))?|hb|hgb","(?:(?:g|gm|gms)\\s*/\\s*d[lL]|gms?\\s*%|g\\s*%)"],
 rbc:["RBC count","(?:total\\s+)?red(?:\\s+blood)?\\s+cell(?:\\s+count)?|rbc(?:\\s+count)?","(?:(?:[x×]\\s*)?10\\s*\\^?\\s*6|(?:[x×]\\s*)?10⁶|millions?|mill?|mil)(?:\\s+cells?)?\\s*/\\s*(?:[uµμ]L|mm3|mm³|cu\\.?\\s*mm\\.?|cumm)"],
 wbc:["WBC count","white blood cell(?:\\s+count)?|(?:total\\s+)?wbc(?:\\s+count)?|total\\s+leu[ck]ocyte(?:\\s+count)?|total\\s+count\\s*[-–]\\s*wbc|tlc","(?:(?:(?:[x×]\\s*)?10\\s*\\^?\\s*3|(?:[x×]\\s*)?10³|thousands?)\\s*/\\s*(?:[uµμ]L|mm3|mm³|cu\\.?\\s*mm\\.?|cumm)|(?:cells\\s*)?/\\s*(?:[uµμ]L|mm3|mm³|cu\\.?\\s*mm\\.?|cumm))"],
 plt:["Platelets","platelets?(?:\\s+count)?|plt","(?:(?:(?:[x×]\\s*)?10\\s*\\^?\\s*3|(?:[x×]\\s*)?10³|thousands?|lakhs?)\\s*/\\s*(?:[uµμ]L|mm3|mm³|cu\\.?\\s*mm\\.?|cumm)|(?:cells\\s*)?/\\s*(?:[uµμ]L|mm3|mm³|cu\\.?\\s*mm\\.?|cumm))"],
 hct:["Hematocrit","packed\\s+cell\\s+volume|hematocrit|haematocrit|hct|pcv","%"],
 mcv:["MCV","mean corpuscular volume|mcv","fL"]
};
const CBC_NUM="[+-]?(?:\\d{1,2}(?:,\\d{2})+,\\d{3}|\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?",CBC_RANGE=new RegExp(`^(${CBC_NUM})\\s*(?:[-–—]|\\bto\\b)\\s*(${CBC_NUM})$`,"i");
function canonicalDecimal(value){
 const s=String(value).trim().replace(/^\+/,"");
 if(s.length>40||! /^(?:\d{1,2}(?:,\d{2})+,\d{3}|\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(s))throw Error("Enter a non-negative decimal using valid thousands separators.");
 return s.replaceAll(",","");
}
function exactCompare(a,b){
 // Decimal comparisons are based on scaled integers, not a generative model.
 const pair=v=>{const s=canonicalDecimal(v);if(s.length>32||!/^\d+(?:\.\d+)?$/.test(s))throw Error("Enter a non-negative finite decimal number.");const [whole,frac=""]=s.split(".");return [BigInt(whole+frac),frac.length]};
 const x=pair(a),y=pair(b),p=Math.max(x[1],y[1]),left=x[0]*10n**BigInt(p-x[1]),right=y[0]*10n**BigInt(p-y[1]);
 return left<right?-1:left>right?1:0;
}
function compareCBC(row){
 if(!row||!Object.hasOwn(CBC_FIELDS,row.id))throw Error("Unknown test.");
 if(!new RegExp("^"+CBC_FIELDS[row.id][2]+"$","i").test(String(row.unit).trim()))throw Error("Unsupported or missing printed unit. Verify the unit exactly.");
 if(exactCompare(row.low,row.high)>=0)throw Error("Printed lower reference bound must be less than the upper bound.");
 return exactCompare(row.value,row.low)<0?"below":exactCompare(row.value,row.high)>0?"above":"within";
}
function parsePrintedRanges(rest){
 const simple=rest.match(CBC_RANGE);
 if(simple)return {low:simple[1].replaceAll(",",""),high:simple[2].replaceAll(",",""),referenceOptions:[]};
 // An interval applies only after explicit user choice. Never infer sex/age from patient details.
 const label="(?:women|woman|female|men|man|male|adult female|adult male)";
 const pattern=new RegExp("("+label+")\\s*:\\s*("+CBC_NUM+")\\s*(?:[-–—]|\\bto\\b)\\s*("+CBC_NUM+")","gi");
 let cursor=0;const options=[];
 for(const m of rest.matchAll(pattern)){
  if(rest.slice(cursor,m.index).trim().replace(/[;,|]/g,"").trim())return {low:"",high:"",referenceOptions:[]};
  try{
   const low=canonicalDecimal(m[2]),high=canonicalDecimal(m[3]);if(exactCompare(low,high)>=0)return {low:"",high:"",referenceOptions:[]};
   options.push({label:m[1],low,high});
  }catch{return {low:"",high:"",referenceOptions:[]};}
  cursor=m.index+m[0].length;
 }
 if(!options.length||rest.slice(cursor).trim().replace(/[;,|]/g,"").trim())return {low:"",high:"",referenceOptions:[]};
 return {low:"",high:"",referenceOptions:options};
}
function parseCBCLine(line){
 const text=line.text.trim();
 for(const [id,[name,aliases,units]] of Object.entries(CBC_FIELDS)){
  const m=text.match(new RegExp("^\\s*(?:"+aliases+")(?![A-Za-z])(?:\\s*\\([A-Za-z. ]{1,8}\\))?\\s*[:|]?\\s*","i"));if(!m)continue;
  let rest=text.slice(m[0].length).replaceAll("|"," ").trim();
  // A report row has a numeric result immediately after the test label.
  // Lines starting with a test name but followed by commentary must never create a candidate.
  if(!/^[+-]?\d/.test(rest))return null;
  const row={id,name,value:"",unit:"",low:"",high:"",referenceOptions:[],complete:false,evidence:text,page:line.page,bbox:line.bbox,confidence:line.confidence,method:line.method};
  const flag="(?:[HL]|HIGH|LOW|[↑↓*])";
  rest=rest.replace(new RegExp("\\s+"+flag+"$","i"),"").trim();
  const val=rest.match(new RegExp("^("+CBC_NUM+")(?![\\d.,])(?:\\s*"+flag+"(?=\\s|$))?\\s*","i"));
  if(val){
   try{row.value=canonicalDecimal(val[1]);}catch{return row;}
   const tail=rest.slice(val[0].length).trim(),u=tail.match(new RegExp("^("+units+")(?=\\s|$)","i"));
   if(u){
    row.unit=u[1];
    Object.assign(row,parsePrintedRanges(tail.slice(u[0].length).trim().replace(new RegExp("^"+flag+"\\s+","i"),"")));
   }else{
    const after=tail.match(new RegExp("^("+CBC_NUM+")\\s*(?:[-–—]|to)\\s*("+CBC_NUM+")\\s*("+units+")$","i"));
    if(after){row.low=after[1].replaceAll(",","");row.high=after[2].replaceAll(",","");row.unit=after[3];}
   }
  }
  try{compareCBC(row);row.complete=true;}catch{}
  return row;
 }
 return null;
}
function normalizedBox(box,w,h){let x0=Math.max(0,Math.min(w,box[0])),y0=Math.max(0,Math.min(h,box[1])),x1=Math.max(x0,Math.min(w,box[2])),y1=Math.max(y0,Math.min(h,box[3]));return [x0/w,y0/h,(x1-x0)/w,(y1-y0)/h];}
function groupItems(items,w,h,page,method){
 // Group horizontal text spans from PDF and OCR into physical table rows.
 let groups=[];
 items.filter(a=>a.text.trim()).sort((a,b)=>(a.bbox[1]+a.bbox[3])-(b.bbox[1]+b.bbox[3])||a.bbox[0]-b.bbox[0]).forEach(item=>{
  const y=(item.bbox[1]+item.bbox[3])/2,tol=Math.max(3,Math.min(9,(item.bbox[3]-item.bbox[1])*.33));let last=groups.at(-1);
  if(!last||Math.abs(y-last.y)>tol)groups.push({y,items:[item]});else last.items.push(item);
 });
 return groups.map(g=>{
  const a=g.items.sort((a,b)=>a.bbox[0]-b.bbox[0]);
  const box=[Math.min(...a.map(i=>i.bbox[0])),Math.min(...a.map(i=>i.bbox[1])),Math.max(...a.map(i=>i.bbox[2])),Math.max(...a.map(i=>i.bbox[3]))];
  let conf=a.map(i=>i.confidence).filter(Number.isFinite);
  return {text:a.map(i=>i.text.trim()).join(" "),page,bbox:normalizedBox(box,w,h),confidence:conf.length?Math.round(conf.reduce((x,y)=>x+y,0)/conf.length*10)/10:null,method};
 });
}
function previewCanvas(canvas){const out=document.createElement("canvas"),ratio=Math.min(1,1500/canvas.width,1850/canvas.height);out.width=Math.max(1,Math.round(canvas.width*ratio));out.height=Math.max(1,Math.round(canvas.height*ratio));out.getContext("2d").drawImage(canvas,0,0,out.width,out.height);return {image:out.toDataURL("image/jpeg",.86),width:out.width,height:out.height};}
function enhance(src,turn){
 const k=Math.max(1,Math.min(2,1800/Math.max(src.width,src.height))),w=Math.round(src.width*k),h=Math.round(src.height*k),c=document.createElement("canvas");
 c.width=turn%2?h:w;c.height=turn%2?w:h;const x=c.getContext("2d");x.translate(c.width/2,c.height/2);x.rotate(turn*Math.PI/2);x.drawImage(src,-w/2,-h/2,w,h);
 const img=x.getImageData(0,0,c.width,c.height),d=img.data,hist=new Array(256).fill(0);
 for(let i=0;i<d.length;i+=4){d[i]=Math.round(.3*d[i]+.59*d[i+1]+.11*d[i+2]);hist[d[i]]++;}
 const edge=f=>{let n=0;for(let v=0;v<256;v++){n+=hist[v];if(n>=f*d.length/4)return v;}return 255;},lo=edge(.01),range=Math.max(1,edge(.6)-lo);
 for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=Math.max(0,Math.min(255,(d[i]-lo)*255/range));
 x.putImageData(img,0,0);return c;
}
function progress(s){const elem=document.querySelector("#processingStatus");if(elem)elem.textContent=typeof localizeTechnical==="function"?localizeTechnical(s):s;}
async function createOCR(signal){
 if(!window.Tesseract)throw Error("Local OCR engine unavailable. Reload the app or try a sample.");
 const base=new URL("/vendor/",location.href);
 const worker=await window.Tesseract.createWorker("eng",1,{workerPath:new URL("ocr/worker.min.js",base).href,corePath:new URL("ocr/tesseract-core-lstm.js",base).href,langPath:new URL("lang",base).href,gzip:false,workerBlobURL:false,cacheMethod:"none",logger:msg=>{if(signal?.aborted)return;if(msg.status==="recognizing text")progress("Reading image locally… "+Math.round((msg.progress||0)*100)+"%");else progress("Preparing local OCR…");}});
 await worker.setParameters({tessedit_pageseg_mode:"6"});
 return worker;
}
async function readOCR(canvas,page,worker,signal){
 abortCheck(signal);const {data}=await awaitAbortable(worker.recognize(canvas,{}, {blocks:true,text:true}),signal);
 const words=(data.blocks||[]).flatMap(b=>b.paragraphs||[]).flatMap(p=>p.lines||[]).flatMap(l=>l.words||[]).map(w=>({text:w.text,bbox:[w.bbox.x0,w.bbox.y0,w.bbox.x1,w.bbox.y1],confidence:w.confidence}));
 return groupItems(words,canvas.width,canvas.height,page,"OCR");
}
function summarize(pages,lines){
 const candidates=lines.map(parseCBCLine).filter(Boolean),counts={};candidates.forEach(r=>counts[r.id]=(counts[r.id]||0)+1);
 const duplicates=Object.entries(counts).filter(([,n])=>n>1).map(([id])=>CBC_FIELDS[id][0]),rows=candidates.filter(r=>counts[r.id]===1);
 return {rows,pages,missing:Object.entries(CBC_FIELDS).filter(([id])=>!rows.some(r=>r.id===id)).map(([,x])=>x[0]),duplicates};
}
function quality(lines){
 const result=summarize([],lines),complete=result.rows.filter(x=>x.complete);
 return complete.length*100+result.rows.length*10+complete.reduce((n,r)=>n+(r.confidence??100)/100,0);
}
function mergePageLines(native,ocr){
 const recognized=rows=>rows.map(line=>({line,row:parseCBCLine(line)})).filter(x=>x.row);
 const a=recognized(native),b=recognized(ocr),out=[];
 for(const id of Object.keys(CBC_FIELDS)){
  const x=a.filter(y=>y.row.id===id),y=b.filter(z=>z.row.id===id);
  if(x.length>1){out.push(...x.map(z=>z.line));continue;}
  if(x.length===0){out.push(...y.map(z=>z.line));continue;}
  if(x[0].row.complete||x[0].row.referenceOptions?.length||y.length!==1||!y[0].row.complete){out.push(x[0].line);continue;}
  // Avoid silently combining conflicting values from different physical rows.
  const same=["value","unit","low","high"].every(k=>!x[0].row[k]||x[0].row[k]===y[0].row[k]);
  const px=x[0].row.bbox,py=y[0].row.bbox;
  const aligned=px&&py&&Math.abs((px[1]+px[3]/2)-(py[1]+py[3]/2))<.035;
  out.push(same&&aligned?y[0].line:x[0].line);
 }
 return out;
}
function abortCheck(signal){if(signal?.aborted)throw new DOMException("Report processing cancelled","AbortError");}
function awaitAbortable(promise,signal){
 if(!signal)return promise;
 return new Promise((resolve,reject)=>{
  const abort=()=>{signal.removeEventListener("abort",abort);reject(new DOMException("Report processing cancelled","AbortError"));};
  signal.addEventListener("abort",abort,{once:true});
  Promise.resolve(promise).then(v=>{signal.removeEventListener("abort",abort);resolve(v);},e=>{signal.removeEventListener("abort",abort);reject(e);});
  if(signal.aborted)abort();
 });
}
async function extractCBC(file,signal){
 abortCheck(signal);
 if(!file||file.size<1||file.size>8*1024*1024)throw Error("Use PDF, PNG or JPEG up to 8 MB.");
 const bytes=new Uint8Array(await file.arrayBuffer()),isPDF=bytes.length>=4&&bytes.slice(0,4).every((b,i)=>b===[37,80,68,70][i]),isPNG=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71,isJPEG=bytes[0]===255&&bytes[1]===216;
 let worker=null,pdfTask=null,pages=[],lines=[];
 const cancel=()=>{if(worker){const w=worker;worker=null;Promise.resolve(w.terminate()).catch(()=>{});}if(pdfTask)Promise.resolve(pdfTask.destroy()).catch(()=>{});};
 signal?.addEventListener("abort",cancel,{once:true});
 const getWorker=async()=>{abortCheck(signal);if(!worker){const w=await createOCR(signal);if(signal?.aborted){await w.terminate();abortCheck(signal);}worker=w;}return worker;};
 try{
  if(isPDF){
   progress("Reading PDF on your device…");
   const pdfjs=await import("/vendor/pdf/pdf.min.mjs");abortCheck(signal);
   pdfjs.GlobalWorkerOptions.workerSrc="/vendor/pdf/pdf.worker.min.mjs";
   const task=pdfTask=pdfjs.getDocument({data:bytes,standardFontDataUrl:location.origin+"/vendor/pdf/standard_fonts/",cMapUrl:location.origin+"/vendor/pdf/cmaps/",cMapPacked:true,wasmUrl:location.origin+"/vendor/pdf/wasm/",isEvalSupported:false,enableXfa:false,stopAtErrors:true});
   let pdf=null;
   try{
    pdf=await task.promise;if(pdf.numPages>10||pdf.numPages<1)throw Error("Use an unlocked PDF of 1–10 pages.");
    for(let n=1;n<=pdf.numPages;n++){
     abortCheck(signal);
     progress("Reading PDF page "+n+" of "+pdf.numPages+"…");
     const page=await pdf.getPage(n),base=page.getViewport({scale:1}),scale=Math.min(2.2,2200/Math.max(base.width,base.height)),viewport=page.getViewport({scale});
     const canvas=document.createElement("canvas");canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
     await page.render({canvas,canvasContext:canvas.getContext("2d"),viewport}).promise;
     pages.push(previewCanvas(canvas));
     const text=await page.getTextContent(),spans=text.items.filter(x=>x.str).map(x=>{let tx=pdfjs.Util.transform(viewport.transform,x.transform),h=Math.max(2,Math.hypot(tx[2],tx[3])),width=Math.max(1,x.width*scale);return {text:x.str,bbox:[tx[4],tx[5]-h,tx[4]+width,tx[5]+h*.2],confidence:null};});
     let group=groupItems(spans,canvas.width,canvas.height,n-1,"PDF text");
     if(summarize([],group).rows.filter(r=>r.complete||r.referenceOptions?.length).length<6){
      try{const ocr=await readOCR(canvas,n-1,await getWorker(),signal);abortCheck(signal);group=mergePageLines(group,ocr);}catch(e){abortCheck(signal);/* preserve native text if local OCR fails */}
     }
     lines.push(...group);page.cleanup();
    }
   }finally{if(!signal?.aborted){if(pdf)await pdf.destroy();else await task.destroy();}pdfTask=null;}
  }else if(isPNG||isJPEG){
   progress("Opening image on your device…");
   const bitmap=await createImageBitmap(file);try{
    if(bitmap.width*bitmap.height>16000000)throw Error("Image exceeds 16 megapixels.");
    const ratio=Math.min(1,2500/bitmap.width,3200/bitmap.height),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const w=await getWorker(),score=quality;
    let best={canvas,lines:await readOCR(canvas,0,w,signal)};
    if(score(best.lines)<660){progress("Improving the photo and reading again…");const c=enhance(canvas,0),l=await readOCR(c,0,w,signal);if(score(l)>score(best.lines))best={canvas,lines:l};}
    if(score(best.lines)<220)for(const turn of [1,3,2]){abortCheck(signal);progress("Checking whether the photo is turned…");const c=enhance(canvas,turn),l=await readOCR(c,0,w,signal);if(score(l)>score(best.lines))best={canvas:c,lines:l};if(score(best.lines)>=660)break;}
    pages.push(previewCanvas(best.canvas));lines=best.lines;
   }finally{bitmap.close();}
  }else throw Error("Only PDF, PNG and JPEG are supported.");
  abortCheck(signal);return summarize(pages,lines);
 }finally{signal?.removeEventListener("abort",cancel);if(worker)await worker.terminate();}
}
async function localAPI(url,opts={}){
 try{
  if(url.startsWith("/api/sample/")){
   const fixture=window.REPORTMITRA_SAMPLES[url.split("/").pop()];if(!fixture)throw Error("Unknown sample.");return {ok:true,json:async()=>structuredClone(fixture)};
  }
  if(url==="/api/extract"){let result=await extractCBC(opts.body,opts.signal);return {ok:true,json:async()=>result};}
  if(url==="/api/compare"){
   const records=JSON.parse(opts.body);if(!Array.isArray(records)||!records.length||records.length>6||new Set(records.map(r=>r.id)).size!==records.length)throw Error("Verify at least one unique supported entry.");
   const results=records.map(row=>{if(row.verified!==true)throw Error("Unverified entries cannot be interpreted.");return {id:row.id,status:compareCBC(row)};});
   return {ok:true,json:async()=>({results})};
  }
  throw Error("Unknown action.");
 }catch(e){return {ok:false,json:async()=>({error:e.message||"Unable to process report."})};}
}
