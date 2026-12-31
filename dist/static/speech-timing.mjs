// Join actual PCM segments, producing exact section start times from sample lengths.
export function joinSpeechWavs(clips){
 if(!Array.isArray(clips)||!clips.length||clips.length>16)throw Error("Invalid speech segments");
 const text=(b,i)=>String.fromCharCode(...b.subarray(i,i+4));
 const parsed=clips.map(buffer=>{
  const b=new Uint8Array(buffer),d=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(b.length<44||text(b,0)!=="RIFF"||text(b,8)!=="WAVE")throw Error("Invalid WAV");
  let format=null,pcm=null;
  for(let i=12;i+8<=b.length;){let n=d.getUint32(i+4,true),start=i+8;if(start+n>b.length)throw Error("Truncated WAV");if(text(b,i)==="fmt ")format=b.slice(start,start+n);if(text(b,i)==="data")pcm=b.slice(start,start+n);i=start+n+(n%2);}
  if(!format||format.length<16||!pcm)throw Error("Missing PCM");
  const f=new DataView(format.buffer,format.byteOffset,format.byteLength);
  if(f.getUint16(0,true)!==1||f.getUint16(14,true)!==16||!f.getUint32(8,true))throw Error("Unsupported PCM");
  return {format:format.slice(0,16),pcm,bytesPerSecond:f.getUint32(8,true)};
 });
 const fmt=parsed[0].format,rate=parsed[0].bytesPerSecond;
 if(parsed.some(x=>x.format.some((v,i)=>v!==fmt[i])))throw Error("Different WAV formats");
 const total=parsed.reduce((n,x)=>n+x.pcm.length,0);if(total>20*1024*1024)throw Error("Speech too large");
 const wav=new Uint8Array(44+total),d=new DataView(wav.buffer),put=(i,s)=>wav.set([...s].map(c=>c.charCodeAt(0)),i);
 put(0,"RIFF");d.setUint32(4,36+total,true);put(8,"WAVE");put(12,"fmt ");d.setUint32(16,16,true);wav.set(fmt,20);put(36,"data");d.setUint32(40,total,true);
 let offset=0;const starts=[];for(const x of parsed){starts.push(offset/rate);wav.set(x.pcm,44+offset);offset+=x.pcm.length;}
 return {wav:wav.buffer,starts};
}
