/**
 * Eritrina BioSignals - Canvas 2D High-Performance Visualizers
 * Renders 6000-sample electrome biosignals, PSD frequency bands, and telemetry charts.
 */

class ElectromeChart {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
    this.signalData = null;
    this.zoom = 1.0;
    this.panOffset = 0; // in sample index
    this.samplingRateHz = 100;
    this.initResizeListener();
  }

  initResizeListener() {
    if (!this.canvas) return;
    window.addEventListener("resize", () => this.resizeAndDraw());
  }

  setData(signalArray) {
    this.signalData = signalArray;
    this.resizeAndDraw();
  }

  setZoom(zoomFactor) {
    this.zoom = Math.max(1.0, Math.min(10.0, zoomFactor));
    this.resizeAndDraw();
  }

  setPan(panPercent) {
    if (!this.signalData) return;
    const maxOffset = Math.max(0, this.signalData.length - (this.signalData.length / this.zoom));
    this.panOffset = Math.floor((panPercent / 100) * maxOffset);
    this.resizeAndDraw();
  }

  resizeAndDraw() {
    if (!this.canvas || !this.ctx || !this.signalData) return;

    // Handle high DPI displays
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);

    this.draw(rect.width, rect.height);
  }

  draw(width, height) {
    const ctx = this.ctx;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    // Colors aligned with Eritrina Brand Palette
    const bgColor = isDark ? "#0a1410" : "#ffffff";
    const gridColor = isDark ? "#1b372c" : "#e2e8e4";
    const textColor = isDark ? "#729683" : "#687e74";
    const lineColor = isDark ? "#8ed66e" : "#173b2a";
    const centerZeroColor = isDark ? "#244738" : "#a4b8ab";

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    const padding = { top: 20, right: 30, bottom: 30, left: 60 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    // Determine min and max in the visible slice
    const totalSamples = this.signalData.length;
    const visibleCount = Math.floor(totalSamples / this.zoom);
    const startIdx = Math.min(this.panOffset, totalSamples - visibleCount);
    const endIdx = Math.min(totalSamples, startIdx + visibleCount);

    let minVal = -200;
    let maxVal = 200;

    for (let i = startIdx; i < endIdx; i++) {
      const v = this.signalData[i];
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }

    // Add padding to range
    const valRange = Math.max(100, (maxVal - minVal) * 1.15);
    const midVal = (maxVal + minVal) / 2;
    const yMin = midVal - valRange / 2;
    const yMax = midVal + valRange / 2;

    // Draw horizontal grid lines & Y-axis labels
    const gridStepCount = 5;
    ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace';
    ctx.fillStyle = textColor;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let g = 0; g <= gridStepCount; g++) {
      const norm = g / gridStepCount;
      const y = padding.top + chartH * (1 - norm);
      const val = yMin + norm * (yMax - yMin);

      ctx.strokeStyle = Math.abs(val) < (valRange / 10) ? centerZeroColor : gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + chartW, y);
      ctx.stroke();

      ctx.fillText(`${Math.round(val)} uV`, padding.left - 8, y);
    }

    // Draw vertical grid lines & X-axis time labels (seconds)
    const timeStepCount = 6;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    for (let t = 0; t <= timeStepCount; t++) {
      const norm = t / timeStepCount;
      const x = padding.left + chartW * norm;
      const currentSample = startIdx + norm * visibleCount;
      const seconds = (currentSample / this.samplingRateHz).toFixed(1);

      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, padding.top + chartH);
      ctx.stroke();

      ctx.fillText(`${seconds}s`, x, padding.top + chartH + 6);
    }

    // Draw raw signal waveform
    ctx.beginPath();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";

    const step = Math.max(1, Math.floor(visibleCount / chartW));

    for (let i = startIdx; i < endIdx; i += step) {
      const normX = (i - startIdx) / visibleCount;
      const x = padding.left + normX * chartW;

      const normY = (this.signalData[i] - yMin) / (yMax - yMin);
      const y = padding.top + chartH * (1 - normY);

      if (i === startIdx) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Chart header info
    ctx.fillStyle = textColor;
    ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`6.000 amostras a 100 Hz | Janela: ${((endIdx - startIdx) / 100).toFixed(1)}s`, padding.left, 4);
  }
}

class MiniTelemetryChart {
  constructor(canvasId, lineColor) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
    this.lineColor = lineColor || "#1a73e8";
  }

  setData(historyArray, key, unit) {
    if (!this.canvas || !this.ctx || !historyArray || historyArray.length === 0) return;

    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const ctx = this.ctx;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";

    ctx.clearRect(0, 0, width, height);

    const values = historyArray.map(item => item[key]);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const range = (max - min) * 1.2;
    const yMin = min - (range * 0.1);
    const yMax = max + (range * 0.1);

    const padTop = 10;
    const padBottom = 15;
    const chartH = height - padTop - padBottom;

    // Draw area fill
    ctx.beginPath();
    for (let i = 0; i < values.length; i++) {
      const x = (i / (values.length - 1)) * width;
      const normY = (values[i] - yMin) / (yMax - yMin);
      const y = padTop + chartH * (1 - normY);

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();

    ctx.fillStyle = isDark ? "rgba(36, 71, 56, 0.35)" : "rgba(237, 247, 238, 0.6)";
    ctx.fill();

    // Draw line
    ctx.beginPath();
    for (let i = 0; i < values.length; i++) {
      const x = (i / (values.length - 1)) * width;
      const normY = (values[i] - yMin) / (yMax - yMin);
      const y = padTop + chartH * (1 - normY);

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = this.lineColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw dot at latest point
    const lastIdx = values.length - 1;
    const lastX = width;
    const lastNormY = (values[lastIdx] - yMin) / (yMax - yMin);
    const lastY = padTop + chartH * (1 - lastNormY);

    ctx.beginPath();
    ctx.arc(lastX - 2, lastY, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = this.lineColor;
    ctx.fill();
  }
}

window.ElectromeChart = ElectromeChart;
window.MiniTelemetryChart = MiniTelemetryChart;
