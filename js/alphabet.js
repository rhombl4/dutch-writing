/**
 * Dutch Alphabet, Strict Dutch Validation, and 3-Stage Curriculum
 * Strictly limited to the Dutch alphabet (A-Z, a-z, ij/IJ, Dutch diacritics).
 */

export const DUTCH_LOWER = [
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm',
  'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'ij', 'z'
];

export const DUTCH_UPPER = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'IJ', 'Z'
];

export const DUTCH_ACCENTS = [
  { char: 'é', example: 'café', note: { nl: 'Accent aigu (café, logé)', ua: 'Наголос у словах типу café', en: 'Acute accent (café, logé)' } },
  { char: 'ë', example: 'België', note: { nl: 'Trema: nieuwe lettergreep (België)', ua: 'Трема: роздільне читання (België)', en: 'Diaeresis: new syllable (België)' } },
  { char: 'ï', example: 'reünie / bacteriën', note: { nl: 'Trema op de i (bacteriën)', ua: 'Трема над i (bacteriën)', en: 'Diaeresis on i (bacteriën)' } },
  { char: 'ó', example: 'vóór', note: { nl: 'Klemtoon (vóór, één)', ua: 'Наголос (vóór, één)', en: 'Stress mark (vóór)' } },
  { char: 'ü', example: 'reünie', note: { nl: 'Trema op de u (reünie)', ua: 'Трема над u (reünie)', en: 'Diaeresis on u (reünie)' } },
];

// Allowed characters in strict Dutch alphabet validation
const DUTCH_ALLOWED_RE = /^[A-Za-zÀÁÈÉËÍÏÓÖÚÜàáèéëíïóöúü0-9\s.,?!'"\-:;()]+$/;
const NON_DUTCH_HINTS = /[ßäöÄÖñÑçÇłŁąęćńśźżА-Яа-яЁёІіЇїЄєҐґα-ωΑ-Ω]/;

/**
 * Strictly validates that text contains only Dutch alphabet characters & standard punctuation.
 * Returns { valid: boolean, reason?: { nl, ua, en }, cleaned: string }
 */
export function validateDutchText(raw) {
  const cleaned = (raw || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return {
      valid: false,
      cleaned: '',
      reason: {
        nl: 'Typ eerst een Nederlands woord of zin.',
        ua: 'Спочатку введіть нідерландське слово або речення.',
        en: 'Please type a Dutch word or sentence first.'
      }
    };
  }
  if (NON_DUTCH_HINTS.test(cleaned) || !DUTCH_ALLOWED_RE.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      reason: {
        nl: 'Alleen het Nederlandse alfabet (A–Z, ij, é, ë, ï, ó, ü) is toegestaan!',
        ua: 'Дозволено лише літери нідерландського алфавіту (A–Z, ij, é, ë, ï, ó, ü)!',
        en: 'Only the Dutch alphabet (A–Z, ij, é, ë, ï, ó, ü) is allowed!'
      }
    };
  }
  return { valid: true, cleaned };
}

/**
 * Curated real pen-on-paper Dutch handwriting photos (100% authentic human writing, zero computer fonts).
 */
export const REAL_PAPER_SAMPLES = {
  modernBallpoint: {
    src: 'assets/real-samples/crebolder_lines.jpg',
    title: 'Echt alledaags handschrift (balpen, 1962)',
    caption: 'Echte Nederlandse handgeschreven kaart met blauwe balpen: “We zijn juist aangekomen... Op de kaart kunt u...”. (CC BY-SA 4.0)'
  },
  classicCursive: {
    src: 'assets/real-samples/koog_text.jpg',
    title: 'Echt verbonden schrift (kroontjespen op papier)',
    caption: 'Echte Nederlandse briefkaart: “Ik zeg u dank voor de briefkaart. Grootmoeder is goed en zal Donderdag thuis zijn.” (Publiek domein)'
  },
  wassenaar1936: {
    src: 'assets/real-samples/krabbendijke.jpg',
    title: 'Echte Nederlandse ansichtkaart (Wassenaar, 1936)',
    caption: 'Blauwe inkt op ansichtkaart: “fam. Kloprogge, Van Zuylen v. Nijeveltstraat, Wassenaar”. (Publiek domein)'
  },
  roermond1915: {
    src: 'assets/real-samples/roermond1915.jpg',
    title: 'Echte Nederlandse ansichtkaart (Roermond, 1915)',
    caption: 'Handgeschreven groet in het Nederlands: “Liefste Zus... Het gaat weer... Tilburg”. (Publiek domein)'
  },
  lier1938: {
    src: 'assets/real-samples/lier1938.jpg',
    title: 'Echte handgeschreven brief (1938)',
    caption: '“Ik kon niet vroeger schrijven...” — echt menselijk handschrift uit 1938. (Publiek domein)'
  }
};

/**
 * Helpful Dutch writing tips per letter (zone & common mistakes like b/d, ij/y).
 */
export const LETTER_TIPS = {
  a: { zone: 'romp', nl: 'Rondje naar links, dan recht omlaag met een haakje.', ua: 'Коло вліво, потім пряма паличка вниз із гачком.', en: 'Circle left, then straight down with a tail.' },
  b: { zone: 'boven', nl: 'Begin boven! Eerst de lange stok omlaag, dan buikje rechts.', ua: 'Починай зверху! Спершу довга паличка вниз, потім животик праворуч.', en: 'Start at the top! Long stem down, then belly to the right.' },
  d: { zone: 'boven', nl: 'Begin zoals bij de c/a, dan hoog omhoog en terug omlaag!', ua: 'Починай як c/a (круглий животик ліворуч), потім вгору і вниз!', en: 'Start like a/c (circle left), then up high and back down!' },
  f: { zone: 'boven-onder', nl: 'Lange letter van bovenlijn tot onderlijn, dwarsstreepje op de romplijn.', ua: 'Довга літера від верхньої до нижньої лінії, перекладина посередині.', en: 'Tall letter from top line to bottom line, crossbar at waist.' },
  g: { zone: 'romp-onder', nl: 'Rondje tussen de lijnen, lange lus naar de onderlijn.', ua: 'Коло між середніми лініями, довгий хвостик вниз.', en: 'Circle in the middle zone, tail/loop down to bottom line.' },
  h: { zone: 'boven', nl: 'Lange stok vanaf de bovenlijn, dan een boogje omlaag.', ua: 'Довга лінія згори до основи, потім арка вниз.', en: 'Tall stem from top line, then arch down.' },
  i: { zone: 'romp', nl: 'Kort stokje naar beneden, daarna pas de punt erboven.', ua: 'Коротка паличка вниз, потім крапка зверху.', en: 'Short stem down, then dot above.' },
  j: { zone: 'romp-onder', nl: 'Omlaag tot de onderlijn met een bochtje naar links, en een punt.', ua: 'Вниз до нижньої лінії з гачком ліворуч і крапкою зверху.', en: 'Down to bottom line curving left, then dot.' },
  ij: { zone: 'romp-onder', nl: 'Nederlandse tweeklank! Schrijf i en j dicht naast/aan elkaar, met 2 puntjes.', ua: 'Особлива нідерландська літера! Пиши i та j поруч або з’єднано, з двома крапками.', en: 'Dutch digraph! Write i and j together, with two dots.' },
  IJ: { zone: 'boven-onder', nl: 'Hoofdletter IJ: in het Nederlands krijgen ALLEBEI een hoofdletter (bijv. IJs, IJssel)!', ua: 'Велика IJ: у нідерландській ОДРАЗУ ОБИДВІ літери пишуться великими (IJs, IJssel)!', en: 'Capital IJ: in Dutch BOTH letters are capitalized (e.g. IJs, IJssel)!' },
  p: { zone: 'romp-onder', nl: 'Stokje omlaag tot de onderlijn, buikje rechts.', ua: 'Паличка вниз до нижньої лінії, животик праворуч.', en: 'Stem down to bottom line, loop right.' },
  q: { zone: 'romp-onder', nl: 'Rondje links (zoals a), dan recht omlaag tot de onderlijn.', ua: 'Коло ліворуч (як a), потім прямо вниз до нижньої лінії.', en: 'Circle left (like a), then straight down to bottom line.' },
  r: { zone: 'romp', nl: 'Kort stokje omlaag, weer omhoog en klein dakje rechts.', ua: 'Коротка паличка вниз, вгору і маленький дашок праворуч.', en: 'Short stem down, back up and small shoulder right.' },
  t: { zone: 'boven', nl: 'Iets hoger dan de romplijn beginnen, omlaag, en streepje.', ua: 'Починай трохи вище середньої лінії, вниз і перекладина.', en: 'Start slightly above waist line, down, then cross.' },
  y: { zone: 'romp-onder', nl: 'Komt in leenwoorden voor (baby, yoghurt). Let op het verschil met ij!', ua: 'Зустрічається у словах baby, yoghurt. Не плутай з ij (у y немає крапок)!', en: 'Used in loanwords (baby, yoghurt). No dots unlike ij!' },
};

export function getLetterTip(char, langMode = 'nl+ua') {
  const entry = LETTER_TIPS[char];
  if (entry) return entry;
  const isUpper = char.length === 1 && char === char.toUpperCase() && char !== char.toLowerCase();
  if (isUpper || char === 'IJ') {
    return {
      zone: 'boven',
      nl: 'Hoofdletter: van de bovenlijn tot de grondlijn.',
      ua: 'Велика літера: від верхньої лінії до основної (grondlijn).',
      en: 'Capital letter: sits from top line down to baseline.'
    };
  }
  const hasDescender = ['g', 'j', 'p', 'q', 'y', 'ij'].includes(char);
  const hasAscender = ['b', 'd', 'f', 'h', 'k', 'l', 't'].includes(char);
  if (hasAscender) {
    return {
      zone: 'boven',
      nl: 'Hoge letter: reikt tot de bovenlijn.',
      ua: 'Висока літера: тягнеться до верхньої лінії.',
      en: 'Ascender letter: reaches up to the top line.'
    };
  }
  if (hasDescender) {
    return {
      zone: 'romp-onder',
      nl: 'Staartletter: zakt tot de onderlijn.',
      ua: 'Літера з хвостиком: опускається до нижньої лінії.',
      en: 'Descender letter: drops down to the bottom line.'
    };
  }
  return {
    zone: 'romp',
    nl: 'Rompletter: blijft netjes tussen de middelste twee lijnen.',
    ua: 'Середня літера: пишеться чітко між двома середніми лініями.',
    en: 'X-height letter: stays neatly between the two middle lines.'
  };
}

/**
 * Stage 2: Authentic Dutch Combinations (klanken) and Starter Words
 */
export const STAGE2_ITEMS = [
  // Twee-tekenklanken & clusters
  { text: 'ij', category: 'klank', hint: { nl: 'lange ij (ijs, zijn, onderwijs)', ua: 'диграф ij (як «ей», у слові ijs, zijn)', en: 'Dutch digraph ij (ijs, zijn)' }, realPhotoKey: 'modernBallpoint' },
  { text: 'ei', category: 'klank', hint: { nl: 'korte ei (ei, trein, universiteit)', ua: 'диграф ei (ei, trein)', en: 'digraph ei (ei, trein)' }, realPhotoKey: 'modernBallpoint' },
  { text: 'ui', category: 'klank', hint: { nl: 'tweeklank ui (huis, thuis, tuin)', ua: 'дифтонг ui (huis, thuis, tuin)', en: 'diphthong ui (huis, thuis)' }, realPhotoKey: 'classicCursive' },
  { text: 'eu', category: 'klank', hint: { nl: 'tweeklank eu (neus, deur)', ua: 'дифтонг eu (neus, deur)', en: 'digraph eu (neus)' } },
  { text: 'oe', category: 'klank', hint: { nl: 'oe-klank (boek, goed, groeten)', ua: 'звук «у» (boek, goed, groeten)', en: 'digraph oe (boek, goed)' }, realPhotoKey: 'classicCursive' },
  { text: 'ou', category: 'klank', hint: { nl: 'ou-klank (koud, goud)', ua: 'дифтонг ou (koud, goud)', en: 'digraph ou (koud)' } },
  { text: 'au', category: 'klank', hint: { nl: 'au-klank (blauw, pauw)', ua: 'дифтонг au (blauw, pauw)', en: 'digraph au (blauw)' } },
  { text: 'aa', category: 'klank', hint: { nl: 'lange aa (maan, kaart, gaat)', ua: 'довга aa (maan, kaart, gaat)', en: 'long vowel aa (maan, kaart)' }, realPhotoKey: 'modernBallpoint' },
  { text: 'ee', category: 'klank', hint: { nl: 'lange ee (been, heel, zee)', ua: 'довга ee (been, heel, zee)', en: 'long vowel ee (been, heel)' }, realPhotoKey: 'modernBallpoint' },
  { text: 'oo', category: 'klank', hint: { nl: 'lange oo (boom, voor, roos)', ua: 'довга oo (boom, voor, roos)', en: 'long vowel oo (boom, voor)' }, realPhotoKey: 'classicCursive' },
  { text: 'uu', category: 'klank', hint: { nl: 'lange uu (vuur, muur)', ua: 'довга uu (vuur, muur)', en: 'long vowel uu (vuur)' } },
  { text: 'ie', category: 'klank', hint: { nl: 'ie-klank (fiets, briefkaart, lief)', ua: 'звук «і» (fiets, briefkaart, lief)', en: 'digraph ie (fiets, briefkaart)' }, realPhotoKey: 'classicCursive' },
  { text: 'sch', category: 'klank', hint: { nl: 'sch-cluster (school, schrijven)', ua: 'буквосполучення sch (school, schrijven)', en: 'cluster sch (school)' }, realPhotoKey: 'lier1938' },
  { text: 'ng', category: 'klank', hint: { nl: 'ng-klank (ring, lang)', ua: 'носовий ng (ring, lang)', en: 'cluster ng (ring)' } },
  // Korte woorden (Groep 3 stijl)
  { text: 'ik', category: 'woord', hint: { nl: 'ik (я) — zie ook “Ik” op de echte kaart', ua: 'ik — я', en: 'I' }, realPhotoKey: 'classicCursive' },
  { text: 'pen', category: 'woord', hint: { nl: 'de pen (ручка)', ua: 'pen — ручка', en: 'pen' } },
  { text: 'kaart', category: 'woord', hint: { nl: 'de kaart (карта / листівка)', ua: 'kaart — карта / листівка', en: 'card / map' }, realPhotoKey: 'modernBallpoint' },
  { text: 'maan', category: 'woord', hint: { nl: 'de maan (місяць)', ua: 'maan — місяць', en: 'moon' } },
  { text: 'roos', category: 'woord', hint: { nl: 'de roos (троянда)', ua: 'roos — троянда', en: 'rose' } },
  { text: 'vis', category: 'woord', hint: { nl: 'de vis (риба)', ua: 'vis — риба', en: 'fish' } },
  { text: 'huis', category: 'woord', hint: { nl: 'het huis (будинок) — zie “thuis” op de kaart', ua: 'huis — будинок', en: 'house' }, realPhotoKey: 'classicCursive' },
  { text: 'goed', category: 'woord', hint: { nl: 'goed (добре)', ua: 'goed — добре', en: 'good' }, realPhotoKey: 'classicCursive' },
  { text: 'boom', category: 'woord', hint: { nl: 'de boom (дерево)', ua: 'boom — дерево', en: 'tree' } },
  { text: 'kat', category: 'woord', hint: { nl: 'de kat (кіт)', ua: 'kat — кіт', en: 'cat' } },
  { text: 'zon', category: 'woord', hint: { nl: 'de zon (сонце)', ua: 'zon — сонце', en: 'sun' } },
  { text: 'boek', category: 'woord', hint: { nl: 'het boek (книга)', ua: 'boek — книга', en: 'book' } },
  { text: 'fiets', category: 'woord', hint: { nl: 'de fiets (велосипед)', ua: 'fiets — велосипед', en: 'bicycle' } },
  { text: 'ijs', category: 'woord', hint: { nl: 'het ijs (морозиво / лід)', ua: 'ijs — морозиво / лід', en: 'ice / ice cream' } },
  { text: 'IJs', category: 'woord', hint: { nl: 'Hoofdletter IJ aan het begin!', ua: 'Велика IJ на початку слова!', en: 'Capital IJ at word start!' } },
  { text: 'school', category: 'woord', hint: { nl: 'de school (школа)', ua: 'school — школа', en: 'school' }, realPhotoKey: 'roermond1915' },
  { text: 'schrijven', category: 'woord', hint: { nl: 'schrijven (писати)', ua: 'schrijven — писати', en: 'to write' }, realPhotoKey: 'lier1938' },
  { text: 'bloem', category: 'woord', hint: { nl: 'de bloem (квітка)', ua: 'bloem — квітка', en: 'flower' } },
  { text: 'water', category: 'woord', hint: { nl: 'het water (вода)', ua: 'water — вода', en: 'water' } },
  { text: 'lief', category: 'woord', hint: { nl: 'lief (милий / добрий)', ua: 'lief — милий / добрий', en: 'sweet / kind' }, realPhotoKey: 'roermond1915' },
  { text: 'café', category: 'woord', hint: { nl: 'het café (з é)', ua: 'café — кафе (з é)', en: 'café (with é)' } },
  { text: 'Nederland', category: 'woord', hint: { nl: 'Nederland (Нідерланди)', ua: 'Nederland — Нідерланди', en: 'the Netherlands' } },
];

/**
 * Stage 3: Progressive Dutch Sentences (paired with 100% real human pen-on-paper photos)
 */
export const STAGE3_ITEMS = [
  {
    text: 'Ik schrijf met een pen.',
    hint: { nl: 'Korte basiszin om te beginnen', ua: 'Я пишу ручкою.', en: 'I write with a pen.' },
    realPhotoKey: 'modernBallpoint'
  },
  {
    text: 'Ik zeg u dank voor de briefkaart.',
    hint: { nl: 'Echte zin van de handgeschreven briefkaart (foto hiernaast!)', ua: 'Справжнє речення з рукописної листівки (фото поруч!).', en: 'Real sentence from the handwritten postcard!' },
    realPhotoKey: 'classicCursive'
  },
  {
    text: 'De kat slaapt op de mat.',
    hint: { nl: 'Eenvoudige zin met korte klinkers', ua: 'Кіт спить на килимку.', en: 'The cat sleeps on the mat.' },
    realPhotoKey: 'modernBallpoint'
  },
  {
    text: 'De zon schijnt op het huis.',
    hint: { nl: 'Oefen sch, ij en ui samen!', ua: 'Сонце світить на будинок. (Тренуємо sch, ij, ui!)', en: 'The sun shines on the house.' },
    realPhotoKey: 'classicCursive'
  },
  {
    text: 'Ik drink melk en eet kaas.',
    hint: { nl: 'Met dubbele aa', ua: 'Я п’ю молоко і їм сир.', en: 'I drink milk and eat cheese.' },
    realPhotoKey: 'modernBallpoint'
  },
  {
    text: 'Wij wonen in Nederland.',
    hint: { nl: 'Let op de hoofdletters W en N', ua: 'Ми живемо в Нідерландах.', en: 'We live in the Netherlands.' },
    realPhotoKey: 'modernBallpoint'
  },
  {
    text: 'Ik fiets elke dag naar school.',
    hint: { nl: 'Met ie en sch', ua: 'Я щодня їжджу до школи на велосипеді.', en: 'I cycle to school every day.' },
    realPhotoKey: 'roermond1915'
  },
  {
    text: 'Het ijs is koud en lekker.',
    hint: { nl: 'Oefen ij en ou', ua: 'Морозиво холодне і смачне.', en: 'The ice cream is cold and tasty.' },
    realPhotoKey: 'modernBallpoint'
  },
  {
    text: 'Groeten uit Wassenaar!',
    hint: { nl: 'Echte Nederlandse ansichtkaart (1936)', ua: 'Приклад зі справжньої нідерландської листівки (Wassenaar, 1936).', en: 'Real 1936 Dutch postcard from Wassenaar.' },
    realPhotoKey: 'wassenaar1936'
  },
  {
    text: 'Ik kon niet vroeger schrijven.',
    hint: { nl: 'Zin uit een echte handgeschreven brief (1938)', ua: 'Речення зі справжнього рукописного листа 1938 року.', en: 'Sentence from a real 1938 handwritten Dutch letter.' },
    realPhotoKey: 'lier1938'
  },
  {
    text: 'Ik hou van tekenen en schrijven.',
    hint: { nl: 'Vloeiende oefenzin', ua: 'Я люблю малювати і писати.', en: 'I love drawing and writing.' },
    realPhotoKey: 'modernBallpoint'
  }
];
