import {joinSpeechWavs} from "../dist/static/speech-timing.mjs";
import assert from "node:assert/strict";
// Synthetic PCM clips exercise the timing logic without a network or speech model.
function clip(frames,rate=22050){
 const b=Buffer.alloc(44+frames*2);
 b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);
 b.write("data",36);b.writeUInt32LE(frames*2,40);
 return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
}
const a=clip(11025),b=clip(22050),c=clip(5512);
const joined=joinSpeechWavs([a,b,c]),wav=Buffer.from(joined.wav);
assert.deepEqual(joined.starts,[0,.5,1.5]);
assert.equal(wav.readUInt32LE(40),wav.length-44);
assert.equal(wav.length,44+2*(11025+22050+5512));
assert.throws(()=>joinSpeechWavs([a,clip(100,16000)]));
assert.throws(()=>joinSpeechWavs([new ArrayBuffer(44)]));
console.log("Neural WAV joining and exact section timing checks passed (synthetic PCM).");
