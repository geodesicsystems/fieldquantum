# FieldQuantum website

24 pages, each in Chinese and English. The site opens in Chinese; the English pages are under `en/`. Static files: no framework, no trackers, no requests to other servers.

- `node build.mjs` writes the finished site to `dist/`, which can go on any static host. It needs Node 20 or later and nothing else. `404.html` is the error page.
- `content.mjs` and `detail.mjs` hold the copy, both languages side by side. `lib.mjs` and `build.mjs` hold the page templates.
- `src/style.css` is the design. `src/site.js` runs the opening, the movement on scroll, the milestones, the menus and the way from page to page. `src/drawings.js` draws the molecule and the crystal. The scroll itself is the browser’s own on every page: a trackpad already sends a smoothed momentum, and a second smoothing on top of it makes the page trail behind the fingers.
- `calc/` holds the script behind `src/static/field.bin`, the electron density of benzene.
- `tools/bundle.mjs preview.html` packs the whole site into one file for review. `tools/share.cjs` makes the pictures shown when a link is shared.
- `tests/test.cjs` checks links, layout at eight widths, that the pages open on the same lines, contrast (also over the photograph of the front page), how far each photograph is stretched on high-density screens, the opening, movement, the loops, the milestones, the way from page to page, the ket on every link and the fallbacks. `tests/preview.cjs` checks the one-file preview. Set `PW` to a playwright-core path and `CHROME` to a browser. `ONLY=api.html,index.html` narrows it. `BROWSER=webkit` or `BROWSER=firefox` runs the same checks in the engine of Safari or in Firefox (Playwright 1.66 or later: an older WebKit for Linux crashes on masks that move). Without a graphics card, Firefox cannot draw the molecule and reports those two checks as failed.

## Typefaces

Everything is set in one face and one weight: Zhuque Fangsong (朱雀仿宋), drawn after a Chinese book type of the 1930s. Its own Latin letters are Alegreya, so the English pages, and the letters and numbers on the Chinese ones, are set in Alegreya itself, which adds the kerning. Code, and only code, is in CMU Typewriter Text, the typewriter face of physics papers. All three are under the SIL Open Font License, which allows commercial use; the copyright and licence stand in each font file.

- Size and shade make the difference between a heading, a paragraph and a note. There is no bold.
- Chinese has no spaces, so a browser would end a line inside a word. `build.mjs` wraps words, names and terms in `<w-w>`, which never breaks; only the paragraphs of the articles are left to break anywhere.
- `tools/fonts.py` cuts the files down to the characters the site uses, and brings the sizes and heights of the two scripts in line. It needs Python with fontTools and brotli. English pages load only an 11 KB file with the few Chinese characters they show.

After changing Chinese copy, cut the fonts again so that new characters are included:
`ZHUQUE=path/to/ZhuqueFangsong-Regular.ttf ALEGREYA=path/to/@fontsource-variable/alegreya/files TYPEWRITER=path/to/cmu-typewriter-text-500-roman.ttf PY=python3 node build.mjs`

## Hosting on Vercel

`vercel.json` holds every setting, so importing the repository is enough: Vercel runs `node build.mjs` and serves `dist/`. Once a Vercel project is linked to this repository, each push to `main` publishes a new version.

Every page is sent with `X-Robots-Tag: noindex, nofollow`, so search engines leave the site alone while it is under review. Before launch, take that header out of `vercel.json`.

## From page to page

A click is answered at once, in every browser, because nothing has to be loaded again. `src/site.js` puts the next page in the place of the one on screen; the style, the typefaces and the script stay. The address, the title, the way back and a reload work as they do without it, and without the script the links are plain links.

- While nothing else is going on, the pages that can be reached from here are fetched ahead (about 150 KB in all), and on a large screen the opening pictures of the pages in the menu. Someone who asks their browser to save data gets none of this.
- Pointing at a link, or touching it, loads the opening picture of its page, so that it is there with the words.
- `build.mjs` writes the print of its content behind the name of every file in `assets/` (`style.css?v=1a2b3c4d`). `vercel.json` lets browsers keep such a file for a year; on another host, set the same: `Cache-Control: public, max-age=31536000, immutable` for `/assets/`, and nothing of the kind for the pages. After a new version has gone online, the next click loads the site in full.

## How a page opens

Every page but the front page opens the same way: on the left the title with the short description under it, on the right one picture. `opening()` in `build.mjs` makes it and the `.intro` rules in `src/style.css` place it, so a new page gets it from one call.

- The title begins at the same height on every page (`--drop` below the top of the picture), so nothing moves from page to page but the words. The title of an article is a headline: `long: 1` sets it smaller, so that it fits the left column.
- The picture is 3:2 and never taller than the first screen. Nothing is written on it. On phones it is square, from the picture's tall cut, and stands below the words, so that title, words and picture fit one screen. A film takes the same place: pass `film:` instead of `photo:`.
- The line under the picture says who took the photograph (`CREDIT` in `lib.mjs`), or that it is a rendering.
- The four applications on Industries stand in the same columns, `.case`: words on the left, the film on the right, on phones the film first.
- Every page but the front page has a way back, `.back`, level with the top of the picture: a bra, ⟨back|, the mirror of the ket on the links that lead on, and there without being pointed at. As a link it leads one level up: from a product to Products, from an article to News, from superconductors to Industries, from the rest to the front page. Whoever came from another page of the site goes back to that page instead, to the place they had scrolled to (`src/site.js`).
- The API page, the report and the three news items without a picture have the same title and paragraph and no picture.
- `node tests/test.cjs openings` compares the positions on the menu and product pages, in both languages and eight window sizes.

## Margins and sizes

Everything stands in one column, the header too; only the opening of the front page fills the window. `--m` in `src/style.css` is the free space on each side: 7% of the window, from 1500px on whatever is left beside a column of 1290px, from 1800px on 14%. Up to 820px it is 5.2%. The space between sections, `--room`, is set beside it.

The whole site has three type sizes, the same in Chinese and English: `--t1` for titles, `--t2` for headings, `--b` for everything else, captions, tables, menu and footer included. What matters less is grey (`.dim`), never smaller. The front page's opening has its own, larger sizes. Code is set at 0.9 of the text, because its typeface is larger, and raised and lowered digits are smaller, as everywhere. `node tests/test.cjs legible` counts the sizes on every page. The lettering in the chart and on the map is set in `.plot` and `.map` to come out as large as the text beside it.

A section has its heading in the first four columns and everything else, text, rows and pictures, in the other eight. A picture that belongs to a text stands under it, class `view`. The three layers on the technology page are built this way, and each layer’s name ends its first line.

## The brackets

Dirac's ket, |this⟩, is the one device of the site. | and ⟩ are drawn upright, with sharp ends and a little more weight in the middle, like the strokes of the typeface, and they mean one thing: this can be done, you are here, or this is pointed at. Two actions side by side are two kets. The exceptions are the front page and Careers, where the two actions make a whole bra-ket, ⟨this|that⟩.

- They are made in one place, `--bar` and `--ket` (and `--bra` and `--mid` for the pairs) in `src/style.css`. Four properties fit them to any text: `--w` and `--h` their size, `--o` the distance from the text, `--y` the shift to the middle of the letters.
- They hang outside the text, so every line keeps the same left edge.
- Every link and every small button takes a ket when it is pointed at, in place of an underline: class `hold`, on the link itself or on the words inside it that the ket stands around. In the two pairs, the side that is not meant steps back.
- The circuits, the map and the opening draw the same shape in SVG. The logo keeps its own.

## Where the words come from

Every statement about the company, its products and its numbers is from fieldquantum.tech as it was on 24 December 2026.

- The Chinese is the text of that site. `tools/trace.py <crawled pages>` looks up every Chinese sentence there and prints what it cannot find word for word: page titles, descriptions of pictures for screen readers, interface words such as "skip to content", and lines that the original splits over several elements.
- The English is the company's own wherever the original site has English in its scripts (216 pairs, kept in `official_en.json`). The rest is translated from the Chinese. `tools/pairs.mjs <file.json>` lists every line of the site in both languages.
- The circuit on the QASM Cloud page is the one the original simulator opens with. The molecule is the one Material Hub opens with (benzene, `c1ccccc1`). The three crystals are the example structures of the original crystal page: strontium titanate, silicon and rock salt.

## The milestones

The Company page shows the milestones on a scale of days that runs past as the page scrolls. `milestones` in `content.mjs` holds them, each with its first and last day. The dates are the ones the original gives. Where it gives no day, none is made up: the founding stands in January, the month its HICOOL article names, the Angel+ round at the end of May, and the platform work at Q2+. One entry follows the next after about 60 percent of a window's height, the pace of the timeline on hermeus.com/propulsion; where many weeks lie between two dates the way is longer, so that the days never run past faster than the page itself (`v.step` in `src/site.js`). Each entry holds for almost a third of that way. Where the page rests between two entries, the drawing goes on to the nearer one, and the page itself does not move. Without scripts, or where less motion is asked for, the same entries are a plain list.

## Pictures

There are two kinds, and the line under each picture says which one it is: real photographs, and renderings of scenes built for this site. No image generator was used for either.

### Photographs

`tools/pictures.py <originals> <output>` crops them, gives them one colour treatment and saves the sizes. Nothing was added to any of them. Some small parts are darkened:

- `lab`: two patches that the photographer had already blurred, a note on a rack, and a supplier's name. `cables`: a note and a supplier's name.
- `leads`: a finger in the corner.
- `vessel`: the lit ceiling, the reflections in the glass, the edges and the foot.
- `robot`: the names of two suppliers, on a strip behind glass and on three motors. The white frame around the published file is cut off.
- `gold`: the top edge, and one stray reflection beside the machine. Its black backdrop is turned into the navy of the page in the file itself, and in the cut for phones it is carried on below the machine.

All but `skyline` and `works` are press pictures of Google and IBM and show their hardware and laboratories, not FieldQuantum's. The foot of each page credits them. They have not been cleared for use. Originals from Google: `https://storage.googleapis.com/gweb-uniblog-publish-prod/original_images/<file>`. Originals from IBM: https://newsroom.ibm.com/media-quantum-innovation

| Picture | Where it is | File | Where it was published |
|---|---|---|---|
| `lab` | home, opening | `Q_Lab_tour_Still006_1.jpg` | https://blog.google/innovation-and-ai/technology/research/behind-the-scenes-google-quantum-ai-lab/ |
| `chip` | home, algorithm layer | `GoogleQuantumAI_WillowChip_Closeup04.jpg` | https://blog.google/innovation-and-ai/technology/research/quantum-echoes-willow-verifiable-quantum-advantage/ |
| `gold` | Technology, opening | `quantum-computers-and-accelerated-discovery_40645906341_o.jpg` | Graham Carlow for IBM, https://newsroom.ibm.com/media-quantum-innovation |
| `works` | Industries, opening: a power station on the river in Shanghai, at night | `shanghai-works.jpg`, by Ye Massa | https://unsplash.com/photos/lighted-city-buildings-during-nighttime-w_CEyM1mdDU (Unsplash License) |
| `racks` | Technology, compute layer; Products, Qira; home, card of the article on quantum, AI and HPC | `Ironwood_superpod.jpg` | https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/ironwood-google-tpu-things-to-know/ |
| `wire` | home, beside the company text: quantum computing | `QuantumComputer.png` | https://blog.google/innovation-and-ai/technology/research/quantum-hardware-verifiable-advantage/ |
| `board` | home, beside the company text: AI | `ironwood-hero.png` | the Ironwood article above |
| `row` | home, beside the company text: HPC | `ironwood-hero.png` | the Ironwood article above |
| `chips`, `hall` | the article on quantum, AI and HPC: AI and HPC | `ironwood-hero.png` | the Ironwood article above |
| `coils` | Company, opening | `L1001386.jpg` | https://blog.google/technology/ai/what-our-quantum-computing-milestone-means/ |
| `leads` | Careers, opening | `L1001386.jpg` | the same article |
| `plates` | the article on quantum, AI and HPC: quantum computing | `L1001386.jpg` | the same article |
| `signal` | Products, QASM Cloud | `L1001386.jpg` | the same article |
| `cables` | QASM Cloud, opening | `Q_Lab_tour_Still006_1.jpg` | the article of `lab` |
| `robot` | Products, opening: a laboratory in which a robot, led by AI, does the chemistry | `ai-powered-autonomous-labs-are-accelerating-discovery_50263104466_o.jpg` | IBM newsroom, https://newsroom.ibm.com/media-center |
| `skyline` | News, opening: Beijing's central business district at night | `beijing-night.jpg`, by Yuhan Wang | https://unsplash.com/photos/a-city-at-night-with-a-lot-of-tall-buildings-wTtUrr7PNoM (Unsplash License) |
| `core` | Qira, opening: a processor in its tray | `p10.jpg` | IBM newsroom |
| `vessel` | Contact, opening: a quantum computer at CES 2020 | `one.jpg` | IBM newsroom |

### Renderings

They are in `src/static/film/`: a still in three widths, a tall cut for phones, and a loop (`.mp4`) that begins on that still. `FILMS` in `lib.mjs` holds their captions. The scenes were built and lit in Blender, and in light simulations written for the two wafers, the reactor and the field of discs.

| Rendering | Where it is | What it shows | What its shape follows |
|---|---|---|---|
| `drug` | home, Industries: drug discovery | Abl kinase as ribbons with the drug imatinib | crystal structure [PDB 1OPJ](https://www.rcsb.org/structure/1OPJ) |
| `pocket` | the article on biopharmaceuticals | the same drug from close by | the same structure |
| `materials` | home, Industries: materials | a silicon wafer with chips on it | the colours follow from light bent by the fine lines of the chips; the chip pattern is made up |
| `euv` | home, Industries: EUV photoresists | one field of a wafer being exposed | real EUV light is invisible, the violet is chosen |
| `superconductors` | home, Industries: superconductors | a magnet floating above a cooled superconductor | the well-known experiment with liquid nitrogen |
| `protein` | Protein Design | the protein CD19 with the antibody fragment FMC63 | structure [PDB 7URV](https://www.rcsb.org/structure/7URV) |
| `growth` | no page any more (Growth Design until December 2026) | wafers on a glowing carrier under a gas shower head | the usual build of such reactors |
| `battery` | Battery Design | cells, and one winding opened | the layers of a lithium-ion cell: copper, graphite, separator, aluminum |
| `hub` | Material Hub | sample vials with fluorescent solutions | crimped glass vials as laboratories use them |
| `crystal` | Qiankun Model | the lattice of strontium titanate as a glass and brass model | the cubic perovskite structure of SrTiO₃ |
| `embedding` | Technology: quantum embedding | 100 × 100 discs turning in rings, exactly 20 of them orange; the camera starts on the twenty and pulls back until all ten thousand are in view. `embedding-rest` is the still for less motion | a disc in a ring with two bridges, after the concentric transmon qubit ([arXiv 1509.08014](https://arxiv.org/abs/1509.08014)); the waves are a solution of Schrödinger's equation on 100 × 100 places; the turning and the light are staged |
| `protein-film` | Protein Design, opening | a journey into the pocket of Abl kinase, past thousands of copies with other candidates | PDB 1OPJ, computed shapes of 20 approved drugs; the field and the landscape are artistic |
| `battery-film` | Battery Design, opening | a journey from the cells to the crystal and through the candidates | cell, layers, particle sizes and crystal spacing of NMC811; the landscape is a picture of a search |
| `growth-film` | Growth Design, opening | a crystal one atom thick grows on hot metal, lifts off and joins a stack | the lattices of boron nitride, graphene and molybdenum disulfide have their real proportions; growth, colors and scale are staged |
| `superconductors-film` | High-temperature superconductor design, opening | from the floating magnet into the crystal and back | YBa₂Cu₃O₇, COD 1000030; the samples rest on Ginzburg-Landau simulations; the electrons and the order of the samples are staged |
| `library-film` | Material Hub, opening | from a glowing vial into its molecule and through a round library of thousands | calculated shapes of real compounds, electron clouds of coumarin 1 and DCM; library, flight and colors are staged |
| `reactor-film` | Growth Design, before the reactor simulation | through a reactor with its gas, and past 3,072 settings of it | every gas flow is solved with a simplified model; the machine is an own design |

`library-calm`, `protein-calm`, `growth-calm` and `battery-calm` stand on Products: a second or two of the same films, there and back in 12 seconds, easing at both ends.

`library-film` was made at the slower pace, at 30 frames a second. `growth-film` and `growth-calm` were made for 24 frames a second and take 27 and 12 seconds. The other four journeys are 1920 x 1080 and take 30 to 33 seconds: every frame that was rendered (24 to 26 seconds at 30 a second) is shown at 24 a second, so nothing in between is invented. They stand in the openings; `reactor-film` stands further down on Growth Design (`journey()` in `lib.mjs`). A journey without a tall cut stays a picture on phones.

The page's navy, `#0b1527`, is graded into every still and loop, so that none of them shows an edge. If the background colour changes, they have to be graded again from the masters, which, like the scenes, are too large for this repository.

Loops play only while they are on the screen, have a button that stops them, and stay still pictures where less motion or less data is asked for.

### Drawings

The molecule, the crystals, the circuit, the charts and the office map are drawings made from numbers. The molecule is drawn live from the calculation in `calc/`, each crystal from its own lattice.
