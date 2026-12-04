import {
  DUTCH_LOWER,
  DUTCH_UPPER,
  DUTCH_ACCENTS,
  STAGE2_ITEMS,
  STAGE3_ITEMS,
  validateDutchText,
  getSchoolschriftCrop,
  getLetterTip
} from './alphabet.js';
import { HumanSampleStore } from './human-samples.js';
import { PenCanvas } from './pen-canvas.js';
import { speakDutch } from './audio.js';

const PROGRESS_KEY = 'schrijfmaatje_progress_v1';

const I18N = {
  nl: {
    brandSub: 'Voorbeelden om met een echte pen op papier te oefenen',
    tabLetters: 'Losse letters',
    tabLettersSub: 'Kleine, hoofdletters & ij',
    tabCombine: 'Combineren',
    tabCombineSub: 'Klanken en woorden',
    tabSentences: 'Zinnen',
    tabSentencesSub: 'Korte en langere zinnen',
    gallery: 'Echte bladen',
    recordParent: 'Eigen voorbeeld',
    realHuman: 'Echte mensen (geen computerlettertype)',
    playExample: 'Speel beweging af',
    connected: 'Verbonden',
    speed: 'Langzaam',
    dots: 'Startpunten',
    slant: 'Schuin',
    paperPrompt: '✍️ Schrijf dit nu met je echte pen op papier.',
    markDone: 'Op papier geoefend',
    markedDone: 'Geoefend op papier!',
    next: 'Volgende',
    legendTitle: '4-lijnen op papier:'
  },
  'nl+ua': {
    brandSub: 'Приклади реального письма для тренування ручкою на папері',
    tabLetters: 'Losse letters',
    tabLettersSub: 'Окремі літери',
    tabCombine: 'Combineren',
    tabCombineSub: 'З’єднання і слова',
    tabSentences: 'Zinnen',
    tabSentencesSub: 'Речення',
    gallery: 'Echte bladen · Зразки',
    recordParent: 'Eigen voorbeeld · Свій зразок',
    realHuman: 'Echte mensen · Живий почерк людей',
    playExample: 'Speel af · Показати рух',
    connected: 'Verbonden · З’єднано',
    speed: 'Langzaam · Повільно',
    dots: 'Startpunten · Старт',
    slant: 'Schuin · Нахил',
    paperPrompt: '✍️ Напиши це справжньою ручкою на папері.',
    markDone: 'Op papier geoefend · Готово',
    markedDone: 'Geoefend! · Написано!',
    next: 'Volgende · Далі',
    legendTitle: '4-лінійка на папері:'
  },
  'nl+en': {
    brandSub: 'Real human handwriting guide for practicing with a real pen on paper',
    tabLetters: 'Losse letters',
    tabLettersSub: 'Separate letters',
    tabCombine: 'Combineren',
    tabCombineSub: 'Combinations & words',
    tabSentences: 'Zinnen',
    tabSentencesSub: 'Sentences',
    gallery: 'Echte bladen · Real samples',
    recordParent: 'Eigen voorbeeld · Record yours',
    realHuman: 'Echte mensen · Real people (not a font)',
    playExample: 'Play stroke order',
    connected: 'Connected',
    speed: 'Slow',
    dots: 'Start dots',
    slant: 'Slant',
    paperPrompt: '✍️ Now write this with your real pen on paper.',
    markDone: 'Practiced on paper',
    markedDone: 'Practiced!',
    next: 'Next',
    legendTitle: '4-line paper guide:'
  }
};

class DutchWritingApp {
  constructor() {
    this.store = new HumanSampleStore();
    this.state = {
      lang: 'nl+ua',
      stage: 'letters', // 'letters' | 'combine' | 'sentences'
      letterFilter: 'lower', // 'lower' | 'upper' | 'accents'
      combineFilter: 'all', // 'all' | 'klank' | 'woord'
      selectedIndex: 0,
      writerId: 'w2',
      connected: true,
      slowSpeed: false,
      showDots: true,
      showSlant: false
    };

    this.practiced = this._loadProgress();

    this.previewCanvas = new PenCanvas(document.getElementById('previewCanvas'), {
      readOnly: true,
      rulingMode: '4-lines',
      showGhost: true,
      showStartDots: true,
      ghostColor: 'rgba(29, 78, 216, 0.92)',
      ghostWidthExtra: 0,
      penSize: 5
    });

    this.parentCanvas = new PenCanvas(document.getElementById('parentCanvas'), {
      penColor: '#1e3a8a',
      penSize: 5.5,
      rulingMode: '4-lines',
      showGhost: false,
      showStartDots: false
    });

    this._bindUI();
    this._init();
  }

  async _init() {
    try {
      await this.store.init();
    } catch (e) {
      console.error(e);
    }
    this._applyLanguage();
    this._renderProgressCount();
    this._renderStage();
    this._registerSW();
  }

  _registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(this.practiced));
    } catch {}
    this._renderProgressCount();
  }

  _itemKey(stage, text) {
    return `${stage}:${text}`;
  }

  _isPracticed(stage, text) {
    return Boolean(this.practiced[this._itemKey(stage, text)]);
  }

  _togglePracticed(stage, text) {
    const k = this._itemKey(stage, text);
    if (this.practiced[k]) {
      delete this.practiced[k];
    } else {
      this.practiced[k] = new Date().toISOString();
    }
    this._saveProgress();
  }

  _renderProgressCount() {
    document.getElementById('progressCount').textContent = String(Object.keys(this.practiced).length);
  }

  _t(key) {
    return (I18N[this.state.lang] || I18N.nl)[key] || I18N.nl[key] || key;
  }

  _applyLanguage() {
    document.getElementById('brandSub').textContent = this._t('brandSub');
    document.getElementById('tabLetters').textContent = this._t('tabLetters');
    document.querySelector('[data-i18n="tabLettersSub"]').textContent = this._t('tabLettersSub');
    document.getElementById('tabCombine').textContent = this._t('tabCombine');
    document.querySelector('[data-i18n="tabCombineSub"]').textContent = this._t('tabCombineSub');
    document.getElementById('tabSentences').textContent = this._t('tabSentences');
    document.querySelector('[data-i18n="tabSentencesSub"]').textContent = this._t('tabSentencesSub');
    document.getElementById('lblGallery').textContent = this._t('gallery');
    document.getElementById('lblRecordParent').textContent = this._t('recordParent');
    document.getElementById('lblRealHuman').textContent = this._t('realHuman');
    document.getElementById('lblPlayExample').textContent = this._t('playExample');
    document.getElementById('lblConnected').textContent = this._t('connected');
    document.getElementById('lblSpeed').textContent = this._t('speed');
    document.getElementById('lblDots').textContent = this._t('dots');
    document.getElementById('lblSlant').textContent = this._t('slant');
    document.getElementById('paperPrompt').textContent = this._t('paperPrompt');
    document.getElementById('lblNext').textContent = this._t('next');
    document.getElementById('lblLegendTitle').textContent = this._t('legendTitle');
    this._updateDoneButton();
  }

  _getCurrentItems() {
    if (this.state.stage === 'letters') {
      if (this.state.letterFilter === 'lower') {
        return DUTCH_LOWER.map(ch => ({ text: ch, kind: 'letter' }));
      }
      if (this.state.letterFilter === 'upper') {
        return DUTCH_UPPER.map(ch => ({ text: ch, kind: 'letter' }));
      }
      return DUTCH_ACCENTS.map(a => ({ text: a.char, kind: 'accent', accentMeta: a }));
    }
    if (this.state.stage === 'combine') {
      const custom = this.store.getCustomItems('stage2').map(x => ({ ...x, isCustom: true }));
      const all = [...custom, ...STAGE2_ITEMS];
      if (this.state.combineFilter === 'all') return all;
      return all.filter(x => x.category === this.state.combineFilter || x.isCustom);
    }
    const custom = this.store.getCustomItems('stage3').map(x => ({ ...x, isCustom: true }));
    return [...custom, ...STAGE3_ITEMS];
  }

  _getCurrentItem() {
    const items = this._getCurrentItems();
    if (!items.length) return { text: 'a' };
    const idx = Math.max(0, Math.min(this.state.selectedIndex, items.length - 1));
    this.state.selectedIndex = idx;
    return items[idx];
  }

  _renderStage() {
    document.querySelectorAll('.stage-tab').forEach(btn => {
      const active = btn.dataset.stage === this.state.stage;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    this._renderFilters();
    this._renderItemsStrip();
    this._renderActiveItem();
    this.previewCanvas.resize();
  }

  _renderFilters() {
    const row = document.getElementById('filterRow');
    row.innerHTML = '';

    if (this.state.stage === 'letters') {
      const defs = [
        { id: 'lower', label: 'Kleine letters (a–z, ij)' },
        { id: 'upper', label: 'Hoofdletters (A–Z, IJ)' },
        { id: 'accents', label: 'Klanktekens (é, ë, ï, ó, ü)' }
      ];
      defs.forEach(d => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'filter-pill' + (this.state.letterFilter === d.id ? ' active' : '');
        b.textContent = d.label;
        b.onclick = () => {
          this.state.letterFilter = d.id;
          this.state.selectedIndex = 0;
          this._renderStage();
        };
        row.appendChild(b);
      });
    } else if (this.state.stage === 'combine') {
      const defs = [
        { id: 'all', label: 'Alles' },
        { id: 'klank', label: 'Klanken (ij, ei, sch...)' },
        { id: 'woord', label: 'Woorden' }
      ];
      defs.forEach(d => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'filter-pill' + (this.state.combineFilter === d.id ? ' active' : '');
        b.textContent = d.label;
        b.onclick = () => {
          this.state.combineFilter = d.id;
          this.state.selectedIndex = 0;
          this._renderStage();
        };
        row.appendChild(b);
      });
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'filter-pill add-pill';
      add.textContent = '+ Eigen woord';
      add.onclick = () => this._openCustomModal('stage2');
      row.appendChild(add);
    } else if (this.state.stage === 'sentences') {
      const info = document.createElement('span');
      info.className = 'filter-pill active';
      info.textContent = 'Nederlandse oefenzinnen';
      row.appendChild(info);

      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'filter-pill add-pill';
      add.textContent = '+ Eigen zin';
      add.onclick = () => this._openCustomModal('stage3');
      row.appendChild(add);
    }
  }

  _renderItemsStrip() {
    const strip = document.getElementById('itemsStrip');
    strip.innerHTML = '';
    const items = this._getCurrentItems();

    items.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const done = this._isPracticed(this.state.stage, item.text);
      btn.className = 'item-chip'
        + (done ? ' practiced' : '')
        + (idx === this.state.selectedIndex ? ' active' : '');
      const hasHome = this.store.hasParentSample(item.text);
      const label = document.createElement('span');
      const prefix = `${done ? '✓ ' : ''}${hasHome ? '🏠 ' : ''}`;
      label.textContent = prefix + item.text;
      btn.appendChild(label);

      if (item.isCustom) {
        const del = document.createElement('span');
        del.className = 'custom-del';
        del.textContent = '✕';
        del.title = 'Verwijder';
        del.onclick = (e) => {
          e.stopPropagation();
          const key = this.state.stage === 'combine' ? 'stage2' : 'stage3';
          this.store.removeCustomItem(key, item.text);
          this.state.selectedIndex = 0;
          this._renderStage();
        };
        btn.appendChild(del);
      }

      btn.onclick = () => {
        this.state.selectedIndex = idx;
        this._renderItemsStrip();
        this._renderActiveItem();
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      };
      strip.appendChild(btn);
    });
  }

  _updateDoneButton() {
    const item = this._getCurrentItem();
    const done = this._isPracticed(this.state.stage, item.text);
    const btn = document.getElementById('btnMarkDone');
    btn.classList.toggle('done', done);
    document.getElementById('lblMarkDone').textContent = done ? this._t('markedDone') : this._t('markDone');
  }

  _renderActiveItem() {
    const item = this._getCurrentItem();
    const text = item.text;

    const stageLabels = {
      letters: 'Losse letter (Nederlands)',
      combine: item.category === 'klank' ? 'Lettercombinatie / Klank' : 'Nederlands woord',
      sentences: 'Nederlandse zin'
    };
    document.getElementById('targetStageLabel').textContent = stageLabels[this.state.stage] || 'Oefening';
    const targetEl = document.getElementById('targetDisplay');
    targetEl.textContent = text;
    targetEl.style.fontSize = text.length > 18 ? '1.15rem' : text.length > 8 ? '1.42rem' : '1.85rem';

    // Tip / Hint
    const tipBox = document.getElementById('tipBox');
    let nlTip = '';
    let subTip = '';
    if (this.state.stage === 'letters') {
      if (item.accentMeta) {
        nlTip = item.accentMeta.note.nl;
        if (this.state.lang === 'nl+ua') subTip = item.accentMeta.note.ua;
        if (this.state.lang === 'nl+en') subTip = item.accentMeta.note.en;
      } else {
        const tip = getLetterTip(text);
        nlTip = tip.nl;
        if (this.state.lang === 'nl+ua') subTip = tip.ua;
        if (this.state.lang === 'nl+en') subTip = tip.en;
      }
    } else if (item.hint) {
      nlTip = item.hint.nl || text;
      if (this.state.lang === 'nl+ua' && item.hint.ua) subTip = item.hint.ua;
      if (this.state.lang === 'nl+en' && item.hint.en) subTip = item.hint.en;
    } else {
      nlTip = 'Schrijf rustig tussen de lijntjes op je papier.';
    }
    tipBox.innerHTML = '';
    tipBox.appendChild(document.createTextNode(nlTip));
    if (subTip) {
      const sm = document.createElement('span');
      sm.className = 'sub-hint';
      sm.textContent = subTip;
      tipBox.appendChild(sm);
    }

    const hasParent = this.store.hasParentSample(text);
    if (this.state.writerId === 'parent' && !hasParent) {
      this.state.writerId = 'w2';
    }

    this._renderWriterPills(text);

    const sample = this.store.getSampleForText(text, this.state.writerId, {
      connected: this.state.connected
    });
    document.getElementById('activeWriterLabel').textContent = sample ? sample.writerLabel : '';

    this.previewCanvas.setGuideSample(sample);
    this._renderPaperPhoto(item);
    this._updateDoneButton();
  }

  _renderWriterPills(text) {
    const wrap = document.getElementById('writerPills');
    wrap.innerHTML = '';

    if (this.store.hasParentSample(text)) {
      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = 'writer-pill parent-pill' + (this.state.writerId === 'parent' ? ' active' : '');
      pBtn.textContent = '🏠 Thuis';
      pBtn.onclick = () => {
        this.state.writerId = 'parent';
        this._renderActiveItem();
      };
      wrap.appendChild(pBtn);
    }

    const writers = this.store.getWriters();
    writers.forEach((w, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'writer-pill' + (this.state.writerId === w.id ? ' active' : '');
      btn.textContent = `Mens ${idx + 1}`;
      btn.title = `${w.label} (${w.style})`;
      btn.onclick = () => {
        this.state.writerId = w.id;
        this._renderActiveItem();
      };
      wrap.appendChild(btn);
    });
  }

  _renderPaperPhoto(item) {
    const title = document.getElementById('paperPhotoTitle');
    const img = document.getElementById('paperPhotoImg');
    const cap = document.getElementById('paperPhotoCaption');

    if (this.state.stage === 'letters') {
      const crop = getSchoolschriftCrop(item.text);
      if (crop) {
        title.textContent = 'Echt Nederlands schoolschrift (pen op papier)';
        img.src = crop;
        cap.textContent = 'Geschreven met echte pen op Nederlands 4-lijnenpapier (WikiKids, CC BY 3.0).';
        return;
      }
    }

    if ((this.state.stage === 'combine' || this.state.stage === 'sentences') && item.realPhoto) {
      title.textContent = 'Echt handgeschreven Nederlands voorbeeld';
      img.src = item.realPhoto.src;
      cap.textContent = item.realPhoto.caption;
      return;
    }

    title.textContent = 'Echt verbonden schrift (voorbeeld met blauwe pen)';
    img.src = 'assets/real-samples/sentence_wikikids.png';
    cap.textContent = 'Kijk hoe echte mensen letters aan elkaar schrijven op 4-lijnenpapier.';
  }

  _goNextItem() {
    const items = this._getCurrentItems();
    if (!items.length) return;
    this.state.selectedIndex = (this.state.selectedIndex + 1) % items.length;
    this._renderItemsStrip();
    this._renderActiveItem();
  }

  _openCustomModal(stageKey) {
    this._pendingCustomStage = stageKey;
    const dlg = document.getElementById('customDialog');
    const inp = document.getElementById('customInput');
    const err = document.getElementById('customError');
    document.getElementById('customModalTitle').textContent =
      stageKey === 'stage2' ? 'Eigen Nederlands woord toevoegen' : 'Eigen Nederlandse zin toevoegen';
    inp.placeholder = stageKey === 'stage2' ? 'Bijv. appel of schrijven' : 'Bijv. Ik fiets naar het park.';
    inp.value = '';
    err.hidden = true;
    dlg.showModal();
    setTimeout(() => inp.focus(), 50);
  }

  _openParentModal() {
    const item = this._getCurrentItem();
    this._parentTarget = item.text;
    document.getElementById('parentTargetWord').textContent = item.text;
    document.getElementById('btnParentDelete').hidden = !this.store.hasParentSample(item.text);

    const dlg = document.getElementById('parentDialog');
    dlg.showModal();
    setTimeout(() => {
      this.parentCanvas.clear();
      this.parentCanvas.resize();
    }, 40);
  }

  _bindUI() {
    // Language switcher
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.lang = btn.dataset.lang;
        this._applyLanguage();
        this._renderActiveItem();
      };
    });

    // Stage tabs
    document.querySelectorAll('.stage-tab').forEach(btn => {
      btn.onclick = () => {
        this.state.stage = btn.dataset.stage;
        this.state.selectedIndex = 0;
        this._renderStage();
      };
    });

    // Prev / Next item
    document.getElementById('btnPrevItem').onclick = () => {
      const items = this._getCurrentItems();
      if (!items.length) return;
      this.state.selectedIndex = (this.state.selectedIndex - 1 + items.length) % items.length;
      this._renderItemsStrip();
      this._renderActiveItem();
    };
    document.getElementById('btnNextItem').onclick = () => this._goNextItem();
    document.getElementById('btnGoNext').onclick = () => this._goNextItem();

    // Mark practiced on paper
    document.getElementById('btnMarkDone').onclick = () => {
      const item = this._getCurrentItem();
      this._togglePracticed(this.state.stage, item.text);
      this._renderItemsStrip();
      this._updateDoneButton();
    };

    // Speak Dutch
    document.getElementById('btnSpeak').onclick = () => {
      const item = this._getCurrentItem();
      speakDutch(item.text, this.state.stage === 'letters');
    };

    // Play real human pen animation
    document.getElementById('btnPlayPreview').onclick = () => {
      this.previewCanvas.playSampleAnimation(null, this.state.slowSpeed ? 2.1 : 1);
    };

    // Connected vs separated toggle
    const btnConn = document.getElementById('btnToggleConnected');
    btnConn.onclick = () => {
      this.state.connected = !this.state.connected;
      btnConn.classList.toggle('active', this.state.connected);
      this._renderActiveItem();
    };

    // Speed toggle
    const btnSpeed = document.getElementById('btnToggleSpeed');
    btnSpeed.onclick = () => {
      this.state.slowSpeed = !this.state.slowSpeed;
      btnSpeed.classList.toggle('active', this.state.slowSpeed);
    };

    // Start dots toggle
    const btnDots = document.getElementById('btnToggleDots');
    btnDots.onclick = () => {
      this.state.showDots = !this.state.showDots;
      this.previewCanvas.showStartDots = this.state.showDots;
      this.previewCanvas.render();
      btnDots.classList.toggle('active', this.state.showDots);
    };

    // Slant lines toggle
    const btnSlant = document.getElementById('btnToggleSlant');
    btnSlant.onclick = () => {
      this.state.showSlant = !this.state.showSlant;
      this.previewCanvas.setShowSlant(this.state.showSlant);
      btnSlant.classList.toggle('active', this.state.showSlant);
    };

    // Modals close buttons
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.onclick = () => document.getElementById(btn.dataset.close).close();
    });

    // Gallery modal
    document.getElementById('btnGallery').onclick = () => {
      document.getElementById('galleryDialog').showModal();
    };

    // Custom Dutch word/sentence submit
    document.getElementById('customForm').onsubmit = (e) => {
      e.preventDefault();
      const inp = document.getElementById('customInput');
      const err = document.getElementById('customError');
      const check = validateDutchText(inp.value);
      if (!check.valid) {
        err.textContent = this.state.lang === 'nl+ua'
          ? `${check.reason.nl} (${check.reason.ua})`
          : this.state.lang === 'nl+en'
            ? `${check.reason.nl} (${check.reason.en})`
            : check.reason.nl;
        err.hidden = false;
        return;
      }
      const stageKey = this._pendingCustomStage || 'stage2';
      this.store.addCustomItem(stageKey, {
        text: check.cleaned,
        category: 'woord',
        hint: { nl: 'Eigen toegevoegd Nederlands voorbeeld', ua: 'Власний приклад (нідерландська)', en: 'Custom Dutch item' }
      });
      this.state.selectedIndex = 0;
      if (stageKey === 'stage2') this.state.combineFilter = 'all';
      document.getElementById('customDialog').close();
      this._renderStage();
    };

    // Parent recorder modal
    document.getElementById('btnRecordParent').onclick = () => this._openParentModal();
    document.getElementById('btnParentUndo').onclick = () => this.parentCanvas.undo();
    document.getElementById('btnParentClear').onclick = () => this.parentCanvas.clear();

    document.getElementById('btnParentSave').onclick = () => {
      const rec = this.parentCanvas.exportAsRecordedSample();
      if (!rec) {
        alert('Schrijf eerst een voorbeeld op het vak.');
        return;
      }
      this.store.saveParentSample(this._parentTarget, rec);
      this.state.writerId = 'parent';
      document.getElementById('parentDialog').close();
      this._renderItemsStrip();
      this._renderActiveItem();
    };

    document.getElementById('btnParentDelete').onclick = () => {
      this.store.deleteParentSample(this._parentTarget);
      this.state.writerId = 'w1';
      document.getElementById('parentDialog').close();
      this._renderItemsStrip();
      this._renderActiveItem();
    };

    document.getElementById('btnExportBundle').onclick = () => {
      const json = this.store.exportParentBundle();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'schrijfmaatje-voorbeelden.json';
      a.click();
      URL.revokeObjectURL(url);
    };

    document.getElementById('importBundleInput').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const count = this.store.importParentBundle(text);
        this._renderItemsStrip();
        this._renderActiveItem();
        alert(`Gelukt! ${count} eigen voorbeeld(en) geladen.`);
      } catch {
        alert('Kon dit bestand niet laden. Controleer of het een geldig SchrijfMaatje JSON-bestand is.');
      } finally {
        e.target.value = '';
      }
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new DutchWritingApp();
});
