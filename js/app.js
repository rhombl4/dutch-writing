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

const NOTEBOOK_KEY = 'schrijfmaatje_notebook_v1';

const I18N = {
  nl: {
    brandSub: 'Oefen echt Nederlands schrijven',
    tabLetters: 'Losse letters',
    tabLettersSub: 'Kleine, hoofdletters & ij',
    tabCombine: 'Combineren',
    tabCombineSub: 'Klanken en woorden',
    tabSentences: 'Zinnen',
    tabSentencesSub: 'Korte en langere zinnen',
    tabNotebook: 'Schrijfboek',
    gallery: 'Echte bladen',
    recordParent: 'Eigen voorbeeld',
    realHuman: 'Echte mensen (geen computerlettertype)',
    playExample: 'Speel af',
    ghost: 'Overtekenen',
    dots: 'Startpunten',
    stylus: 'Alleen stylus',
    playSheet: 'Toon beweging',
    undo: 'Stap terug',
    clear: 'Wissen',
    replayOwn: 'Mijn schrift',
    check: 'Check',
    save: 'Bewaar',
    emptyWarn: 'Schrijf eerst iets op het papier!',
    great: '⭐⭐⭐ Prachtig geschreven!',
    good: '⭐⭐ Heel goed! Probeer de lijntjes nog iets rustiger te volgen.',
    try: '⭐ Goed geprobeerd! Speel het voorbeeld eens af en probeer nog eens.',
    free: '⭐ Mooi geschreven!',
    savedToast: '⭐ Opgeslagen in Mijn Schrijfboek!'
  },
  'nl+ua': {
    brandSub: 'Практикуємо справжнє нідерландське письмо · Тренажер письма',
    tabLetters: 'Losse letters',
    tabLettersSub: 'Окремі літери',
    tabCombine: 'Combineren',
    tabCombineSub: 'З’єднання і слова',
    tabSentences: 'Zinnen',
    tabSentencesSub: 'Речення',
    tabNotebook: 'Schrijfboek',
    gallery: 'Echte bladen · Зразки',
    recordParent: 'Eigen voorbeeld · Свій зразок',
    realHuman: 'Echte mensen · Живий почерк людей',
    playExample: 'Speel af',
    ghost: 'Overtekenen · Обведення',
    dots: 'Startpunten · Старт',
    stylus: 'Alleen stylus · Лише стилус',
    playSheet: 'Toon beweging · Показати рух',
    undo: 'Stap terug',
    clear: 'Wissen',
    replayOwn: 'Mijn schrift',
    check: 'Check',
    save: 'Bewaar · Зберегти',
    emptyWarn: 'Спочатку напишіть щось на аркуші!',
    great: '⭐⭐⭐ Чудово написано! Prachtig!',
    good: '⭐⭐ Дуже добре! Спробуй ще трохи точніше по лініях.',
    try: '⭐ Гарна спроба! Натисни «Speel af» і спробуй ще раз.',
    free: '⭐ Гарно написано!',
    savedToast: '⭐ Збережено у Schrijfboek!'
  },
  'nl+en': {
    brandSub: 'Real Dutch handwriting practice',
    tabLetters: 'Losse letters',
    tabLettersSub: 'Separate letters',
    tabCombine: 'Combineren',
    tabCombineSub: 'Combinations & words',
    tabSentences: 'Zinnen',
    tabSentencesSub: 'Sentences',
    tabNotebook: 'Schrijfboek',
    gallery: 'Echte bladen · Real samples',
    recordParent: 'Eigen voorbeeld · Record yours',
    realHuman: 'Echte mensen · Real people (not a font)',
    playExample: 'Play',
    ghost: 'Trace',
    dots: 'Start dots',
    stylus: 'Stylus only',
    playSheet: 'Animate guide',
    undo: 'Undo',
    clear: 'Clear',
    replayOwn: 'My strokes',
    check: 'Check',
    save: 'Save',
    emptyWarn: 'Write something on the sheet first!',
    great: '⭐⭐⭐ Beautifully written!',
    good: '⭐⭐ Very good! Try following the lines once more.',
    try: '⭐ Nice try! Replay the human guide and try again.',
    free: '⭐ Nicely written!',
    savedToast: '⭐ Saved to My Notebook!'
  }
};

class DutchWritingApp {
  constructor() {
    this.store = new HumanSampleStore();
    this.state = {
      lang: 'nl+ua',
      stage: 'letters', // 'letters' | 'combine' | 'sentences' | 'notebook'
      letterFilter: 'lower', // 'lower' | 'upper' | 'accents'
      combineFilter: 'all', // 'all' | 'klank' | 'woord'
      selectedIndex: 0,
      writerId: 'w1',
      showDots: false
    };

    this.notebook = this._loadNotebook();
    this._toastTimer = null;

    this.writeCanvas = new PenCanvas(document.getElementById('writeCanvas'), {
      penColor: '#1e3a8a',
      penSize: 5.5,
      rulingMode: '4-lines',
      showGhost: true,
      showStartDots: false
    });

    this.previewCanvas = new PenCanvas(document.getElementById('previewCanvas'), {
      readOnly: true,
      rulingMode: '4-lines',
      showGhost: true,
      showStartDots: true,
      ghostColor: 'rgba(29, 78, 216, 0.92)',
      ghostWidthExtra: -1.5,
      penSize: 4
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
    this._renderNotebookCount();
    this._renderStage();
    this._registerSW();
  }

  _registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  _loadNotebook() {
    try {
      const raw = localStorage.getItem(NOTEBOOK_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  _saveNotebook() {
    try {
      localStorage.setItem(NOTEBOOK_KEY, JSON.stringify(this.notebook));
    } catch {
      // Trim oldest if storage full
      if (this.notebook.length > 1) {
        this.notebook.pop();
        try { localStorage.setItem(NOTEBOOK_KEY, JSON.stringify(this.notebook)); } catch {}
      }
    }
    this._renderNotebookCount();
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
    document.getElementById('tabNotebook').textContent = this._t('tabNotebook');
    document.getElementById('lblGallery').textContent = this._t('gallery');
    document.getElementById('lblRecordParent').textContent = this._t('recordParent');
    document.getElementById('lblRealHuman').textContent = this._t('realHuman');
    document.getElementById('lblPlayExample').textContent = this._t('playExample');
    document.getElementById('lblGhost').textContent = this._t('ghost');
    document.getElementById('lblDots').textContent = this._t('dots');
    document.getElementById('lblStylus').textContent = this._t('stylus');
    document.getElementById('lblPlaySheet').textContent = this._t('playSheet');
    document.getElementById('lblUndo').textContent = this._t('undo');
    document.getElementById('lblClear').textContent = this._t('clear');
    document.getElementById('lblReplayOwn').textContent = this._t('replayOwn');
    document.getElementById('lblCheck').textContent = this._t('check');
    document.getElementById('lblSave').textContent = this._t('save');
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
    if (this.state.stage === 'sentences') {
      const custom = this.store.getCustomItems('stage3').map(x => ({ ...x, isCustom: true }));
      return [...custom, ...STAGE3_ITEMS];
    }
    return [];
  }

  _getCurrentItem() {
    const items = this._getCurrentItems();
    if (!items.length) return { text: 'a' };
    const idx = Math.max(0, Math.min(this.state.selectedIndex, items.length - 1));
    this.state.selectedIndex = idx;
    return items[idx];
  }

  _renderStage() {
    const isNotebook = this.state.stage === 'notebook';
    document.getElementById('practiceView').hidden = isNotebook;
    document.getElementById('notebookView').hidden = !isNotebook;

    document.querySelectorAll('.stage-tab').forEach(btn => {
      const active = btn.dataset.stage === this.state.stage;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (isNotebook) {
      this._renderNotebookGrid();
      return;
    }

    this._renderFilters();
    this._renderItemsStrip();
    this._renderActiveItem();
    this.writeCanvas.resize();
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
          this.writeCanvas.clear();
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
          this.writeCanvas.clear();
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
      btn.className = 'item-chip' + (idx === this.state.selectedIndex ? ' active' : '');
      const hasHome = this.store.hasParentSample(item.text);
      const label = document.createElement('span');
      label.textContent = (hasHome ? '🏠 ' : '') + item.text;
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
        this.writeCanvas.clear();
        this._renderItemsStrip();
        this._renderActiveItem();
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      };
      strip.appendChild(btn);
    });
  }

  _renderActiveItem() {
    const item = this._getCurrentItem();
    const text = item.text;

    // Stage label & big target text
    const stageLabels = {
      letters: 'Losse letter (Nederlands)',
      combine: item.category === 'klank' ? 'Lettercombinatie / Klank' : 'Nederlands woord',
      sentences: 'Nederlandse zin'
    };
    document.getElementById('targetStageLabel').textContent = stageLabels[this.state.stage] || 'Oefening';
    const targetEl = document.getElementById('targetDisplay');
    targetEl.textContent = text;
    targetEl.style.fontSize = text.length > 18 ? '1.08rem' : text.length > 8 ? '1.28rem' : '1.65rem';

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
      nlTip = 'Schrijf rustig tussen de lijntjes.';
    }
    tipBox.innerHTML = '';
    tipBox.appendChild(document.createTextNode(nlTip));
    if (subTip) {
      const sm = document.createElement('span');
      sm.className = 'sub-hint';
      sm.textContent = subTip;
      tipBox.appendChild(sm);
    }

    // Writer Pills (6 real human writers + Parent sample if available)
    this._renderWriterPills(text);

    // If parent recording exists for this exact item, prefer showing it automatically if writerId==='parent', else keep selected writer
    const hasParent = this.store.hasParentSample(text);
    if (this.state.writerId === 'parent' && !hasParent) {
      this.state.writerId = 'w1';
    }

    const sample = this.store.getSampleForText(text, this.state.writerId);
    document.getElementById('activeWriterLabel').textContent = sample ? sample.writerLabel : '';

    // Update both Preview Canvas & Main Writing Sheet Guide
    this.previewCanvas.setGuideSample(sample);
    this.writeCanvas.setGuideSample(sample);

    // Real pen-on-paper photo card
    this._renderPaperPhoto(item);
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
    const box = document.getElementById('paperPhotoBox');
    const title = document.getElementById('paperPhotoTitle');
    const img = document.getElementById('paperPhotoImg');
    const cap = document.getElementById('paperPhotoCaption');

    if (this.state.stage === 'letters') {
      const crop = getSchoolschriftCrop(item.text);
      if (crop) {
        box.hidden = false;
        title.textContent = 'Echt Nederlands schoolschrift (pen op papier)';
        img.src = crop;
        cap.textContent = 'Geschreven met echte pen op Nederlands 4-lijnenpapier (WikiKids, CC BY 3.0).';
        return;
      }
    }

    if (this.state.stage === 'sentences' && item.realPhoto) {
      box.hidden = false;
      title.textContent = 'Echt handgeschreven Nederlands voorbeeld';
      img.src = item.realPhoto.src;
      cap.textContent = item.realPhoto.caption;
      return;
    }

    // For Stage 2 / other Stage 3 items, show the real WikiKids handwritten sentence strip as authentic connected cursive reference
    box.hidden = false;
    title.textContent = 'Echt verbonden schrift (voorbeeld met blauwe pen)';
    img.src = 'assets/real-samples/sentence_wikikids.png';
    cap.textContent = 'Kijk hoe echte mensen letters aan elkaar schrijven op 4-lijnenpapier.';
  }

  _showToast(msg) {
    const toast = document.getElementById('feedbackToast');
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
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

  _renderNotebookCount() {
    document.getElementById('notebookCountBadge').textContent = String(this.notebook.length);
  }

  _renderNotebookGrid() {
    const grid = document.getElementById('notebookGrid');
    grid.innerHTML = '';
    if (!this.notebook.length) {
      grid.innerHTML = '<p style="color:#64748b">Nog geen opgeslagen oefenbladen. Klik bij het oefenen op <strong>⭐ Bewaar</strong>!</p>';
      return;
    }
    this.notebook.forEach((entry, idx) => {
      const card = document.createElement('article');
      card.className = 'note-card';
      const img = document.createElement('img');
      img.src = entry.dataUrl;
      img.alt = entry.text;
      const meta = document.createElement('div');
      meta.className = 'note-meta';
      const left = document.createElement('div');
      left.innerHTML = `<strong>${this._escapeHtml(entry.text)}</strong><br><small style="color:#64748b">${entry.date}</small>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-outline btn-sm';
      del.textContent = '🗑';
      del.onclick = () => {
        this.notebook.splice(idx, 1);
        this._saveNotebook();
        this._renderNotebookGrid();
      };
      meta.appendChild(left);
      meta.appendChild(del);
      card.appendChild(img);
      card.appendChild(meta);
      grid.appendChild(card);
    });
  }

  _escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  _bindUI() {
    // Language switcher
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.lang = btn.dataset.lang;
        this._applyLanguage();
        if (this.state.stage !== 'notebook') this._renderActiveItem();
      };
    });

    // Stage tabs
    document.querySelectorAll('.stage-tab').forEach(btn => {
      btn.onclick = () => {
        this.state.stage = btn.dataset.stage;
        this.state.selectedIndex = 0;
        this.writeCanvas.clear();
        this._renderStage();
      };
    });

    // Prev / Next item
    document.getElementById('btnPrevItem').onclick = () => {
      const items = this._getCurrentItems();
      if (!items.length) return;
      this.state.selectedIndex = (this.state.selectedIndex - 1 + items.length) % items.length;
      this.writeCanvas.clear();
      this._renderItemsStrip();
      this._renderActiveItem();
    };
    document.getElementById('btnNextItem').onclick = () => {
      const items = this._getCurrentItems();
      if (!items.length) return;
      this.state.selectedIndex = (this.state.selectedIndex + 1) % items.length;
      this.writeCanvas.clear();
      this._renderItemsStrip();
      this._renderActiveItem();
    };

    // Speak Dutch
    document.getElementById('btnSpeak').onclick = () => {
      const item = this._getCurrentItem();
      speakDutch(item.text, this.state.stage === 'letters');
    };

    // Play example animations
    document.getElementById('btnPlayPreview').onclick = () => this.previewCanvas.playSampleAnimation();
    document.getElementById('btnPlayOnSheet').onclick = () => this.writeCanvas.playSampleAnimation();

    // Toggles
    const btnGhost = document.getElementById('btnToggleGhost');
    btnGhost.onclick = () => {
      const next = !this.writeCanvas.showGhost;
      this.writeCanvas.setShowGhost(next);
      btnGhost.classList.toggle('active', next);
    };

    const btnDots = document.getElementById('btnToggleDots');
    btnDots.onclick = () => {
      this.state.showDots = !this.state.showDots;
      this.writeCanvas.showStartDots = this.state.showDots;
      this.writeCanvas.render();
      btnDots.classList.toggle('active', this.state.showDots);
    };

    const btnStylus = document.getElementById('btnToggleStylus');
    btnStylus.onclick = () => {
      const next = !this.writeCanvas.stylusOnly;
      this.writeCanvas.setStylusOnly(next);
      btnStylus.classList.toggle('active', next);
    };

    // Pen color swatches
    document.querySelectorAll('.swatch').forEach(sw => {
      sw.onclick = () => {
        document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        this.writeCanvas.setPenColor(sw.dataset.color);
      };
    });

    // Pen sizes
    document.querySelectorAll('.size-btn').forEach(sb => {
      sb.onclick = () => {
        document.querySelectorAll('.size-btn').forEach(s => s.classList.remove('active'));
        sb.classList.add('active');
        this.writeCanvas.setPenSize(parseFloat(sb.dataset.size));
      };
    });

    // Paper ruling
    document.querySelectorAll('.rule-btn[data-rule]').forEach(rb => {
      rb.onclick = () => {
        document.querySelectorAll('.rule-btn[data-rule]').forEach(r => r.classList.remove('active'));
        rb.classList.add('active');
        this.writeCanvas.setRulingMode(rb.dataset.rule);
      };
    });

    const btnSlant = document.getElementById('btnToggleSlant');
    btnSlant.onclick = () => {
      const next = !this.writeCanvas.showSlant;
      this.writeCanvas.setShowSlant(next);
      btnSlant.classList.toggle('active', next);
    };

    // Canvas actions
    document.getElementById('btnUndo').onclick = () => this.writeCanvas.undo();
    document.getElementById('btnClear').onclick = () => this.writeCanvas.clear();
    document.getElementById('btnReplayOwn').onclick = () => {
      if (!this.writeCanvas.strokes.length) {
        this._showToast(this._t('emptyWarn'));
        return;
      }
      this.writeCanvas.playUserStrokes();
    };

    document.getElementById('btnCheck').onclick = () => {
      const res = this.writeCanvas.evaluateTrace();
      if (res.key === 'empty') {
        this._showToast(this._t('emptyWarn'));
      } else {
        this._showToast(this._t(res.key));
      }
    };

    document.getElementById('btnSavePage').onclick = () => {
      if (!this.writeCanvas.strokes.length) {
        this._showToast(this._t('emptyWarn'));
        return;
      }
      const item = this._getCurrentItem();
      this.notebook.unshift({
        text: item.text,
        stage: this.state.stage,
        date: new Date().toLocaleDateString('nl-NL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
        dataUrl: this.writeCanvas.exportPngDataUrl()
      });
      this._saveNotebook();
      this._showToast(this._t('savedToast'));
    };

    // Notebook clear
    document.getElementById('btnClearNotebook').onclick = () => {
      if (this.notebook.length && confirm('Weet je zeker dat je alle bewaarde bladen wilt wissen?')) {
        this.notebook = [];
        this._saveNotebook();
        this._renderNotebookGrid();
      }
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
      this.writeCanvas.clear();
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
      this._showToast('🏠 Eigen voorbeeld opgeslagen!');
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
