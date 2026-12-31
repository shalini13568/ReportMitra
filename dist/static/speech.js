/* Gentle female neural speech; full online speech is explicitly opt-in. */
"use strict";
(() => {
 let audioBaseSpeed=.85;
 let sequence=0,url=null,dock=null,active=false,lastText=null,lastLang=null,pending=null,options={},speed=.85,timing=[];
 function highlight(index){document.querySelectorAll("[data-medical-section]").forEach(el=>el.classList.toggle("speaking-section",Number(el.dataset.medicalSection)===index));}
 function syncSection(){if(!timing.length||!dock)return;const a=dock.querySelector("audio");if(a.paused||a.ended){highlight(-1);return;}let i=0;while(i+1<timing.length&&a.currentTime>=timing[i+1])i++;highlight(i);}
 const friendlyText=(text,lang)=>{
  if(lang==="hi")return String(text)
   .replace(/(?:(?:[x×]\s*)?10\s*\^?\s*6|(?:[x×]\s*)?10⁶|millions?|mill?|mil)(?:\s+cells?)?\s*\/\s*[uµμ]L/gi,"मिलियन प्रति माइक्रोलीटर")
   .replace(/(?:(?:[x×]\s*)?10\s*\^?\s*3|(?:[x×]\s*)?10³|thousands?)\s*\/\s*[uµμ]L/gi,"हज़ार प्रति माइक्रोलीटर")
   .replace(/cells?\s*\/\s*[uµμ]L/gi,"कोशिकाएँ प्रति माइक्रोलीटर")
   .replace(/lakhs?\s*\/\s*(?:cu\.?\s*mm\.?|cumm|mm3|mm³)/gi,"लाख प्रति घन मिलीमीटर")
   .replace(/(?:cells\s*)?\/\s*(?:cu\.?\s*mm\.?|cumm|mm3|mm³)/gi,"कोशिकाएँ प्रति घन मिलीमीटर")
   .replace(/(?:g|gm|gms)\s*%/gi,"ग्राम प्रति सौ मिलीलीटर")
   .replace(/(?:g|gm|gms)\s*\/\s*dL/gi,"ग्राम प्रति डेसीलीटर").replace(/\bfL\b/gi,"फेम्टोलीटर")
   .replace(/%/g," प्रतिशत").replace(/(\d)\.(\d+)/g,(_,a,b)=>a+" दशमलव "+b.split("").join(" "))
   .replace(/\bRBC\b/g,"आर बी सी").replace(/\bWBC\b/g,"डब्ल्यू बी सी").replace(/\bMCV\b/g,"एम सी वी");
  const te=lang==="te";
  return String(text).replace(/(?:(?:[x×]\s*)?10\s*\^?\s*6|(?:[x×]\s*)?10⁶|millions?|mill?|mil)(?:\s+cells?)?\s*\/\s*[uµμ]L/gi,te?"మిలియన్ ప్రతి మైక్రోలీటరుకు":"million per microliter")
   .replace(/(?:(?:[x×]\s*)?10\s*\^?\s*3|(?:[x×]\s*)?10³|thousands?)\s*\/\s*[uµμ]L/gi,te?"వెయ్యి ప్రతి మైక్రోలీటరుకు":"thousand per microliter")
   .replace(/cells?\s*\/\s*[uµμ]L/gi,te?"కణాలు ప్రతి మైక్రోలీటరుకు":"cells per microliter")
   .replace(/lakhs?\s*\/\s*(?:cu\.?\s*mm\.?|cumm|mm3|mm³)/gi,te?"లక్షలు ప్రతి ఘన మిల్లీమీటరుకు":"lakh per cubic millimeter")
   .replace(/cells\s*\/\s*(?:cu\.?\s*mm\.?|cumm|mm3|mm³)/gi,te?"కణాలు ప్రతి ఘన మిల్లీమీటరుకు":"cells per cubic millimeter")
   .replace(/(?:g|gm|gms)\s*%/gi,te?"గ్రాములు ప్రతి వంద మిల్లీలీటర్లకు":"grams per hundred milliliters")
   .replace(/(?:g|gm|gms)\s*\/\s*dL/gi,te?"గ్రాములు ప్రతి డెసిలీటరుకు":"grams per deciliter")
   .replace(/\bfL\b/gi,te?"ఫెమ్టోలీటర్లు":"femtoliters").replace(/%/g,te?" శాతం":" percent")
   .replace(/(\d)\.(\d+)/g,(_,a,b)=>a+(te?" పాయింట్ ":" point ")+b.split("").join(" "));
 };
 function ensureDock(){
  if(dock)return dock;
  dock=document.createElement("section");dock.id="audioDock";dock.className="audio-dock";dock.hidden=true;
  dock.innerHTML='<div class="audio-dock-head"><div><span class="audio-icon" aria-hidden="true">♪</span><strong id="audioTitle">Audio explanation</strong></div><button id="audioClose" class="ghost" aria-label="Stop and close audio">✕</button></div><p id="audioStatus" role="status"></p><audio id="audioPlayer" controls preload="metadata" hidden></audio><label class="speed-control" for="voiceSpeed">Voice speed <select id="voiceSpeed"><option value=".75">Slow</option><option value=".85" selected>Gentle</option><option value="1">Standard</option></select></label><button id="privateNeural" class="primary audio-alt" hidden>Play private neural voice</button><button id="onlineFull" class="primary audio-alt" hidden>Play online female voice (full explanation)</button><button id="naturalVoice" class="primary audio-alt" hidden>Play natural voice</button><button id="voiceOptions" class="ghost audio-alt" hidden>Change voice</button>';
  document.body.appendChild(dock);const player=dock.querySelector("audio");player.addEventListener("play",()=>{document.body.classList.add("reading-aloud");syncSection();});player.addEventListener("timeupdate",syncSection);player.addEventListener("seeked",syncSection);for(const event of ["pause","ended","error"])player.addEventListener(event,()=>{document.body.classList.remove("reading-aloud");highlight(-1);});dock.querySelector("#audioClose").onclick=()=>stop();dock.querySelector("#onlineFull").onclick=onlineFull;dock.querySelector("#naturalVoice").onclick=neural;dock.querySelector("#privateNeural").onclick=privateNeural;dock.querySelector("#voiceOptions").onclick=()=>{dock.classList.remove("compact");dock.querySelector("#voiceOptions").hidden=true;};dock.querySelector("#voiceSpeed").onchange=e=>{speed=Number(e.target.value);const p=dock.querySelector("audio");if(!p.hidden)p.playbackRate=speed/audioBaseSpeed;};
  return dock;
 }
 function dispose(){
  timing=[];highlight(-1);document.body.classList.remove("reading-aloud");
  if(pending){pending.abort();pending=null;}
  if(dock){let p=dock.querySelector("audio");p.pause();p.removeAttribute("src");p.load();p.hidden=true;}
  if(url){URL.revokeObjectURL(url);url=null;}
 }
 function stop(){sequence++;active=false;dispose();lastText=null;lastLang=null;options={};if(dock)dock.hidden=true;}
 function status(msg,lang){ensureDock().querySelector("#audioStatus").textContent=msg;dock.querySelector("#audioTitle").textContent=({te:"తెలుగు వివరణ",hi:"हिन्दी व्याख्या",en:"English explanation"})[lang];}
 function playAudio(blob,lang,message,baseSpeed=speed){
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(blob);
  const player=dock.querySelector("audio");
  audioBaseSpeed=baseSpeed;player.src=url;player.playbackRate=speed/audioBaseSpeed;player.hidden=false;dock.classList.add("compact");dock.querySelector("#voiceOptions").hidden=false;status(message,lang);
  player.play().catch(()=>{});
 }
 async function privateNeural(){
  if(!active||!lastText)return;
  const lang=lastLang;
  if(!confirm(mitraTranslate(lang,"Play the gentle female voice? Your explanation is processed by this app server, not an online speech provider.","మృదువైన మహిళా స్వరంలో వినాలా? వివరణ ఈ యాప్ సర్వర్‌లోనే ప్రాసెస్ అవుతుంది.","मधुर महिला स्वर सुनें? व्याख्या इसी ऐप सर्वर पर बनेगी, ऑनलाइन वॉइस सेवा पर नहीं।")))return;
  dispose();const id=++sequence;
  const btn=dock.querySelector("#privateNeural");btn.disabled=true;
  dock.querySelector("#naturalVoice").disabled=false;dock.querySelector("#onlineFull").disabled=false;
  status(lang==="te"?"సర్వర్‌లో సహజ వాయిస్ సిద్ధమవుతోంది…":"Generating neural speech on the app server…",lang);
  const controller=new AbortController();pending=controller;
  try{
   const parts=options.segments?.length?options.segments:[lastText],clips=[],generationSpeed=speed;
   for(const part of parts){
    if(!active||id!==sequence)return;
    const resp=await fetch("/api/voice/private",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:friendlyText(part,lang),lang,speed:generationSpeed,consent:true}),signal:controller.signal});
    if(!resp.ok)throw new Error("Speech unavailable");clips.push(await resp.arrayBuffer());
   }
   if(!active||id!==sequence)return;
   const {joinSpeechWavs}=await import("./speech-timing.mjs");
   if(!active||id!==sequence)return;
   const combined=joinSpeechWavs(clips);timing=options.segments?.length===combined.starts.length?combined.starts:[];
   playAudio(new Blob([combined.wav],{type:"audio/wav"}),lang,mitraTranslate(lang,"Gentle female audio is ready.","మృదువైన మహిళా స్వరం సిద్ధంగా ఉంది.","मधुर महिला स्वर तैयार है।"),generationSpeed);

  }catch(e){
   if(active&&id===sequence&&e.name!=="AbortError")status(mitraTranslate(lang,"Gentle voice could not play. Retry, or run SETUP_PRIVATE_VOICES.bat and restart.","మృదువైన స్వరం అందుబాటులో లేదు. మళ్లీ ప్రయత్నించండి లేదా SETUP_PRIVATE_VOICES.bat అమలు చేసి యాప్‌ను మళ్లీ ప్రారంభించండి.","मधुर स्वर उपलब्ध नहीं है। फिर प्रयास करें या SETUP_PRIVATE_VOICES.bat चलाकर ऐप पुनः शुरू करें।"),lang);
  }finally{if(pending===controller)pending=null;if(active&&id===sequence)btn.disabled=false;}
 }
 // Decode the actual MP3 clips to matching PCM in the browser, then preserve
 // exact section timing without adding a heavy encoder to the hosted server.
 async function decodeOnlineClips(clips){
  if(!Array.isArray(clips)||!clips.length||clips.length>8)throw Error("Invalid voice response");
  const AudioCtx=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtx)throw Error("Audio decoding unavailable");
  const ctx=new AudioCtx();
  try{
   const waves=[];
   for(const clip of clips){
    const bytes=Uint8Array.from(atob(clip),c=>c.charCodeAt(0));
    const decoded=await ctx.decodeAudioData(bytes.buffer);
    const frames=decoded.length,rate=decoded.sampleRate;
    if(frames<=0||frames>rate*180)throw Error("Invalid audio duration");
    const b=new ArrayBuffer(44+frames*2),v=new DataView(b);
    const write=(offset,text)=>[...text].forEach((c,i)=>v.setUint8(offset+i,c.charCodeAt(0)));
    write(0,"RIFF");v.setUint32(4,b.byteLength-8,true);write(8,"WAVE");write(12,"fmt ");
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);
    v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);write(36,"data");v.setUint32(40,frames*2,true);
    const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
    for(let i=0;i<frames;i++){
     const sample=Math.max(-1,Math.min(1,channels.reduce((sum,c)=>sum+c[i],0)/channels.length));
     v.setInt16(44+i*2,sample<0?sample*32768:sample*32767,true);
    }
    waves.push(b);
   }
   const {joinSpeechWavs}=await import("./speech-timing.mjs");
   return joinSpeechWavs(waves);
  }finally{await ctx.close().catch(()=>{});}
 }
 async function onlineFull(){
  if(!active||!lastText)return;
  const lang=lastLang;
  const consent=mitraTranslate(lang,
   "Online voice sends the spoken explanation, including verified test values, to Microsoft Edge's online speech service. Use only a fictional or de-identified report. Do not include names, IDs or contact details. External handling is subject to the provider. Continue?",
   "ఆన్‌లైన్ వాయిస్ ధృవీకరించిన పరీక్ష విలువలతో సహా వివరణను Microsoft Edge ఆన్‌లైన్ స్వర సేవకు పంపుతుంది. నమూనా లేదా గుర్తింపు వివరాలు తొలగించిన రిపోర్ట్ మాత్రమే వాడండి. పేర్లు, ఐడీలు, సంప్రదింపు వివరాలు ఇవ్వకండి. కొనసాగించాలా?",
   "ऑनलाइन आवाज़ सत्यापित जाँच मानों सहित व्याख्या Microsoft Edge की ऑनलाइन आवाज़ सेवा को भेजती है। केवल काल्पनिक या पहचान-रहित रिपोर्ट इस्तेमाल करें। नाम, आईडी या संपर्क विवरण न दें। आगे बढ़ें?");
  if(!window.confirm(consent))return;
  dispose();const id=++sequence,btn=dock.querySelector("#onlineFull");
  dock.classList.remove("compact");dock.querySelector("#voiceOptions").hidden=true;
  btn.disabled=true;dock.querySelector("#privateNeural").disabled=false;dock.querySelector("#naturalVoice").disabled=false;
  status(mitraTranslate(lang,"Preparing full online female voice…","పూర్తి ఆన్‌లైన్ మహిళా స్వరం సిద్ధమవుతోంది…","पूरी ऑनलाइन महिला आवाज़ तैयार हो रही है…"),lang);
  const controller=new AbortController();pending=controller;
  try{
   const parts=options.segments?.length?options.segments:[lastText];
   const response=await fetch("/api/voice/online-full",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({segments:parts.map(part=>friendlyText(part,lang)),lang,consent:true,deidentified:true}),signal:controller.signal});
   if(!response.ok)throw Error("Online voice unavailable");
   const data=await response.json();
   if(!active||id!==sequence)return;
   if(!Array.isArray(data.clips)||data.clips.length!==parts.length)throw Error("Invalid audio");
   const message=mitraTranslate(lang,"Gentle female audio is ready.","మృదువైన మహిళా స్వరం సిద్ధంగా ఉంది.","मधुर महिला स्वर तैयार है।");
   if(parts.length===1){
    const bytes=Uint8Array.from(atob(data.clips[0]),c=>c.charCodeAt(0));
    playAudio(new Blob([bytes],{type:"audio/mpeg"}),lang,message,.85);
   }else{
    const combined=await decodeOnlineClips(data.clips);
    if(!active||id!==sequence)return;
    timing=combined.starts;
    playAudio(new Blob([combined.wav],{type:"audio/wav"}),lang,message,.85);
   }
  }catch(e){
   if(active&&id===sequence&&e.name!=="AbortError")status(mitraTranslate(lang,"Online voice could not play. Retry or choose the private voice if available.","ఆన్‌లైన్ స్వరం వినిపించలేదు. మళ్లీ ప్రయత్నించండి లేదా అందుబాటులో ఉంటే ప్రైవేట్ స్వరం ఎంచుకోండి.","ऑनलाइन आवाज़ नहीं चली। फिर प्रयास करें या उपलब्ध हो तो निजी स्वर चुनें।"),lang);
  }finally{if(pending===controller)pending=null;if(active&&id===sequence)btn.disabled=false;}
 }
 async function neural(){
  if(!active||!lastText||!options.topic)return;
  const lang=lastLang;
  const consent=mitraTranslate(lang,"Online voice sends only the general test topic, never your values. Continue?","ఆన్‌లైన్ వాయిస్‌కు పరీక్ష పేరు మాత్రమే పంపుతాం. మీ విలువలు పంపము. కొనసాగించాలా?","ऑनलाइन आवाज़ को केवल जाँच का विषय भेजा जाएगा, आपके परिणाम नहीं। आगे बढ़ें?");
  if(!window.confirm(consent))return;
  dispose();const id=++sequence;
  const btn=dock.querySelector("#naturalVoice");btn.disabled=true;dock.querySelector("#privateNeural").disabled=false;dock.querySelector("#onlineFull").disabled=false;
  status(mitraTranslate(lang,"Preparing natural voice…","సహజమైన తెలుగు వాయిస్ సిద్ధమవుతోంది…","प्राकृतिक हिन्दी आवाज़ तैयार हो रही है…"),lang);
  const controller=new AbortController();pending=controller;
  try{
   const resp=await fetch("/api/voice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({topic:options.topic,lang,consent:true,fictional:false}),signal:controller.signal});
   if(!resp.ok)throw new Error("Speech unavailable");
   const blob=await resp.blob();
   if(active&&id===sequence)playAudio(blob,lang,mitraTranslate(lang,"General definition only. Use the private female voice for the full explanation.","ఇది సాధారణ వివరణ మాత్రమే. పూర్తి వివరణ కోసం ప్రైవేట్ మహిళా స్వరాన్ని ఉపయోగించండి.","केवल सामान्य जानकारी। पूरी व्याख्या के लिए निजी महिला स्वर चुनें।"),.85);
  }catch(e){
   if(active&&id===sequence&&e.name!=="AbortError")status(mitraTranslate(lang,"Online female voice is unavailable. Check your internet and retry.","ఆన్‌లైన్ మహిళా స్వరం అందుబాటులో లేదు. ఇంటర్నెట్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.","ऑनलाइन महिला स्वर उपलब्ध नहीं है। इंटरनेट जाँचकर फिर प्रयास करें।"),lang);
  }finally{
   if(pending===controller)pending=null;
   if(active&&id===sequence)btn.disabled=false;
  }
 }
 async function speak(text,lang,config={}){
  if(!text)return;
  stop();lastText=String(text);lastLang=lang;options={fictional:config.fictional===true,topic:config.topic||null,segments:Array.isArray(config.segments)?config.segments.slice(0,8):null};active=true;const id=sequence;
  const panel=ensureDock();panel.hidden=false;panel.classList.remove("compact");panel.querySelector("#voiceOptions").hidden=true;panel.querySelector(".speed-control").firstChild.textContent=mitraTranslate(lang,"Voice speed ","వాయిస్ వేగం ","आवाज़ की गति ");
  ["Slow","Gentle","Standard"].forEach((v,i)=>panel.querySelector("#voiceSpeed").options[i].textContent=mitraTranslate(lang,v,["నెమ్మదిగా","సాధారణం","వేగంగా"][i],["धीमा","मध्यम","सामान्य"][i]));
  panel.querySelector("#voiceOptions").textContent=mitraTranslate(lang,"Change voice","వాయిస్ మార్చండి","आवाज़ बदलें");
  const natural=panel.querySelector("#naturalVoice"),privateBtn=panel.querySelector("#privateNeural"),fullBtn=panel.querySelector("#onlineFull");
  natural.hidden=true;natural.disabled=false;privateBtn.hidden=true;privateBtn.disabled=false;fullBtn.hidden=true;fullBtn.disabled=false;

  status(mitraTranslate(lang,"Checking available voices…","వాయిస్ సేవను తనిఖీ చేస్తున్నాం…","उपलब्ध आवाज़ें देख रहे हैं…"),lang);
  try{
   const res=await fetch("/api/voice/capabilities",{cache:"no-store"});
   if(!res.ok)throw new Error("No speech server");
   const data=await res.json();
   if(!active||id!==sequence)return;
   if(data.private_neural?.[lang]){
    privateBtn.hidden=false;privateBtn.textContent=mitraTranslate(lang,"Play gentle female voice (full explanation)","మృదువైన మహిళా స్వరం (పూర్తి వివరణ)","मधुर महिला स्वर (पूरी व्याख्या)");
   }
   if(data.neural&&options.topic){
    natural.hidden=false;
    natural.textContent=mitraTranslate(lang,"Gentle female voice online (definition only)","ఆన్‌లైన్ మహిళా స్వరం (సాధారణ వివరణ మాత్రమే)","ऑनलाइन महिला स्वर (सामान्य जानकारी)");
   }
   if(data.online_full){
    fullBtn.hidden=false;fullBtn.textContent=mitraTranslate(lang,"Play gentle female voice online (full explanation)","ఆన్‌లైన్ మహిళా స్వరం (పూర్తి వివరణ)","ऑनलाइन महिला स्वर (पूरी व्याख्या)");
    status(mitraTranslate(lang,"Full online narration is available after consent. Use fictional or de-identified reports only.","సమ్మతి తర్వాత పూర్తి ఆన్‌లైన్ వివరణ అందుబాటులో ఉంటుంది. గుర్తింపు వివరాలు తొలగించిన రిపోర్ట్ మాత్రమే వాడండి.","सहमति के बाद पूरी ऑनलाइन व्याख्या उपलब्ध है। केवल पहचान-रहित रिपोर्ट इस्तेमाल करें।"),lang);
    await onlineFull();
    return;
   }
   if(!privateBtn.hidden){
    status(mitraTranslate(lang,"Gentle female neural voice is ready for the full explanation.","పూర్తి వివరణ కోసం మృదువైన మహిళా స్వరం సిద్ధంగా ఉంది.","पूरी व्याख्या के लिए मधुर महिला स्वर तैयार है।"),lang);
    await privateNeural();
    return;
   }
   if(!data.private_allowed){
    status(mitraTranslate(lang,"Full-result voice is available in the local app. Online female voice reads general definitions only.","పూర్తి వివరణ స్వరం స్థానిక యాప్‌లో అందుబాటులో ఉంటుంది. ఆన్‌లైన్ మహిళా స్వరం సాధారణ అర్థాన్ని మాత్రమే చదువుతుంది.","पूरी व्याख्या का स्वर स्थानीय ऐप में उपलब्ध है। ऑनलाइन महिला स्वर केवल सामान्य परिभाषाएँ पढ़ता है।"),lang);
    return;
   }
  }catch{}
  if(active&&id===sequence)status(mitraTranslate(lang,"Gentle female voice is not installed. Run SETUP_PRIVATE_VOICES.bat once and restart the app for full narration.","పూర్తి వివరణ కోసం SETUP_PRIVATE_VOICES.bat అమలు చేసి యాప్‌ను మళ్లీ ప్రారంభించండి.","पूरी व्याख्या सुनने के लिए SETUP_PRIVATE_VOICES.bat चलाकर ऐप पुनः शुरू करें।"),lang);
 }
 window.mitraSpeak=speak;window.mitraStop=stop;
})();
