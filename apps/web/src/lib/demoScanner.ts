import samples from './demoBarcodes.json';

// 原图条纹与印字不完全一致。仅在用户选择原图演示时匹配这五张图案。
// profile 为原图条码区域逐列平均亮度（4 位），不包含包装或摄像头画面。
const patterns = samples.map(({ code, profile }) => {
  const pixels = Array.from(profile, (hex) => parseInt(hex, 16));
  const mean = pixels.reduce((a, b) => a + b, 0) / pixels.length;
  const norm = Math.sqrt(pixels.reduce((s, x) => s + (x - mean) ** 2, 0));
  return { code, weights: pixels.map((x) => (x - mean) / norm) };
});

function matchRow(row: Uint8ClampedArray) {
  const low = Math.min(...row), high = Math.max(...row);
  if (high - low < 30) return; // 容忍更模糊的画面（iPhone 对焦偏软）
  const starts: number[] = [], ends: number[] = [];
  let last = -row.length;
  for (let x = 0; x < row.length; x++) {
    if (row[x] > (low + high) / 2) continue;
    if (x - last > row.length * 0.03) {
      if (last >= 0) ends.push(last);
      starts.push(x);
    }
    last = x;
  }
  if (last >= 0) ends.push(last);
  // 只对居中的完整条码做归一化相关匹配，允许边缘有少量模糊。
  let best = 0.6, code;
  for (const left of starts) for (const right of ends) {
    if (left > row.length / 2 || right < row.length / 2 || right - left < 120) continue;
    if (Math.abs(left + right - row.length) > row.length * 0.28) continue;
    for (const pattern of patterns) {
      const w = pattern.weights;
      const step = (right - left + 1) / w.length;
      for (const offset of [-0.4, 0, 0.4]) {
        let sum = 0, squares = 0, dot = 0;
        for (let i = 0; i < w.length; i++) {
          const x = row[left + Math.floor((i + 0.5 + offset) * step)];
          sum += x; squares += x * x; dot += x * w[i];
        }
        const score = dot / Math.sqrt(squares - sum * sum / w.length);
        if (score > best) { best = score; code = pattern.code; }
      }
    }
  }
  return code;
}

export function demoReader() {
  const band = document.createElement('canvas');
  band.width = 640; band.height = 100;
  const bandCtx = band.getContext('2d', { willReadFrequently: true })!;
  const line = document.createElement('canvas');
  line.width = 640; line.height = 1;
  const lineCtx = line.getContext('2d', { willReadFrequently: true })!;
  return (video: HTMLVideoElement) => {
    const portrait = video.videoWidth < video.videoHeight;
    if (portrait) {
      // 竖屏流（iPhone 常见）：条码是竖着的，沿视频高度读中间一列，得到 640 长的一维亮度
      const cx = Math.floor(video.videoWidth / 2);
      lineCtx.drawImage(video, cx, 0, 1, video.videoHeight, 0, 0, 640, 1);
      const data = lineCtx.getImageData(0, 0, 640, 1).data;
      const row = new Uint8ClampedArray(640);
      for (let i = 0; i < 640; i++) row[i] = data[i * 4 + 1];
      return matchRow(row);
    }
    // 横屏流：读中间一带 + 多行投票（保持原逻辑）
    const h = video.videoWidth * band.height / band.width;
    bandCtx.drawImage(video, 0, (video.videoHeight - h) / 2, video.videoWidth, h, 0, 0, 640, 100);
    const pixels = bandCtx.getImageData(0, 0, 640, 100).data;
    const votes = new Map<string, number>();
    for (let y = 5; y < 100; y += 10) {
      const row = new Uint8ClampedArray(640);
      for (let x = 0; x < 640; x++) row[x] = pixels[(y * 640 + x) * 4 + 1];
      const code = matchRow(row);
      if (code) votes.set(code, (votes.get(code) ?? 0) + 1);
    }
    if (votes.size !== 1) return;
    const [code, count] = [...votes][0];
    if (count >= 2) return code;
  };
}
