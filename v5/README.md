# Architect Academy V5

Open the [V5 home](https://jugesh.github.io/architectacademy/v5/), the [reading path and diagnostic](https://jugesh.github.io/architectacademy/v5/start.html), or the [print edition](https://jugesh.github.io/architectacademy/v5/book.html). Individual chapters and cheat sheets also print on their own.

V5 carries forward all 19 core V4 lessons and seven study guides. The V5 content modules supply the reading route, diagnostics, new chapter diagrams, self-guided exercises, mock interviews, incident evidence packet, delivery cases, and worksheets. The full print edition includes cross-references and chapter-end answer keys. On screen, questions use native answer disclosures.

## Build and check

From the repository root, using Node 22 or later:

```sh
node v4/build-lessons.mjs
node v5/build.mjs
node v5/build.mjs --check
python -m http.server 8000
```

Open `http://localhost:8000/v5/`. The chapter pages and book also open directly as files. Library full-text search uses the static search index served over HTTP.

Edit `v5/content/`, `v5/build.mjs`, `v5/edition.css`, or `v5/study.js`. Edit the corresponding V4 source for inherited material. Regenerate and commit the V5 HTML, stylesheet, and search index because GitHub Pages serves the checked-in files. The V5 builder checks for duplicate IDs, missing chapters, and broken local links and fragments. The reproducibility check compares all generated output.

## Print

Open `book.html` for the full edition, or the required chapter or standalone worksheet. Choose Print / PDF and A4 paper. The print rules keep the reading path visible and move practice answers to the chapter’s answer key. Standalone worksheets give you a worked example and writing space on the same sheet.
