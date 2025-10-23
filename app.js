const signalType = document.getElementById("signalType");
const lengthInput = document.getElementById("length");
const noiseInput = document.getElementById("noise");
const generateBtn = document.getElementById("generate");
const compressBtn = document.getElementById("compress");
const exportBtn = document.getElementById("export");
const statusEl = document.getElementById("status");
const originalEl = document.getElementById("original");
const rleEl = document.getElementById("rle");
const deltaEl = document.getElementById("delta");
const metricsEl = document.getElementById("metrics");
const canvas = document.getElementById("chart");
const ctx = canvas.getContext("2d");

let samples = [];
let rle = [];
let delta = [];

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function generateSignal() {
  const n = Number(lengthInput.value);
  const noise = Number(noiseInput.value);
  const type = signalType.value;

  samples = [];
  for (let i = 0; i < n; i += 1) {
    let v = 0;

    if (type === "sine") {
      v = 50 + 35 * Math.sin((i / n) * Math.PI * 8);
    } else if (type === "steps") {
      const band = Math.floor((i / n) * 10);
      v = 12 + band * 9;
    } else if (type === "spikes") {
      v = 40 + (Math.random() < 0.06 ? rand(35, 65) : rand(-5, 5));
    } else {
      const a = 48 + 20 * Math.sin((i / n) * Math.PI * 5);
      const b = i % 45 < 8 ? 22 : 0;
      v = a + b + (i % 90 < 6 ? 25 : 0);
    }

    v += rand(-noise, noise);
    samples.push(Math.round(Math.max(0, Math.min(100, v))));
  }

  statusEl.textContent = `Generated ${n} samples`;
  compress();
}

function runLengthEncode(arr) {
  if (!arr.length) return [];
  const out = [];
  let current = arr[0];
  let count = 1;

  for (let i = 1; i < arr.length; i += 1) {
    if (arr[i] === current) count += 1;
    else {
      out.push([current, count]);
      current = arr[i];
      count = 1;
    }
  }
  out.push([current, count]);
  return out;
}

function deltaEncode(arr) {
  if (!arr.length) return [];
  const out = [arr[0]];
  for (let i = 1; i < arr.length; i += 1) {
    out.push(arr[i] - arr[i - 1]);
  }
  return out;
}

function drawChart() {
  ctx.fillStyle = "#040b16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const pad = { left: 56, right: 18, top: 18, bottom: 34 };
  const w = canvas.width - pad.left - pad.right;
  const h = canvas.height - pad.top - pad.bottom;

  ctx.strokeStyle = "rgba(160,200,245,0.2)";
  for (let i = 0; i <= 5; i += 1) {
    const y = pad.top + (i / 5) * h;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + w, y);
    ctx.stroke();
  }

  if (!samples.length) return;

  ctx.strokeStyle = "#79d0ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  samples.forEach((v, i) => {
    const x = pad.left + (i / Math.max(1, samples.length - 1)) * w;
    const y = pad.top + h - (v / 100) * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.fillStyle = "#d9e9ff";
  ctx.font = "12px Inter, sans-serif";
  ctx.fillText("Signal amplitude", 12, 16);
}

function compress() {
  rle = runLengthEncode(samples);
  delta = deltaEncode(samples);

  const originalSize = samples.length;
  const rleSize = rle.length * 2;
  const deltaSize = delta.length;

  const ratioRLE = originalSize > 0 ? originalSize / rleSize : 0;
  const ratioDelta = originalSize > 0 ? originalSize / deltaSize : 0;

  originalEl.textContent = JSON.stringify(samples.slice(0, 180)) + (samples.length > 180 ? " ..." : "");
  rleEl.textContent = JSON.stringify(rle.slice(0, 120)) + (rle.length > 120 ? " ..." : "");
  deltaEl.textContent = JSON.stringify(delta.slice(0, 180)) + (delta.length > 180 ? " ..." : "");

  metricsEl.innerHTML = [
    `Samples: ${samples.length}`,
    `Original Units: ${originalSize}`,
    `RLE Units: ${rleSize}`,
    `Delta Units: ${deltaSize}`,
    `RLE Ratio: ${ratioRLE.toFixed(2)}x`,
    `Delta Ratio: ${ratioDelta.toFixed(2)}x`,
  ]
    .map((m) => `<span class="pill">${m}</span>`)
    .join("");

  drawChart();
  statusEl.textContent = "Compressed";
}

function exportJson() {
  const payload = {
    signalType: signalType.value,
    length: Number(lengthInput.value),
    noise: Number(noiseInput.value),
    original: samples,
    rle,
    delta,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "signal-compression-export.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  statusEl.textContent = "Exported JSON";
}

generateBtn.addEventListener("click", generateSignal);
compressBtn.addEventListener("click", compress);
exportBtn.addEventListener("click", exportJson);

[signalType, lengthInput, noiseInput].forEach((el) => {
  el.addEventListener("input", generateSignal);
});

generateSignal();
