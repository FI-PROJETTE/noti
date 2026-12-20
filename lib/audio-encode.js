import { Mp3Encoder } from "@breezystack/lamejs";

// 録音データ(webm等)を、モノラル・低ビットレートのMP3に変換する
export async function encodeToMp3Mono(blob, { sampleRate = 22050, bitrateKbps = 32 } = {}) {
  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);

    // モノラルに落とす(チャンネルを平均)
    const channelCount = decoded.numberOfChannels;
    const length = decoded.length;
    const mono = new Float32Array(length);
    for (let ch = 0; ch < channelCount; ch++) {
      const data = decoded.getChannelData(ch);
      for (let i = 0; i < length; i++) mono[i] += data[i] / channelCount;
    }

    // サンプルレートを落とす(簡易な間引き)
    const ratio = decoded.sampleRate / sampleRate;
    const outLength = Math.floor(length / ratio);
    const resampled = new Int16Array(outLength);
    for (let i = 0; i < outLength; i++) {
      const srcIndex = Math.floor(i * ratio);
      const sample = Math.max(-1, Math.min(1, mono[srcIndex]));
      resampled[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }

    const encoder = new Mp3Encoder(1, sampleRate, bitrateKbps);
    const chunkSize = 1152;
    const mp3Chunks = [];
    for (let i = 0; i < resampled.length; i += chunkSize) {
      const chunk = resampled.subarray(i, i + chunkSize);
      const mp3buf = encoder.encodeBuffer(chunk);
      if (mp3buf.length > 0) mp3Chunks.push(mp3buf);
    }
    const end = encoder.flush();
    if (end.length > 0) mp3Chunks.push(end);

    return new Blob(mp3Chunks, { type: "audio/mpeg" });
  } finally {
    await audioCtx.close().catch(() => {});
  }
}