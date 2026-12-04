/**
 * Tactile High-DPI Pen Canvas for Phone & Tablet (Apple Pencil / Stylus / Touch)
 * Features:
 * - Authentic Dutch 4-line writing paper (bovenlijn, romplijn, grondlijn, onderlijn)
 * - Coalesced pointer events + midpoint quadratic smoothing + pressure/velocity ink modulation
 * - Stylus-only palm rejection toggle
 * - Real-human sample ghost overlay, start dots, and animated pen playback
 * - Parent recording export in normalized 4-line coordinate space
 */

export class PenCanvas {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.strokes = []; // Array of [{x, y, p, t}, ...] in CSS pixels relative to canvas
    this.activeStroke = null;
    this.activePointerId = null;

    // Settings
    this.penColor = options.penColor || '#1e3a8a';
    this.penSize = options.penSize || 5; // 3 = fijn, 5 = normaal, 8 = dik
    this.rulingMode = options.rulingMode || '4-lines'; // '4-lines' | '2-lines' | 'blank'
    this.showSlant = Boolean(options.showSlant);
    this.stylusOnly = Boolean(options.stylusOnly);
    this.showGhost = options.showGhost !== false;
    this.showStartDots = options.showStartDots !== false;
    this.readOnly = Boolean(options.readOnly);
    this.ghostColor = options.ghostColor || 'rgba(30, 58, 138, 0.19)';
    this.ghostWidthExtra = options.ghostWidthExtra ?? 1;
    this.onChange = options.onChange || (() => {});

    // Guide / Sample state
    this.guideSample = null;
    this.animating = false;
    this.animFrameId = null;
    this.animProgress = null; // { strokeIdx, pointIdx } during playback

    this.cssWidth = 600;
    this.cssHeight = 320;
    this.dpr = window.devicePixelRatio || 1;

    this._bindEvents();
    this._setupResize();
  }

  _setupResize() {
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement || this.canvas);
    } else {
      window.addEventListener('resize', () => this.resize());
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const prevW = this.cssWidth;
    const prevH = this.cssHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.cssWidth = rect.width;
    this.cssHeight = rect.height;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);

    // Rescale existing strokes proportionally if container resized
    if (prevW > 0 && prevH > 0 && this.strokes.length > 0 && (Math.abs(prevW - rect.width) > 2 || Math.abs(prevH - rect.height) > 2)) {
      const sx = rect.width / prevW;
      const sy = rect.height / prevH;
      for (const st of this.strokes) {
        for (const pt of st) {
          pt.x *= sx;
          pt.y *= sy;
        }
      }
    }
    this.render();
  }

  _bindEvents() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this._onDown(e));
    c.addEventListener('pointermove', (e) => this._onMove(e));
    c.addEventListener('pointerup', (e) => this._onUp(e));
    c.addEventListener('pointercancel', (e) => this._onUp(e));
    // Prevent Safari iOS gesture/selection interference while drawing
    c.addEventListener('touchstart', (e) => {
      if (!this.stylusOnly || e.touches.length > 1) {
        e.preventDefault();
      }
    }, { passive: false });
  }

  _getPoint(e, rect) {
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const isPen = e.pointerType === 'pen';
    const p = isPen && e.pressure > 0 ? e.pressure : 0.5;
    return { x, y, p, t: e.timeStamp || performance.now(), isPen };
  }

  _onDown(e) {
    if (this.readOnly) return;
    if (this.stylusOnly && e.pointerType !== 'pen') return;
    if (this.activePointerId !== null) return;
    e.preventDefault();
    this.stopAnimation();

    this.activePointerId = e.pointerId;
    try { this.canvas.setPointerCapture(e.pointerId); } catch {}

    const rect = this.canvas.getBoundingClientRect();
    const pt = this._getPoint(e, rect);
    this.activeStroke = [pt];
    this.strokes.push(this.activeStroke);
    this.render();
  }

  _onMove(e) {
    if (e.pointerId !== this.activePointerId || !this.activeStroke) return;
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const pt = this._getPoint(ev, rect);
      const last = this.activeStroke[this.activeStroke.length - 1];
      const dist = Math.hypot(pt.x - last.x, pt.y - last.y);
      if (dist >= 1.2) {
        this.activeStroke.push(pt);
      }
    }
    this.render();
  }

  _onUp(e) {
    if (e.pointerId !== this.activePointerId) return;
    e.preventDefault();
    try { this.canvas.releasePointerCapture(e.pointerId); } catch {}
    this.activePointerId = null;
    if (this.activeStroke && this.activeStroke.length === 1) {
      // Single tap dot (like dot on i or j!)
      const p = this.activeStroke[0];
      this.activeStroke.push({ x: p.x + 0.5, y: p.y + 0.5, p: p.p, t: p.t + 16, isPen: p.isPen });
    }
    this.activeStroke = null;
    this.render();
    this.onChange(this.strokes.length);
  }

  setGuideSample(sample) {
    this.stopAnimation();
    this.guideSample = sample;
    this.render();
  }

  setPenColor(color) {
    this.penColor = color;
    this.render();
  }

  setPenSize(size) {
    this.penSize = size;
    this.render();
  }

  setRulingMode(mode) {
    this.rulingMode = mode;
    this.render();
  }

  setShowSlant(val) {
    this.showSlant = val;
    this.render();
  }

  setStylusOnly(val) {
    this.stylusOnly = val;
  }

  setShowGhost(val) {
    this.showGhost = val;
    this.render();
  }

  undo() {
    this.stopAnimation();
    if (this.strokes.length > 0) {
      this.strokes.pop();
      this.render();
      this.onChange(this.strokes.length);
    }
  }

  clear() {
    this.stopAnimation();
    this.strokes = [];
    this.render();
    this.onChange(0);
  }

  /**
   * Computes the Dutch 4-line band geometry for 1 or N lines.
   */
  getBands(lineCount = 1) {
    const H = this.cssHeight;
    const count = Math.max(1, lineCount);
    const padY = count === 1 ? Math.max(16, H * 0.08) : Math.max(12, H * 0.05);
    const availH = H - padY * 2;
    const bandH = availH / count;
    const bands = [];
    for (let i = 0; i < count; i++) {
      const y0 = padY + i * bandH;
      // Classic Dutch 4-line proportions: ascender zone (28%), x-height zone (28%), descender zone (28%)
      const topY = y0 + bandH * 0.12;
      const waistY = y0 + bandH * 0.40;
      const baseY = y0 + bandH * 0.67;
      const bottomY = y0 + bandH * 0.94;
      bands.push({ y0, bandH, topY, waistY, baseY, bottomY });
    }
    return bands;
  }

  /**
   * Projects guide sample coordinates onto the canvas aligned cleanly to waistY & baseY.
   */
  getProjectedGuideStrokes() {
    if (!this.guideSample || !this.guideSample.strokes || !this.guideSample.strokes.length) return [];
    const s = this.guideSample;
    const lineCount = s.lineCount || 1;
    const bands = this.getBands(lineCount);
    const band0 = bands[0];

    // Align sample waistY -> band0.waistY, sample baseY -> band0.baseY
    const sampleSpanY = (s.box.baseY - s.box.waistY) || 520;
    const targetSpanY = band0.baseY - band0.waistY;
    let scale = targetSpanY / sampleSpanY;

    // Fit horizontally with comfortable margin if word/sentence is long
    const marginX = Math.max(20, this.cssWidth * 0.06);
    const availW = this.cssWidth - marginX * 2;
    if (s.box.width * scale > availW) {
      scale = availW / s.box.width;
    }

    const drawnW = s.box.width * scale;
    const offsetX = (this.cssWidth - drawnW) / 2;
    // Anchor vertically so baseline sits on band0.baseY (or centered if horizontally shrunk)
    const offsetY = band0.baseY - s.box.baseY * scale;

    return s.strokes.map(st => st.map(([x, y]) => ({
      x: offsetX + x * scale,
      y: offsetY + y * scale
    })));
  }

  stopAnimation() {
    this.animating = false;
    this.animProgress = null;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  /**
   * Plays an animated pen demonstration of the real human guide strokes.
   */
  playSampleAnimation(onDone, speedMultiplier = 1) {
    const proj = this.getProjectedGuideStrokes();
    if (!proj.length) return;
    this.stopAnimation();
    this.animating = true;

    const totalPoints = proj.reduce((acc, st) => acc + st.length, 0);
    const baseMs = Math.min(5500, Math.max(1100, totalPoints * 16));
    const durationMs = baseMs * speedMultiplier;
    const startTime = performance.now();

    const step = (now) => {
      if (!this.animating) return;
      const t = Math.min(1, (now - startTime) / durationMs);
      const targetIdx = Math.floor(t * totalPoints);

      // Map flat index to (strokeIdx, pointIdx)
      let rem = targetIdx;
      let sIdx = 0;
      let pIdx = 0;
      for (let i = 0; i < proj.length; i++) {
        if (rem <= proj[i].length) {
          sIdx = i;
          pIdx = rem;
          break;
        }
        rem -= proj[i].length;
        sIdx = i;
        pIdx = proj[i].length;
      }

      this.animProgress = { strokes: proj, sIdx, pIdx };
      this.render();

      if (t < 1) {
        this.animFrameId = requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          if (this.animating) {
            this.stopAnimation();
            this.render();
            if (onDone) onDone();
          }
        }, 550);
      }
    };
    this.animFrameId = requestAnimationFrame(step);
  }

  /**
   * Replays the child's own written strokes!
   */
  playUserStrokes() {
    if (!this.strokes.length) return;
    this.stopAnimation();
    this.animating = true;
    const saved = this.strokes;
    const totalPoints = saved.reduce((acc, st) => acc + st.length, 0);
    const durationMs = Math.min(4500, Math.max(900, totalPoints * 14));
    const startTime = performance.now();

    const step = (now) => {
      if (!this.animating) return;
      const t = Math.min(1, (now - startTime) / durationMs);
      const targetIdx = Math.floor(t * totalPoints);
      let rem = targetIdx;
      let sIdx = 0;
      let pIdx = 0;
      for (let i = 0; i < saved.length; i++) {
        if (rem <= saved[i].length) {
          sIdx = i;
          pIdx = rem;
          break;
        }
        rem -= saved[i].length;
        sIdx = i;
        pIdx = saved[i].length;
      }
      this.animProgress = { strokes: saved, sIdx, pIdx, isUserReplay: true };
      this.render();
      if (t < 1) {
        this.animFrameId = requestAnimationFrame(step);
      } else {
        this.stopAnimation();
        this.render();
      }
    };
    this.animFrameId = requestAnimationFrame(step);
  }

  render() {
    const ctx = this.ctx;
    const W = this.cssWidth;
    const H = this.cssHeight;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Warm cream paper background
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, W, H);

    // 2. Dutch 4-line ruling
    const lineCount = this.guideSample?.lineCount || 1;
    this._drawRuling(ctx, W, H, lineCount);

    // 3. Real human ghost guide
    if (this.showGhost && this.guideSample) {
      const proj = this.getProjectedGuideStrokes();
      this._drawGhostStrokes(ctx, proj);
    }

    // 4. User strokes (unless replaying user strokes)
    if (!this.animProgress?.isUserReplay) {
      for (const st of this.strokes) {
        this._drawInkStroke(ctx, st, this.penColor, this.penSize);
      }
    }

    // 5. Active pen animation overlay
    if (this.animProgress) {
      const { strokes, sIdx, pIdx, isUserReplay } = this.animProgress;
      const col = isUserReplay ? this.penColor : '#ea580c';
      for (let i = 0; i <= sIdx && i < strokes.length; i++) {
        const st = i === sIdx ? strokes[i].slice(0, Math.max(1, pIdx)) : strokes[i];
        if (st.length >= 2) {
          this._drawSmoothPath(ctx, st, col, isUserReplay ? this.penSize : 4.5, 0.92);
        }
      }
      // Glowing pen nib cursor
      const curSt = strokes[sIdx];
      if (curSt && curSt.length) {
        const tip = curSt[Math.min(Math.max(0, pIdx - 1), curSt.length - 1)];
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = isUserReplay ? this.penColor : '#f97316';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawRuling(ctx, W, H, lineCount) {
    if (this.rulingMode === 'blank') return;
    const bands = this.getBands(lineCount);
    const padX = 16;

    // Optional slant lines (78 deg / ~12 deg slant for Dutch verbonden schrift)
    if (this.showSlant) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      const dx = Math.tan((12 * Math.PI) / 180) * H;
      for (let x = -40; x < W + 60; x += 38) {
        ctx.beginPath();
        ctx.moveTo(x + dx, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const b of bands) {
      if (this.rulingMode === '4-lines') {
        // Subtle tint inside the x-height zone (rompzone)
        ctx.fillStyle = 'rgba(219, 234, 254, 0.24)';
        ctx.fillRect(padX, b.waistY, W - padX * 2, b.baseY - b.waistY);

        // Top line (bovenlijn)
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        this._hLine(ctx, padX, W - padX, b.topY);

        // Waist line (romplijn)
        ctx.strokeStyle = '#93c5fd';
        ctx.setLineDash([4, 4]);
        this._hLine(ctx, padX, W - padX, b.waistY);

        // Baseline (grondlijn) — solid, reassuring anchor
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([]);
        this._hLine(ctx, padX, W - padX, b.baseY);

        // Bottom line (onderlijn)
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        this._hLine(ctx, padX, W - padX, b.bottomY);
        ctx.setLineDash([]);
      } else if (this.rulingMode === '2-lines') {
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        this._hLine(ctx, padX, W - padX, b.waistY);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([]);
        this._hLine(ctx, padX, W - padX, b.baseY);
      }
    }
  }

  _hLine(ctx, x0, x1, y) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }

  _drawGhostStrokes(ctx, projStrokes) {
    if (!projStrokes.length) return;
    for (const st of projStrokes) {
      this._drawSmoothPath(ctx, st, this.ghostColor, Math.max(2.5, this.penSize + this.ghostWidthExtra), 1);
    }
    // Start dots for single letters or short combinations (<= 8 strokes) so it doesn't clutter long sentences
    if (this.showStartDots && projStrokes.length <= 8) {
      projStrokes.forEach((st, idx) => {
        if (!st.length) return;
        const p0 = st[0];
        ctx.save();
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#16a34a';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), p0.x, p0.y + 0.5);
        ctx.restore();
      });
    }
  }

  _drawSmoothPath(ctx, pts, color, width, alpha = 1) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawInkStroke(ctx, pts, color, baseWidth) {
    if (!pts.length) return;
    if (pts.length === 1) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, baseWidth * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const p2 = pts[i + 2];

      let widthFactor = 1.0;
      if (p1.isPen && p1.p > 0 && p1.p !== 0.5) {
        widthFactor = 0.55 + p1.p * 0.95;
      } else {
        const dt = Math.max(1, (p1.t || 0) - (p0.t || 0));
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const speed = dist / dt; // px/ms
        widthFactor = Math.max(0.76, Math.min(1.16, 1.12 - speed * 0.16));
      }

      ctx.lineWidth = Math.max(1.5, baseWidth * widthFactor);
      ctx.beginPath();
      if (i === 0) {
        ctx.moveTo(p0.x, p0.y);
      } else {
        const prev = pts[i - 1];
        ctx.moveTo((prev.x + p0.x) / 2, (prev.y + p0.y) / 2);
      }
      if (p2) {
        ctx.quadraticCurveTo(p0.x, p0.y, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
      } else {
        ctx.lineTo(p1.x, p1.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Friendly tracing check comparing user strokes against projected real-human strokes.
   * Returns { stars: 1|2|3, coverage: number, accuracy: number, key: 'great'|'good'|'try' }
   */
  evaluateTrace() {
    if (!this.strokes.length) {
      return { stars: 0, key: 'empty' };
    }
    const proj = this.getProjectedGuideStrokes();
    if (!proj.length) {
      return { stars: 3, key: 'free' };
    }

    // Resample helper
    const flatten = (sts) => {
      const out = [];
      for (const st of sts) {
        for (let i = 0; i < st.length; i++) {
          out.push(st[i]);
          if (i < st.length - 1) {
            const d = Math.hypot(st[i + 1].x - st[i].x, st[i + 1].y - st[i].y);
            const steps = Math.min(12, Math.floor(d / 6));
            for (let k = 1; k < steps; k++) {
              const t = k / steps;
              out.push({ x: st[i].x + (st[i + 1].x - st[i].x) * t, y: st[i].y + (st[i + 1].y - st[i].y) * t });
            }
          }
        }
      }
      return out;
    };

    const gPts = flatten(proj);
    const uPts = flatten(this.strokes);
    if (!gPts.length || !uPts.length) return { stars: 1, key: 'try' };

    // Tolerance scales with writing band height
    const band = this.getBands(this.guideSample?.lineCount || 1)[0];
    const tol = Math.max(22, (band.baseY - band.waistY) * 0.42);

    const minDist = (pt, arr) => {
      let best = Infinity;
      for (let i = 0; i < arr.length; i++) {
        const dx = pt.x - arr[i].x;
        const dy = pt.y - arr[i].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < best) best = d2;
      }
      return Math.sqrt(best);
    };

    let covered = 0;
    for (const gp of gPts) {
      if (minDist(gp, uPts) <= tol) covered++;
    }
    const coverage = covered / gPts.length;

    let close = 0;
    for (const up of uPts) {
      if (minDist(up, gPts) <= tol * 1.15) close++;
    }
    const accuracy = close / uPts.length;

    const score = coverage * 0.55 + accuracy * 0.45;
    if (score >= 0.78 && coverage >= 0.72) return { stars: 3, coverage, accuracy, key: 'great' };
    if (score >= 0.52 && coverage >= 0.48) return { stars: 2, coverage, accuracy, key: 'good' };
    return { stars: 1, coverage, accuracy, key: 'try' };
  }

  /**
   * Exports user's recorded strokes mapped onto the shared 4-line Dutch coordinate system
   * so Parent-recorded real handwriting aligns identically with UJIpenchars2 samples!
   */
  exportAsRecordedSample() {
    if (!this.strokes.length) return null;
    const band = this.getBands(1)[0];
    // Map canvas band waistY -> 750, baseY -> 1270 (matching human-strokes.json box!)
    const targetSpanY = 520; // 1270 - 750
    const canvasSpanY = band.baseY - band.waistY || 80;
    const scale = targetSpanY / canvasSpanY;

    const allX = this.strokes.flat().map(p => p.x);
    const minX = Math.min(...allX);
    const maxX = Math.max(...allX);
    const padX = 160;

    const mappedStrokes = this.strokes.map(st =>
      st.map(p => [
        Math.round((p.x - minX) * scale + padX),
        Math.round((p.y - band.waistY) * scale + 750)
      ])
    );

    const width = Math.max(600, Math.round((maxX - minX) * scale + padX * 2));
    return {
      box: { width, height: 2040, waistY: 750, baseY: 1270 },
      strokes: mappedStrokes,
      recordedAt: new Date().toISOString()
    };
  }

  exportPngDataUrl() {
    return this.canvas.toDataURL('image/png');
  }
}
