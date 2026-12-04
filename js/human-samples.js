/**
 * Local Storage Manager for Custom Dutch Words/Sentences & Optional Home Recordings
 */

const PARENT_STORAGE_KEY = 'schrijfmaatje_parent_samples_v1';
const CUSTOM_ITEMS_KEY = 'schrijfmaatje_custom_items_v1';

export class HumanSampleStore {
  constructor() {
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
    return true;
  }

  hasParentSample(text) {
    return Boolean(this.parentSamples[text]);
  }

  getParentSample(text) {
    const p = this.parentSamples[text];
    if (!p) return null;
    return {
      source: 'parent',
      isWholeRecording: true,
      writerLabel: 'Eigen voorbeeld (Thuis)',
      box: p.box,
      strokes: p.strokes
    };
  }

  saveParentSample(text, sampleObj) {
    this.parentSamples[text] = sampleObj;
    this._saveJson(PARENT_STORAGE_KEY, this.parentSamples);
  }

  deleteParentSample(text) {
    delete this.parentSamples[text];
    this._saveJson(PARENT_STORAGE_KEY, this.parentSamples);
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
}
