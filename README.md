# SchrijfMaatje NL ✒️

A lightweight, phone- and tablet-friendly **Dutch handwriting guide** designed for practicing **with a real pen on real paper**, using the **official Dutch primary school scripts** alongside **real pen-on-paper handwriting examples**, and strictly limited to the **Dutch alphabet**.

## Features

1. **Three Progressive Learning Stages**:
   - **1. Losse letters**: Separate lowercase (`a–z`, `ij`), uppercase (`A–Z`, `IJ`), and Dutch diacritics (`é, ë, ï, ó, ü`) with Dutch 4-line zone tips.
   - **2. Combineren**: Dutch digraphs & clusters (`ij, ei, ui, eu, oe, ou, au, aa, ee, oo, uu, ie, sch, ng`), starter Dutch words, and custom Dutch word creation.
   - **3. Zinnen**: Progressive Dutch sentences and custom Dutch sentence creation.
   - **Strict Dutch Alphabet Enforcement**: Custom words and sentences validate strictly against the Dutch alphabet (`A–Z, a–z, ij/IJ, é, ë, ï, ó, ü`).

2. **Official Dutch School Scripts & Real Pen-on-Paper Photos**:
   - **Verbonden schrift (`SchoolschriftLG.ttf`)**: Official Dutch primary school connected cursive with contextual ligatures (`© Liesbeth Flobbe & Bart Voorzanger · syboor.eu/fonts/schoolschrift03/`).
   - **Blokschrift (`Loblosch-Pennenstreken.ttf`)**: Official Dutch school print script (*Pennenstreken* style, SIL OFL · `syboor.eu/fonts/loblosch/`).
   - **Real Pen-on-Paper Dutch Specimens** (`assets/real-samples/`): Authentic real human handwriting photos (`crebolder1962.jpg` CC BY-SA 4.0; `koog1900.jpg`, `krabbendijke.jpg`, `roermond1915.jpg`, `lier1938.jpg`, `haersolte1948.jpg` Public Domain).
   - **Optional Parent / Home Example (`Eigen voorbeeld`)**: Parents can record their own handwriting example once and share it across devices via JSON export/import.

3. **Real-Paper Companion Ergonomics**:
   - Clean, distraction-free mobile & tablet layout on authentic Dutch 4-line ruling (*bovenlijn, romplijn, grondlijn, onderlijn*) with optional slant guides (`╱`).
   - Dutch `nl-NL` audio pronunciation (`🔊`) and `Op papier geoefend` progress tracking in `localStorage`.

## Live & Local Usage

- **GitHub Pages:** https://rhombl4.in.ua/dutch-writing/
- **Local Development:**
  ```bash
  python3 -m http.server 8080 --bind 0.0.0.0
  ```
