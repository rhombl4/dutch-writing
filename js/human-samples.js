/**
 * Real Human Handwriting Samples Loader & Manager
 * - Loads real human stylus trajectories from data/human-strokes.json (UJIpenchars2, 6 verified writers)
 * - Supports connected Dutch handwriting composition (verbonden schrift) as well as separated letters
 * - Manages Parent/Teacher real pen recordings in localStorage (with JSON export/import)
 */

const PARENT_STORAGE_KEY = 'schrijfmaatje_parent_samples_v1';
const CUSTOM_ITEMS_KEY = 'schrijfmaatje_custom_items_v1';

// Letters whose stroke[0] is the main body and stroke[1+] are dots/crossbars/accents drawn after connecting the word
const DEFERRED_EXTRAS = new Set(['f', 'i', 'j', 'q', 't', 'é', 'ü', 'ó', 'á', 'í', 'ú', 'ë', 'ï']);
const HIGH_EXIT_LETTERS = new Set(['b', 'o', 'v', 'w']);

function isLowerLetter(ch) {
  return Boolean(ch) && ch.toLowerCase() === ch && ch.toUpperCase() !== ch;
}

export class HumanSampleStore {
  constructor() {
    this.data = null;
    this.parentSamples = this._loadJson(PARENT_STORAGE_KEY, {});
    this.customItems = this._loadJson(CUSTOM_ITEMS_KEY, { stage2: [], stage3: [] });
  }

  _loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  _saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('localStorage save failed', e);
    }
  }

  async init() {
    if (this.data) return this.data;
    const res = await fetch('data/human-strokes.json');
    if (!res.ok) throw new Error('Kan human-strokes.json niet laden');
    this.data = await res.json();
    return this.data;
  }

  getWriters() {
    return this.data ? this.data.writers : [];
  }

  hasParentSample(text) {
    return Boolean(this.parentSamples[text]);
  }

  saveParentSample(text, sampleObj) {
    this.parentSamples[text] = sampleObj;
    this._saveJson(PARENT_STORAGE_KEY, this.parentSamples);
  }

  deleteParentSample(text) {
    delete this.parentSamples[text];
    this._saveJson(PARENT_STORAGE_KEY, this.parentSamples);
  }

  listParentSampleKeys() {
    return Object.keys(this.parentSamples);
  }

  exportParentBundle() {
    return JSON.stringify({
      app: 'SchrijfMaatje NL',
      version: 1,
      exportedAt: new Date().toISOString(),
      parentSamples: this.parentSamples,
      customItems: this.customItems
    }, null, 2);
  }

  importParentBundle(jsonString) {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') throw new Error('Ongeldig bestand');
    if (parsed.parentSamples && typeof parsed.parentSamples === 'object') {
      Object.assign(this.parentSamples, parsed.parentSamples);
      this._saveJson(PARENT_STORAGE_KEY, this.parentSamples);
    }
    if (parsed.customItems && typeof parsed.customItems === 'object') {
      if (Array.isArray(parsed.customItems.stage2)) {
        for (const item of parsed.customItems.stage2) {
          if (!this.customItems.stage2.some(x => x.text === item.text)) {
            this.customItems.stage2.push(item);
          }
        }
      }
      if (Array.isArray(parsed.customItems.stage3)) {
        for (const item of parsed.customItems.stage3) {
          if (!this.customItems.stage3.some(x => x.text === item.text)) {
            this.customItems.stage3.push(item);
          }
        }
      }
      this._saveJson(CUSTOM_ITEMS_KEY, this.customItems);
    }
    return Object.keys(this.parentSamples).length;
  }

  getCustomItems(stageKey) {
    return this.customItems[stageKey] || [];
  }

  addCustomItem(stageKey, item) {
    if (!this.customItems[stageKey]) this.customItems[stageKey] = [];
    if (!this.customItems[stageKey].some(x => x.text === item.text)) {
      this.customItems[stageKey].unshift(item);
      this._saveJson(CUSTOM_ITEMS_KEY, this.customItems);
    }
  }

  removeCustomItem(stageKey, text) {
    if (!this.customItems[stageKey]) return;
    this.customItems[stageKey] = this.customItems[stageKey].filter(x => x.text !== text);
    this._saveJson(CUSTOM_ITEMS_KEY, this.customItems);
  }

  /**
   * Returns a single character's real human glyph data from human-strokes.json.
   */
  _getHumanChar(ch, writerId) {
    if (!this.data) return null;
    const chars = this.data.chars;
    if (chars[ch] && chars[ch][writerId]) {
      return chars[ch][writerId];
    }
    // Handle ë and ï by pairing that same writer's base letter ('e'/'i') with their real trema dots from 'ü'
    if (ch === 'ë' || ch === 'ï') {
      const baseCh = ch === 'ë' ? 'e' : 'i';
      const baseGlyph = chars[baseCh]?.[writerId];
      const uGlyph = chars['ü']?.[writerId];
      if (baseGlyph && uGlyph && uGlyph.strokes.length >= 3) {
        const baseStrokes = ch === 'ï' ? [baseGlyph.strokes[0]] : baseGlyph.strokes;
        const tremaStrokes = uGlyph.strokes.slice(-2);
        const baseCx = (baseGlyph.minX + baseGlyph.maxX) / 2;
        const uPts = tremaStrokes.flat();
        const uCx = (Math.min(...uPts.map(p => p[0])) + Math.max(...uPts.map(p => p[0]))) / 2;
        const dx = baseCx - uCx;
        const shiftedTrema = tremaStrokes.map(st => st.map(([x, y]) => [Math.round(x + dx), y]));
        const combined = [...baseStrokes, ...shiftedTrema];
        const allX = combined.flat().map(p => p[0]);
        return { minX: Math.min(...allX), maxX: Math.max(...allX), strokes: combined };
      }
    }
    const stripped = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (chars[stripped] && chars[stripped][writerId]) {
      return chars[stripped][writerId];
    }
    return null;
  }

  /**
   * Builds a drawable sample object for any letter, combination, word, or sentence.
   * options.connected (default true): connects lowercase letters smoothly within words.
   */
  getSampleForText(text, writerId = 'w2', options = {}) {
    const connected = options.connected !== false;

    // 1. Prefer parent's real recording if selected
    if (writerId === 'parent' && this.parentSamples[text]) {
      const p = this.parentSamples[text];
      return {
        source: 'parent',
        isWholeRecording: true,
        writerLabel: 'Eigen voorbeeld (Thuis)',
        box: p.box,
        strokes: p.strokes
      };
    }

    if (!this.data) return null;
    const baseBox = this.data.box; // { width: 1360, height: 2040, waistY: 750, baseY: 1270 }
    const activeWriterId = writerId === 'parent' ? 'w2' : writerId;
    const writerMeta = this.data.writers.find(w => w.id === activeWriterId) || this.data.writers[0];

    // 2. Single character
    if (text.length === 1 && this._getHumanChar(text, activeWriterId)) {
      const g = this._getHumanChar(text, activeWriterId);
      const glyphW = Math.max(220, g.maxX - g.minX);
      const pad = 180;
      const shiftX = pad - g.minX;
      return {
        source: 'human',
        isWholeRecording: true,
        writerId: activeWriterId,
        writerLabel: writerMeta.label,
        box: {
          width: glyphW + pad * 2,
          height: baseBox.height,
          waistY: baseBox.waistY,
          baseY: baseBox.baseY
        },
        strokes: g.strokes.map(st => st.map(([x, y]) => [x + shiftX, y]))
      };
    }

    // 3. Multi-character Dutch text (combination, word, or sentence)
    const spaceWidth = 420;
    const marginX = 140;
    const maxLineWidth = 7600;
    const looseGap = 115;

    const tokens = text.split(/(\s+)/);
    const lines = [[]];
    let curLineW = 0;

    const estimateCharAdvance = (ch) => {
      if (ch === ' ') return spaceWidth;
      if (['.', ',', '!', '?', "'", '-'].includes(ch)) return 260;
      const g = this._getHumanChar(ch, activeWriterId);
      if (!g) return 420;
      const gap = connected ? (HIGH_EXIT_LETTERS.has(ch) ? 65 : 30) : looseGap;
      return Math.max(180, g.maxX - g.minX) + gap;
    };

    for (const tok of tokens) {
      const tokW = Array.from(tok).reduce((acc, c) => acc + estimateCharAdvance(c), 0);
      if (curLineW > 0 && tok.trim() !== '' && curLineW + tokW > maxLineWidth) {
        lines.push([]);
        curLineW = 0;
      }
      if (lines[lines.length - 1].length === 0 && tok.trim() === '') continue;
      lines[lines.length - 1].push(tok);
      curLineW += tokW;
    }

    const lineHeight = 1650;
    const allStrokes = [];
    let maxUsedW = 1200;

    lines.forEach((lineTokens, lineIdx) => {
      let cursorX = marginX;
      const offsetY = lineIdx * lineHeight;
      const lineStr = lineTokens.join('').trimEnd();
      const lineChars = Array.from(lineStr);

      let wordStrokes = [];
      let wordDeferred = [];
      let prevEnd = null;
      let prevLower = false;

      const flushWord = () => {
        if (wordStrokes.length) {
          allStrokes.push(...wordStrokes);
          wordStrokes = [];
        }
        if (wordDeferred.length) {
          allStrokes.push(...wordDeferred);
          wordDeferred = [];
        }
        prevEnd = null;
        prevLower = false;
      };

      for (let ci = 0; ci < lineChars.length; ci++) {
        const ch = lineChars[ci];
        if (ch === ' ') {
          flushWord();
          cursorX += spaceWidth;
          continue;
        }
        if (['.', ',', '!', '?', "'", '-'].includes(ch)) {
          flushWord();
          const px = cursorX + 80;
          if (ch === '.') {
            allStrokes.push([[px, baseBox.baseY - 40 + offsetY], [px + 18, baseBox.baseY - 12 + offsetY]]);
          } else if (ch === ',') {
            allStrokes.push([[px + 10, baseBox.baseY - 30 + offsetY], [px - 10, baseBox.baseY + 90 + offsetY]]);
          } else if (ch === '!') {
            allStrokes.push([[px, baseBox.waistY - 360 + offsetY], [px, baseBox.baseY - 140 + offsetY]]);
            allStrokes.push([[px, baseBox.baseY - 40 + offsetY], [px + 15, baseBox.baseY - 12 + offsetY]]);
          } else if (ch === '?') {
            allStrokes.push([
              [px - 70, baseBox.waistY - 260 + offsetY],
              [px, baseBox.waistY - 360 + offsetY],
              [px + 80, baseBox.waistY - 260 + offsetY],
              [px + 10, baseBox.baseY - 240 + offsetY],
              [px, baseBox.baseY - 140 + offsetY]
            ]);
            allStrokes.push([[px, baseBox.baseY - 40 + offsetY], [px + 15, baseBox.baseY - 12 + offsetY]]);
          } else if (ch === "'") {
            allStrokes.push([[px, baseBox.waistY - 320 + offsetY], [px - 15, baseBox.waistY - 180 + offsetY]]);
          } else if (ch === '-') {
            allStrokes.push([[px - 50, baseBox.waistY + 250 + offsetY], [px + 90, baseBox.waistY + 250 + offsetY]]);
          }
          cursorX += 260;
          continue;
        }

        const g = this._getHumanChar(ch, activeWriterId);
        if (!g) {
          flushWord();
          cursorX += 400;
          continue;
        }

        const sts = g.strokes;
        const hasDeferred = connected && DEFERRED_EXTRAS.has(ch) && sts.length > 1;
        const bodySts = hasDeferred ? [sts[0]] : sts;
        const extraSts = hasDeferred ? sts.slice(1) : [];

        const bodyXs = bodySts.flat().map(p => p[0]);
        const bmin = Math.min(...bodyXs);
        const bmax = Math.max(...bodyXs);
        const shiftX = cursorX - bmin;

        const shiftedBody = bodySts.map(st => st.map(([x, y]) => [x + shiftX, y + offsetY]));
        const shiftedExtra = extraSts.map(st => st.map(([x, y]) => [x + shiftX, y + offsetY]));
        const curLower = isLowerLetter(ch);

        if (connected && prevEnd !== null && prevLower && curLower) {
          const p0 = prevEnd;
          const p1 = shiftedBody[0][0];
          const mx = (p0[0] + p1[0]) / 2;
          const waistRelY = baseBox.waistY + offsetY;
          let my;
          if (p0[1] < waistRelY + 170 && p1[1] > waistRelY + 300) {
            // High exit (b, o, v, w) joining to low-start letter
            my = p0[1] + 55;
          } else if (p1[1] < waistRelY + 170 && p0[1] > waistRelY + 300) {
            my = p0[1] - 30;
          } else {
            my = Math.max(p0[1], p1[1]) + 28;
          }

          const bridge = [];
          for (let k = 1; k <= 6; k++) {
            const t = k / 7;
            const bx = (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * mx + t * t * p1[0];
            const by = (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * my + t * t * p1[1];
            bridge.push([Math.round(bx), Math.round(by)]);
          }
          wordStrokes[wordStrokes.length - 1].push(...bridge, ...shiftedBody[0]);
          for (let s = 1; s < shiftedBody.length; s++) {
            wordStrokes.push(shiftedBody[s]);
          }
        } else {
          wordStrokes.push(...shiftedBody);
        }

        wordDeferred.push(...shiftedExtra);
        prevEnd = wordStrokes[wordStrokes.length - 1][wordStrokes[wordStrokes.length - 1].length - 1];
        prevLower = curLower;

        if (connected) {
          const gap = HIGH_EXIT_LETTERS.has(ch) ? 65 : (curLower ? 30 : 75);
          cursorX = bmax + shiftX + gap;
          if (ch !== 'o' && ch !== 'r') {
            cursorX = Math.max(cursorX, prevEnd[0] + (HIGH_EXIT_LETTERS.has(ch) ? 55 : 20));
          }
        } else {
          const nextCh = lineChars[ci + 1];
          const isDutchIJ = (ch === 'i' && nextCh === 'j') || (ch === 'I' && nextCh === 'J');
          cursorX = bmax + shiftX + (isDutchIJ ? 45 : looseGap);
        }
      }

      flushWord();
      maxUsedW = Math.max(maxUsedW, cursorX + marginX);
    });

    const totalH = (lines.length - 1) * lineHeight + baseBox.height;
    return {
      source: 'human',
      isWholeRecording: false,
      isConnected: connected,
      isMultiLine: lines.length > 1,
      lineCount: lines.length,
      lineHeight,
      writerId: activeWriterId,
      writerLabel: writerMeta.label,
      box: {
        width: maxUsedW,
        height: totalH,
        waistY: baseBox.waistY,
        baseY: baseBox.baseY
      },
      strokes: allStrokes
    };
  }
}
