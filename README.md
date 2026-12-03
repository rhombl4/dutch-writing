# SchrijfMaatje NL ✒️

A mobile- and tablet-first web application for practicing **Dutch handwriting with a pen/stylus or finger**, built specifically around **authentic real human handwriting** (no generated handwriting fonts) and strictly limited to the **Dutch alphabet**.

## Features

1. **Three Progressive Learning Stages**:
   - **1. Losse letters**: Separate lowercase (`a–z`, `ij`), uppercase (`A–Z`, `IJ`), and Dutch diacritics (`é, ë, ï, ó, ü`) with authentic Dutch 4-line zone tips.
   - **2. Combineren**: Dutch digraphs & clusters (`ij, ei, ui, eu, oe, ou, au, aa, ee, oo, uu, ie, sch, ng`), starter Dutch words, and custom Dutch word creation.
   - **3. Zinnen**: Progressive Dutch sentences and custom Dutch sentence creation.
   - **Strict Dutch Alphabet Enforcement**: Custom words and sentences validate strictly against the Dutch alphabet (`A–Z, a–z, ij/IJ, é, ë, ï, ó, ü`).

2. **Real Human Handwriting Examples (Not Generated)**:
   - **6 Real Human Stylus Writers** (`data/human-strokes.json`, curated from *UJIpenchars2*, CC BY 4.0): Replay real human pen stroke order, toggle ghost tracing on the 4-line paper, and compare how different real people write each letter.
   - **Real Pen-on-Paper Dutch Specimens** (`assets/real-samples/`):
     - Cropped letter cards (`Aa`–`Zz`, `ij`) and real sentence written with blue pen on Dutch 4-line paper (WikiKids, CC BY 3.0).
     - Classic Dutch *Letterkaart II R* (`schoonschrift.jpg`, Public Domain), 1936 Wassenaar postcard (`krabbendijke.jpg`, Public Domain), and 1938 handwritten letter (`lier1938.jpg`, Public Domain).
   - **Parent / Teacher Real Pen Studio (`Eigen voorbeeld`)**: Record your own real handwriting directly on the tablet for any letter, word, or sentence, with JSON export/import across devices.

3. **Phone & Tablet Pen Ergonomics**:
   - Authentic Dutch 4-line writing paper (*bovenlijn, romplijn, grondlijn, onderlijn*) + optional slant guides (`╱`).
   - Pressure- & velocity-sensitive ink engine with `getCoalescedEvents()` and **Stylus Only (`Alleen stylus`)** palm rejection toggle for Apple Pencil / stylus.
   - Dutch `nl-NL` pronunciation (`🔊`), gentle tracing check (`✓ Check`), and local practice gallery (`📓 Schrijfboek`).

## How to Run on Phone / Tablet

1. Start a local HTTP server inside `dutch-writing/`:
   ```bash
   python3 -m http.server 8080 --bind 0.0.0.0
   ```
2. On your phone or tablet (on the same Wi-Fi), open `http://<your-mac-ip>:8080` in Safari or Chrome, and optionally tap **Add to Home Screen** to install as a fullscreen PWA.
