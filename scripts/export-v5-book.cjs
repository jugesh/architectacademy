const { spawnSync } = require('node:child_process');
const { mkdtemp, rm, mkdir } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { dirname, join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('@playwright/test');

const root = resolve(__dirname, '..');
const output = resolve(process.argv[2] ?? join(root, 'v5', 'architect-academy-v5.pdf'));
const publicBook = 'https://jugesh.github.io/architectacademy/v5/book.html';

function pdfMetadata(command, file, input, ...args) {
  const python = process.env.V5_PDF_PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3');
  const result = spawnSync(python, [join(__dirname, 'v5_pdf_navigation.py'), command, file, ...args], {
    input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(result.stderr.trim() || 'PDF verification did not complete.');
  return JSON.parse(result.stdout);
}

async function exportBook() {
  const folder = await mkdtemp(join(tmpdir(), 'architect-academy-v5-'));
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
    await page.emulateMedia({ media: 'print' });
    await page.goto(pathToFileURL(join(root, 'v5', 'book.html')).href);
    await page.evaluate(() => document.fonts.ready);
    const { targets, bookmarks } = await page.evaluate(site => {
      const main = document.querySelector('main');
      const bookmarks = [{ title: 'Contents', page: 1 }, ...Array.from(
        main.querySelectorAll('.book-contents a[href^="#"]'),
        link => ({ title: link.textContent.trim(), target: link.hash.slice(1) }),
      )];
      const targets = new Set();
      for (const link of main.querySelectorAll('a[href]')) {
        const href = link.getAttribute('href');
        if (!href.startsWith('#')) {
          link.href = new URL(href, site).href;
          continue;
        }
        if (!link.getClientRects().length) continue;
        const target = href.slice(1);
        if (!document.getElementById(target)?.getClientRects().length) {
          throw Error('Hidden or missing print destination: ' + href);
        }
        const label = document.createElement('span');
        label.className = 'page-reference';
        label.dataset.pageTarget = target;
        label.textContent = link.classList.contains('topic-location') ? '000' : 'p. 000';
        link.append(label);
        targets.add(target);
      }
      document.documentElement.classList.add('paged-book');
      return { targets: [...targets], bookmarks };
    }, publicBook);

    const draft = join(folder, 'draft.pdf');
    const numbered = join(folder, 'numbered.pdf');
    const settings = { preferCSSPageSize: true, printBackground: true, tagged: true };
    await page.pdf({ ...settings, path: draft });
    let pages = pdfMetadata('pages', draft, targets);
    await mkdir(dirname(output), { recursive: true });
    for (let attempt = 0; attempt < 3; attempt++) {
      const visible = await page.evaluate(numbers => {
        for (const label of document.querySelectorAll('[data-page-target]')) {
          const link = label.parentElement;
          const isIndex = link.classList.contains('topic-location');
          label.textContent = (isIndex ? '' : 'p. ') + numbers[label.dataset.pageTarget];
        }
        for (const entry of document.querySelectorAll('.topic-locations')) {
          const links = [...entry.querySelectorAll('.topic-location')]
            .map(link => ({ link, number: Number(link.querySelector('.page-reference').textContent) }))
            .sort((first, second) => first.number - second.number);
          entry.replaceChildren();
          let previous;
          for (const { link, number } of links) {
            link.hidden = number === previous;
            if (!link.hidden && previous !== undefined) entry.append(', ');
            entry.append(link);
            previous = number;
          }
        }
        return [...new Set(Array.from(document.querySelectorAll('[data-page-target]'))
          .filter(label => label.getClientRects().length).map(label => label.dataset.pageTarget))];
      }, pages);
      await page.pdf({ ...settings, path: numbered });
      const checked = pdfMetadata('pages', numbered, visible);
      if (visible.every(id => pages[id] === checked[id])) {
        const report = pdfMetadata('finish', numbered, { pages: checked, bookmarks }, output);
        console.log(`Verified ${report.pages} A4 pages, ${report.bookmarks} bookmarks, and ${report.links} internal links in ${output}`);
        return;
      }
      pages = { ...pages, ...checked };
    }
    throw Error('Printed page references did not settle after three exports.');
  } finally {
    try {
      await browser?.close();
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }
}

exportBook().catch(error => { console.error(error); process.exitCode = 1; });
