class HifzPcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (output) for (const channel of output) channel.fill(0);
    if (!input || input.length === 0 || !input[0]) return true;
    const mono = input[0];
    this.port.postMessage(mono.slice());
    return true;
  }
}
registerProcessor("hifz-pcm-capture", HifzPcmCaptureProcessor);
