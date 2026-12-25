# The QASM lab

A quantum circuit laboratory that runs in the visitor's browser: a circuit in words (OpenQASM 2.0), as a drawing, and in numbers, all three always the same circuit. It is finished but not on the site at present. The site's own build does not look into this folder.

`node lab/build.mjs qasm-lab.html` packs it into one file that opens by double-click. `?en` opens it in English, `?circuit=bell`, `qaoa`, `vqe` or `trotter` with one of the four circuits.

## What it does

- Up to 16 qubits, a palette of 26 gates and the barrier, and gate definitions of one's own in the text. Gates are moved, pulled to other qubits, given angles and taken out by mouse, touch or keyboard; the text changes in the same place and keeps its comments.
- The orange line stands at one moment of the circuit, and everything shows the state at that moment. It can be moved or played; a gate it stands in has been applied in part, so the state turns smoothly.
- The large ket shows every amplitude: the area of a disc is the probability, the direction of its bright half is the phase. Pointing at a disc, a wire or a measured result gives its numbers.
- `sample` draws shots and sets them beside the exact probability. `expectation` takes a Hamiltonian and named parameters as JSON and draws the energy over a parameter.
- Mistakes in the text are named with their line, and the last valid circuit stays in view.
- Nothing is sent anywhere. Sending a task to the cloud and the list of tasks belong to the platform and need its login, so they are not part of the lab.

## Where the contents come from

- The features, the gate palette, the names on the screen and the messages follow the QASM lab of fieldquantum.tech. `src/words.mjs` holds all of them in both languages.
- `src/examples.mjs` holds the circuits. Bell is the one the original opens with. MaxCut with QAOA, the ground state of H₂ with VQE and the Trotter evolution of an Ising chain are tasks the original site names as examples for Qira.
- The Hamiltonian of H₂ comes from `calc/h2.py` (PySCF: H₂ at 0.74 Å, STO-3G, Jordan-Wigner), the QAOA angles from `calc/qaoa.py`.

## Files

| | |
|---|---|
| `src/state.mjs` | the state vector: gates (also in part), probabilities, expectation values, shots |
| `src/qasm.mjs` | reads OpenQASM 2.0, puts gates into columns, and makes each change to the drawing a change to the text |
| `src/glyphs.mjs`, `src/field.mjs` | draw the gates and the large ket |
| `src/lab.mjs` | the lab itself: `mount(element, { lang, example, css })` |
| `lab.css`, `faces.css`, `page.css` | the lab, its typefaces, and the page it stands on when it is alone |
| `fonts.py` | cuts the site's typefaces down to what the lab shows; run it again after adding Chinese characters |

## Tests

- `node lab/tests/test.mjs` checks the simulator, the text changes (7,200 at random), the messages and the four circuits.
- `node lab/tests/browser.mjs qasm-lab.html` uses the one-file version by mouse, touch and keyboard, in both languages and at 14 sizes. Set `PW` to a playwright-core path and `CHROME` to a browser.
- `node lab/tests/cases.mjs > cases.json && python lab/tests/against_qiskit.py cases.json` compares 400 random circuits with Qiskit. The largest difference in an amplitude is below 2 × 10⁻¹⁵.

## Putting it on the site

Three changes to `build.mjs` in the main folder:

1. At the top:

   ```js
   import { files } from './lab/build.mjs';
   ```

2. After the line that copies `style.css`, `lenis.js`, `drawings.js` and `site.js`:

   ```js
   for (const [name, data] of Object.entries(files())) fs.writeFileSync('dist/assets/' + name, data);
   ```

3. In the head of every page, after the script tag of `site.js`, so that only pages with a lab load it:

   ```js
   ${o.main.includes('data-lab') ? `<link rel="stylesheet" href="${up}assets/lab.css"><script src="${up}assets/lab.js" defer></script>` : ''}
   ```

Then put this line wherever the lab should appear, for example before `<section class="sec" id="products">` on the home page, or after the opening of the QASM Cloud page:

```html
<section class="sec tight" style="padding-inline:var(--m)" data-lab></section>
```

`data-lab="vqe"` starts with another circuit. What stands between the tags is shown only where JavaScript is off. The lab takes the language of the page and starts to play when it comes into view. It lives in a shadow tree, so the styles of the site and of the lab do not touch each other; only the colours, the brackets and the margin are shared. `tools/bundle.mjs` does not carry it into `preview.html`.
