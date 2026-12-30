// Turns the window's microphone into 16 kHz pieces for Friday's own wake-word engine.
class Ear extends AudioWorkletProcessor {
  constructor() {super(); this.out = new Int16Array(3200); this.n = 0; this.pos = 0; this.sum = 0; this.c = 0; this.step = sampleRate / 16000;}
  process(input) {
    const x = input[0][0]; if (!x) return true;
    for (const v of x) {
      this.sum += v; this.c++; this.pos++;
      if (this.pos >= this.step) {this.pos -= this.step; this.out[this.n++] = Math.max(-1, Math.min(1, this.sum / this.c)) * 32767; this.sum = this.c = 0;
        if (this.n === 3200) {this.port.postMessage(this.out.slice().buffer); this.n = 0;}}
    }
    return true;
  }
}
registerProcessor('ear', Ear);
