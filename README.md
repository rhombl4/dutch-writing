# SchrijfMaatje NL ✒️

A lightweight, phone- and tablet-friendly **Dutch handwriting guide** designed for practicing **with a real pen on real paper**, using **authentic real human handwriting examples** (no generated handwriting fonts) and strictly limited to the **Dutch alphabet**.

## Features

1. **Three Progressive Learning Stages**:
   - **1. Losse letters**: Separate lowercase (`a–z`, `ij`), uppercase (`A–Z`, `IJ`), and Dutch diacritics (`é, ë, ï, ó, ü`) with Dutch 4-line zone tips.
   - **2. Combineren**: Dutch digraphs & clusters (`ij, ei, ui, eu, oe, ou, au, aa, ee, oo, uu, ie, sch, ng`), starter Dutch words, and custom Dutch word creation.
   - **3. Zinnen**: Progressive Dutch sentences and custom Dutch sentence creation.
   - **Strict Dutch Alphabet Enforcement**: Custom words and sentences validate strictly against the Dutch alphabet (`A–Z, a–z, ij/IJ, é, ë, ï, ó, ü`).

2. **Real Human Handwriting Examples (Not Generated)**:
   - **6 Real Human Stylus Writers** (`data/human-strokes.json`, curated from *UJIpenchars2*, CC BY 4.0): Replay real human pen stroke order on Dutch 4-line ruling (`Normaal` or `Langzaam` slow mode) with start dots before writing on paper.
   - **Real Pen-on-Paper Dutch Specimens** (`assets/real-samples/`):
     - Modern 1962 blue ballpoint Dutch postcard (`crebolder1962.jpg`, CC BY-SA 4.0) and zoomed lines (`crebolder_lines.jpg`).
     - Classic Dutch cursive postcard (`koog1900.jpg`, `koog_text.jpg`, Public Domain), 1936 Wassenaar postcard (`krabbendijke.jpg`, Public Domain), 1915 Roermond postcard (`roermond1915.jpg`, Public Domain), 1938 Lier handwritten letter (`lier1938.jpg`, Public Domain), and 1948 Amoëne van Haersolte manuscript (`haersolte1948.jpg`, Public Domain).
   - **Optional Parent / Home Example (`Eigen voorbeeld`)**: Parents can record their own real handwriting example once and share it across devices via JSON export/import.

3. **Real-Paper Companion Ergonomics**:
   - Clean, distraction-free mobile & tablet layout to keep beside a paper notebook.
   - Dutch `nl-NL` audio pronunciation (`🔊`) and simple `Op papier geoefend` progress tracking in `localStorage`.

## Live & Local Usage

- **GitHub Pages:** https://rhombl4.in.ua/dutch-writing/
- **Local Development:**
  ```bash
  python3 -m http.server 8080 --bind 0.0.0.0
  ```
