import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lessons, groups, sessions, diagnostic, enhancements } from './content/learning.mjs';
import { practice } from './content/architecture.mjs';
import { starter, capacity, rubric, mocks, incident, design } from './content/workbook.mjs';
import { sheets } from './content/cheatsheets.mjs';
import { topicIndex } from './content/topic-index.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const check = process.argv.includes('--check');
const outputs = new Map();
const library = new Map(lessons);
const pages = [
  ['start', 'Reading path & diagnostic'],
  ['workbook', 'System design workbook'],
  ['architecture-practice', 'Architecture in Practice'],
  ['cheat-sheets', 'Printable cheat sheets'],
];
const titles = new Map([...lessons, ...pages]);
const masterOrder = ['start','networking','index','security','databases','caching','scalability','capacity-cost',
  'messaging','consistency','replication-partitioning','rate-limiting','microservices','reliability','observability',
  'deployment-runtime','disaster-recovery','search-pipelines','bdd','tdd','java-spring-internals',
  'migration-modernization','decision-guides','failure-case-studies','design-practice','interview-workbook',
  'revision-toolkit','workbook','architecture-practice','cheat-sheets'];
const primaryUrl = 'https://jugesh.github.io/architectacademy/v5/';
const hrefTo = (slug, anchor = '') => (slug === 'index' ? 'api-design' : slug) + '.html' + (anchor ? '#' + anchor : '');
const toChapter = target => hrefTo(...target.split('#'));
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const plain = html => html.replace(/<[^>]*>/g,' ').replace(/&(#\d+|amp|lt|gt|quot|apos|nbsp);/g, (_, key) => (
  key.startsWith('#') ? String.fromCodePoint(Number(key.slice(1))) : {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[key]
)).replace(/\s+/g,' ').trim();

function table(headers, rows) {
  return `<div class="table-wrap" tabindex="0"><table><thead><tr>${headers.map(h => `<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(([first,...rest]) => `<tr><th scope="row">${escape(first)}</th>${rest.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function list(items, tag = 'ul') {
  return `<${tag}>${items.map(item => `<li>${escape(item)}</li>`).join('')}</${tag}>`;
}

function figure(data) {
  if (!data) return '';
  const lanes = data.lanes.map(([label,...steps]) => `<div class="lane"><strong>${escape(label)}</strong><ol>${steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol></div>`);
  return `<figure class="study-figure"><figcaption>${escape(data.title)}</figcaption>${lanes.join('')}<p>${escape(data.caption)}</p></figure>`;
}

const diagramByCore = {
  'scale-transition':{title:'Check the pressure before adding replicas',lanes:[
    ['Demand','Traffic grows','Waiting rises','Check shared bottleneck'],
    ['Capacity change','Add measured headroom','Test a cold path','Test with a zone unavailable'],
  ],caption:'Extra application replicas may increase load on a constrained store. Compare useful completions with resource saturation.'},
  'recovery-gate':{title:'A cluster can be available before business service is safe',lanes:[
    ['Restore','Load baseline','Apply recoverable changes','Check restored position'],
    ['Reconcile','Find external effects','Rebuild pending work','Verify customer journeys'],
  ],caption:'Use observed data loss and usable service time as evidence for the recovery objectives.'},
  'copy-failover':{title:'Replica promotion moves authority',lanes:[
    ['Primary','Commits write','Records acknowledgement','Old writer is fenced'],
    ['Candidate','Replays state','Proves eligible position','Serves new writes'],
  ],caption:'Use the declared durability policy to judge what acknowledged facts can survive failover.'},
  'delivery-path':{title:'Derived views follow authoritative commits',lanes:[
    ['Authority','Commit order change','Record change identity','Continue serving canonical reads'],
    ['Projection','Read the change stream','Apply by identity and version','Rebuild from baseline + tail'],
  ],caption:'Define the handoff point, replay scope and staleness contract before relying on the projection.'},
};

const extraCoreFigures = {
  scalability: diagramByCore['scale-transition'], 'disaster-recovery': diagramByCore['recovery-gate'],
  'replication-partitioning': diagramByCore['copy-failover'], 'search-pipelines': diagramByCore['delivery-path'],
};

function challenge(title, prompt, blocks = '') {
  return `<aside class="challenge"><h3>${escape(title)}</h3><p>${escape(prompt)}</p>${blocks}</aside>`;
}

const writingSpace = `<div class="writing-lines print-only" aria-hidden="true"><i></i><i></i></div>`;

function createChapter(slug, title, intro, kind = 'Chapter') {
  return { slug, title, intro, kind, sections: [], answers: [] };
}

function addSection(chapter, id, title, html, options = {}) {
  chapter.sections.push({ id, title, html, ...options });
}

function answer(chapter, question, content, label = 'Check your answer') {
  const number = chapter.answers.length + 1;
  chapter.answers.push({ number, question, content });
  return `<details class="screen-answer"><summary>${escape(label)}</summary><div>${content}</div></details><a class="print-only answer-ref" href="#answer-${number}">Answer ${number} in this chapter’s answer key</a>`;
}

function existingAnswer(chapter, markup) {
  return markup.replace(/<details class="qa"(?:[^>]*?)><summary>([\s\S]*?)<\/summary>\s*<div class="answer">([\s\S]*?)<\/div>\s*<\/details>/g,
    (_, question, content) => {
      const title = plain(question.replace(/<span class="level[^"]*">[\s\S]*?<\/span>/g, ''));
      const number = chapter.answers.length + 1;
      chapter.answers.push({ number, question:title, content: content.startsWith('<p>') ? content : `<div>${content}</div>` });
      return `<div class="legacy-question"><details class="screen-answer"><summary>${question}</summary><div>${content}</div></details><div class="print-only"><p><strong>${escape(title)}</strong></p><a class="answer-ref" href="#answer-${number}">Answer ${number} in this chapter’s answer key</a></div></div>`;
    });
}

function rewriteHtmlLinks(html, rewrite) {
  return html.replace(/\b(href|src)="([^"]+)"/g, (_, attribute, url) => `${attribute}="${rewrite(url, attribute)}"`);
}

function convertV4Link(target, attribute) {
  const match = target.match(/^(?:\.\/)?([a-z\d-]+)\.html(#[^?]*)?$/);
  if (attribute === 'href' && match && library.has(match[1])) {
    return hrefTo(match[1]) + (match[2] || '');
  }
  if (target === 'lessons.html') return 'lessons.html';
  if (/^examples\//.test(target)) return '../v4/' + target;
  return target;
}

const chapters = new Map();
for (const [slug,title] of lessons) {
  const file = readFileSync(join(root,'..','v4',slug + '.html'), 'utf8').replace(/\r\n/g,'\n');
  const main = file.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  if (!main) throw Error('Missing source main for ' + slug);
  const lede = plain(main.match(/<p class="lede">([\s\S]*?)<\/p>/)?.[1] || '');
  const chapter = createChapter(slug, title, lede);
  chapter.context = rewriteHtmlLinks(main.match(/<div class="definition">[\s\S]*?<\/div>/)?.[0] || '', convertV4Link);
  const guidance = enhancements[slug];
  if (guidance) {
    const available = new Map([...main.matchAll(/<section id="([^"]+)">[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(([,id,heading]) => [id,plain(heading).replace(/^\d+\.\s*/, '')]));
    const pathList = ids => ids.map(id => {
      const heading = available.get(id);
      if (!heading) throw Error(`Unknown reading target ${slug}#${id}`);
      return `<li><a href="#${id}">${escape(heading)}</a></li>`;
    }).join('');
    addSection(chapter,'reading-notes','Read in two passes',`<div class="passes"><div><h3>First pass</h3><ol>${pathList(guidance.first)}</ol></div><div><h3>Second pass</h3><ol>${pathList(guidance.deep)}</ol></div></div>${figure(guidance.figure)}${challenge('Stop and explain',guidance.checkpoint)}`);
  } else if (extraCoreFigures[slug]) {
    addSection(chapter,'visual-summary','Follow the mechanism',figure(extraCoreFigures[slug]));
  }
  for (const [,id,heading,body] of main.matchAll(/<section id="([^"]+)">[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g)) {
    let legacy = rewriteHtmlLinks(body,convertV4Link);
    if (slug === 'revision-toolkit' && id === 'problem') {
      legacy = legacy.replace(/The checklist below is browser-local,[^<]*\./,'Use the diagnostic and write the next section you need to review.')
        .replace(/<div id="review-status"[\s\S]*?<\/button>/, '<p><a href="start.html#diagnostic">Try the diagnostic and find the section to revisit</a></p>');
    }
    if (slug === 'revision-toolkit' && id === 'glossary') {
      legacy = legacy.replace(/<label for="glossary-filter">[\s\S]*?(?=<div id="glossary-entries">)/,'');
    }
    addSection(chapter,id,plain(heading).replace(/^\d+\.\s*/, ''),existingAnswer(chapter,legacy));
  }
  if (guidance?.experiment) {
    const e = guidance.experiment;
    addSection(chapter,e.id,e.title,`<p class="duration">${escape(e.time)}</p>${list(e.steps,'ol')}${challenge('Record the evidence',e.evidence)}${writingSpace}${answer(chapter,e.title,`<p>${escape(e.solution)}</p>`)}`);
  }
  chapter.related = rewriteHtmlLinks(main.match(/<aside class="related-reading"[\s\S]*?<\/aside>/)?.[0] || '',convertV4Link);
  chapters.set(slug,chapter);
}

const start = createChapter('start','Reading path & diagnostic','Study in sessions of 40–60 minutes. Keep a sketch or a decision from each session so the next lesson can change it.','Start here');
addSection(start,'diagnostic','Find the section you need',`<p>Explain each scenario aloud or on paper before checking the answer. If a distinction is unclear, follow the named section and retry the prompt.</p>${diagnostic.map((item,index) => `<div class="diagnostic-card" id="diagnostic-${item.id}"><h3>${index + 1}. ${escape(item.title)}</h3><p>${escape(item.prompt)}</p>${writingSpace}${answer(start,item.title,`<p>${escape(item.answer)}</p><ul>${item.repair.map(([url,label]) => `<li><a href="${toChapter(url)}">${escape(label)}</a></li>`).join('')}</ul>`)}</div>`).join('')}`);
addSection(start,'sessions','Six sessions for a first pass',`<p>Begin with session one or start where the diagnostic points you. Save deeper implementation sections for a second pass.</p><ol class="session-list">${sessions.map(s => `<li><div><h3>${escape(s.title)}</h3><p class="duration">${s.minutes} minutes</p></div><ul>${s.read.map(([url,label]) => `<li><a href="${toChapter(url)}">${escape(label)}</a></li>`).join('')}</ul><p><strong>Bring forward</strong> ${escape(s.outcome)}</p></li>`).join('')}</ol>`);
addSection(start,'self-study','Experiment in a system you already know',`<p>Use paper to trace durable states or a development environment to compare expected and observed behavior. Start each exercise with a prediction. Record the evidence, a competing explanation, and one changed assumption. Revisit it a day later and explain the result without reading your notes.</p><ul>${['index','databases','messaging','reliability'].map(slug => `<li><a href="${hrefTo(slug,enhancements[slug].experiment.id)}">${escape(enhancements[slug].experiment.title)}</a></li>`).join('')}</ul>`);
chapters.set(start.slug,start);

const workbook = createChapter('workbook','System design workbook','Sketch, estimate, defend and revise. Use the original cases after you commit to a first answer.','Practice');
addSection(workbook,starter.id,starter.title,`<p class="duration">${starter.time}</p><p>${escape(starter.brief)}</p>${list(starter.tasks,'ol')}${writingSpace}${answer(workbook,starter.title,`<p>${escape(starter.answer)}</p>`,'Read the worked discussion')}`);
addSection(workbook,capacity.id,capacity.title,`<p>${escape(capacity.intro)}</p>${table(['Stage','Given','Your output'],capacity.rows)}${writingSpace}${answer(workbook,capacity.title,`<p>${escape(capacity.answer)}</p>`,'Read the calculations and decisions')}`);
addSection(workbook,'mock-rubric','How to attempt and score a mock',`<p>Spend about 5 minutes on questions, 8 on workloads and the contract, 12 on the design, 10 on failure or changed constraints, and 5 on the trade-off summary. Ask a partner to reveal follow-ups one at a time or read one only after completing the baseline.</p>${table(['Skill','2 points','3 points'],rubric)}<p>Score 0 if the skill is absent and 1 for a plausible first step. Score up to 12. Identify the weakest skill and repeat it with different constraints before trying another mock.</p>`);
for (const mock of mocks) {
  addSection(workbook,mock.id,mock.title,`<p class="duration">${mock.time}</p><p>${escape(mock.brief)}</p>${list(mock.tasks,'ol')}${writingSpace}<details class="screen-followup"><summary>Reveal interviewer follow-ups</summary>${list(mock.followups,'ol')}</details><div class="print-only"><h3>Follow-ups after the first design</h3>${list(mock.followups,'ol')}</div>${answer(workbook,mock.title,`${figure(mock.diagram)}<p>${escape(mock.answer)}</p>`,'Read the worked design')}`);
}
addSection(workbook,incident.id,incident.title,`<p class="duration">${incident.time}</p><p>${escape(incident.brief)}</p>${incident.reveals.map(([title,data,prompt], i) => `<div class="evidence-stage"><details class="screen-followup"${i === 0 ? ' open' : ''}><summary>${escape(title)}</summary><p>${escape(data)}</p><p><strong>Your decision</strong> ${escape(prompt)}</p></details><div class="print-only"><h3>${escape(title)}</h3><p>${escape(data)}</p><p><strong>Your decision</strong> ${escape(prompt)}</p>${writingSpace}</div></div>`).join('')}${answer(workbook,incident.title,`<p>${escape(incident.answer)}</p>`,'Read the investigation outcome')}`);
for (const exercise of design) {
  addSection(workbook,exercise.id,exercise.title,`<p>${escape(exercise.intro)}</p>${figure(exercise.diagram)}${list(exercise.steps,'ol')}${writingSpace}${answer(workbook,exercise.title,`<p>${escape(exercise.answer)}</p>`)}`);
}
chapters.set(workbook.slug,workbook);

const deliveryChapter = createChapter('architecture-practice','Architecture in Practice','Build a new product and modernize an existing one with the team, time and operational support actually available.','Architect practice');
const matrixHeaders = {
  evolution:['Design','When it earns its place','New risks','Evidence'],
  modernization:['Option','When to choose it','Cost or risk','Proof needed'],
  teams:['Team','First move','Working agreement','Evidence'],
  'decision-rhythm':['Situation','Next action','Record','Question'],
};
for (const scenario of practice) {
  const choices = scenario.decisions?.map(([heading,body]) => `<div><h3>${escape(heading)}</h3><p>${escape(body)}</p></div>`).join('') || '';
  const matrix = scenario.matrix ? table(matrixHeaders[scenario.id],scenario.matrix) : '';
  addSection(deliveryChapter,scenario.id,scenario.title,`<p>${escape(scenario.intro)}</p>${figure(scenario.diagram)}${choices}${matrix}${challenge('Write a decision',scenario.exercise)}${writingSpace}${answer(deliveryChapter,scenario.title,`<p>${escape(scenario.answer)}</p>`,'Compare your decision')}`);
}
addSection(deliveryChapter,'project-story','Defend one decision from your own work',`<p>Choose a real design or modernization that you helped deliver. Use information you can share. Write a two-minute account and a one-page decision record.</p>${list([
  'State the situation and your authority. Describe the user outcome, a time or team constraint, and the decision you owned.',
  'Compare two realistic options and name the evidence that moved the decision. Explain the downside you accepted and who agreed to it.',
  'Describe rollout, support ownership and the outcome. Give a metric or observed fact. Say what new evidence would make you change the decision.',
],'ol')}${writingSpace}<p>Rehearse one follow-up. Ask a peer what they would have done differently or how the plan changes if team capacity is cut in half.</p><p><a href="cheat-sheets.html#sponsor">Use the sponsor decision cheat sheet</a></p>`);
chapters.set(deliveryChapter.slug,deliveryChapter);

const cheat = createChapter('cheat-sheets','Printable cheat sheets','Use the filled-in side as a reference and the blank side for your own project. Each sheet has its own print view.','Field guide');
for (const sheet of sheets) {
  const evidenceTable = sheet.table ? table(['Signal','Establishes','Still to prove','What to inspect'],sheet.table) : '';
  const filled = `<div class="sheet-example"><h3>Filled-in example</h3><dl>${sheet.fields.map((field,i) => `<dt>${escape(field)}</dt><dd>${escape(sheet.example[i])}</dd>`).join('')}</dl></div>`;
  const blank = `<div class="sheet-blank"><h3>Your project</h3><dl>${sheet.fields.map(field => `<dt>${escape(field)}</dt><dd><span aria-hidden="true"></span></dd>`).join('')}</dl></div>`;
  addSection(cheat,sheet.id,sheet.title,`<p class="screen-only"><a href="sheet-${sheet.id}.html">Open this sheet on its own</a></p>${list(sheet.checks)}${evidenceTable}<div class="sheet-layout">${filled}${blank}</div>`,{className:'sheet'});
}
chapters.set(cheat.slug,cheat);

if (masterOrder.length !== chapters.size || new Set(masterOrder).size !== chapters.size || masterOrder.some(slug => !chapters.has(slug))) {
  throw Error('The print contents must include every chapter once.');
}

const bookTargets = new Map(masterOrder.map(slug => [hrefTo(slug), slug]));
const downloadableBook = 'architect-academy-v5.pdf';
function toBook(html, slug) {
  const localIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id]) => id));
  return rewriteHtmlLinks(html.replace(/\bid="([^"]+)"/g, (_, id) => `id="${slug}--${id}"`).replace(/\bdata-tab="([^"]+)"/g, (_,id) => `data-tab="${slug}--${id}"`), (target, attribute) => {
    if (attribute !== 'href') return target;
    if (target.startsWith('#') && localIds.has(target.slice(1))) return '#' + slug + '--' + target.slice(1);
    const [file,anchor] = target.split('#');
    const chapter = bookTargets.get(file);
    return chapter ? '#' + (anchor ? chapter + '--' + anchor : 'chapter-' + chapter) : target;
  });
}

function chapterBody(chapter, book = false, selectedSection = null) {
  const sections = selectedSection ? chapter.sections.filter(s => s.id === selectedSection) : chapter.sections;
  const title = selectedSection ? sections[0].title : chapter.title;
  const chapterMap = sections.length > 1 ? `<nav class="chapter-map" aria-label="Sections in ${escape(chapter.title)}"><h2>In this chapter</h2><ul>${sections.map(s => `<li><a href="#${s.id}">${escape(s.title)}</a></li>`).join('')}</ul></nav>` : '';
  const kicker = book ? `Chapter ${masterOrder.indexOf(chapter.slug) + 1}` : chapter.kind;
  const body = `<header class="chapter-title"><p class="eyebrow">${escape(kicker)}</p><${book ? 'h2' : 'h1'}>${escape(title)}</${book ? 'h2' : 'h1'}><p class="lead">${escape(selectedSection ? 'Use the filled-in example, then write your own version.' : chapter.intro)}</p></header>${selectedSection ? '' : chapter.context || ''}${chapterMap}${sections.map(s => `<section id="${s.id}" class="chapter-section${s.className ? ' ' + s.className : ''}"><${book ? 'h3' : 'h2'}>${escape(s.title)}</${book ? 'h3' : 'h2'}>${s.html}</section>`).join('')}${chapter.answers.length ? `<section class="answer-key print-only" aria-label="Answer key"><h2>Answer key · ${escape(chapter.title)}</h2><ol>${chapter.answers.map(a => `<li id="answer-${a.number}"><h3>${escape(a.question)}</h3>${a.content}</li>`).join('')}</ol></section>` : ''}${selectedSection ? '' : chapter.related || ''}`;
  return `<article class="chapter${book ? ' book-chapter' : ''}"${book ? ` id="chapter-${chapter.slug}"` : ''}>${book ? toBook(body,chapter.slug) : body}</article>`;
}

const navLinks = [
  ['start.html','Start here'],['lessons.html','Lessons'],['workbook.html','Workbook'],
  ['architecture-practice.html','Architect practice'],['cheat-sheets.html','Cheat sheets'],['book.html','Print book'],
];

function shell(title, description, file, body, css) {
  const canonical = file === 'index.html' ? primaryUrl : primaryUrl + file;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} · Architect Academy V5</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${canonical}"><meta property="og:title" content="${escape(title)} · Architect Academy V5"><meta property="og:description" content="${escape(description)}"><link rel="stylesheet" href="${css}"><script src="study.js" defer></script></head>
<body><a class="skip" href="#main">Skip to content</a><header class="site-header"><div class="site-bar"><a class="site-brand" href="index.html">Architect Academy <span>V5</span></a><button type="button" class="print-button" data-print>Print / PDF</button></div><nav aria-label="Study tools">${navLinks.map(([url,label]) => `<a href="${url}"${file === url ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav></header>
<main id="main" class="main">${body}</main><footer class="site-footer"><span>Architect Academy V5</span><a href="../v4/lessons.html">V4 edition</a><a href="https://github.com/jugesh/architectacademy">Source on GitHub</a></footer></body></html>
`;
}

function createPage(file,title,description,body) {
  outputs.set(file,shell(title,description,file,body,'study.css'));
}

const homeTracks = [
  ['start.html','Start with a diagnosis','Find the first sections you need and follow six study sessions.'],
  ['lessons.html','Read the textbook','Browse the full system design curriculum and companion guides.'],
  ['workbook.html','Practice a design','Attempt timed mocks, a staged incident and short decision exercises.'],
  ['architecture-practice.html','Lead a project','Compare delivery choices under constraints on people, time and support.'],
  ['cheat-sheets.html','Use a cheat sheet','Print an example and a blank copy for your own project.'],
  ['book.html','Print the book','Read the full edition with a contents page and chapter-end answer keys.'],
];
const heroFigure = figure({title:'Study one decision through its consequences',lanes:[
  ['Understand','Trace a request','Name what must hold','Choose the simplest design'],
  ['Apply','Change one assumption','Observe what breaks','Defend the next decision'],
],caption:'Carry your sketch from the first session through storage, failure, rollout and interview practice.'});
createPage('index.html','System design and technical architecture','A print-friendly system design textbook, design interview workbook and guide to delivering architecture with a team.',`<header class="hero"><div><p class="eyebrow">Fifth edition</p><h1>System design and technical architecture</h1><p class="lead">Learn the mechanisms, practice design decisions, and deliver systems with the team and time you actually have.</p><div class="hero-actions"><a class="button" href="start.html#sessions">Start the reading path</a><a class="secondary-button" href="book.html">Open print edition</a></div></div>${heroFigure}</header><section class="home-paths" aria-label="Study sections">${homeTracks.map(([url,title,desc]) => `<article><h2><a href="${url}">${escape(title)}</a></h2><p>${escape(desc)}</p></article>`).join('')}</section>`);

const search = `<div class="search-box screen-only" data-search hidden><label for="library-search">Search lessons and sections</label><input id="library-search" type="search" autocomplete="off" maxlength="140" placeholder="Idempotency, replica, query plan"><p id="search-message" role="status"></p><ol id="search-results"></ol></div>`;
createPage('lessons.html','Lesson library','Browse all technical lessons, worked designs and companion guides.',`<header class="chapter-title"><p class="eyebrow">Textbook</p><h1>Lesson library</h1><p class="lead">Follow the <a href="start.html#sessions">six-session first pass</a> or jump to a section by subject.</p></header>${search}<div class="library-groups">${groups.map(([title,slugs]) => `<section><h2>${escape(title)}</h2><ul>${slugs.map(slug => `<li><a href="${hrefTo(slug)}">${escape(titles.get(slug))}</a></li>`).join('')}</ul></section>`).join('')}</div>`);

for (const [slug,chapter] of chapters) {
  createPage(hrefTo(slug),chapter.title,chapter.intro,chapterBody(chapter));
}
for (const sheet of sheets) {
  createPage(`sheet-${sheet.id}.html`,sheet.title,'A printable architecture cheat sheet with an example and a blank worksheet.',chapterBody(cheat,false,sheet.id));
}

const topicGroups = new Map();
for (const [term, targets] of [...topicIndex].sort(([a],[b]) => a.localeCompare(b, 'en'))) {
  const letter = term[0].toUpperCase();
  if (!topicGroups.has(letter)) topicGroups.set(letter, []);
  const links = targets.map(target => {
    const [slug, anchor] = target.split('#');
    const section = chapters.get(slug)?.sections.find(s => s.id === anchor);
    if (!section) throw Error('Missing topic index target ' + target);
    return `<a class="topic-location" href="#${slug}--${anchor}"><span class="topic-section-label">${escape(titles.get(slug))} · ${escape(section.title)}</span></a>`;
  });
  topicGroups.get(letter).push(`<li><strong>${escape(term)}</strong><span class="topic-locations">${links.join('')}</span></li>`);
}

const contents = `<section id="book-contents" class="book-contents"><h2>Contents</h2><p>Start with the six-session reading path or look up a concept in the topic index.</p><ol>${masterOrder.map(slug => `<li><a href="#chapter-${slug}">${escape(titles.get(slug))}</a></li>`).join('')}</ol><p class="index-entry"><a href="#topic-index">Alphabetical topic index</a></p></section>`;
const index = `<section id="topic-index" class="topic-index"><h2>Alphabetical topic index</h2><p>Each entry leads to the sections that explain or apply the topic.</p><div class="topic-columns">${[...topicGroups].map(([letter,entries]) => `<section class="topic-group"><h3>${letter}</h3><ul>${entries.join('')}</ul></section>`).join('')}</div><p class="screen-only"><a href="#book-contents">Back to contents</a></p></section>`;
createPage('book.html','Print edition','One continuous print edition with a reading order, chapter cross-references, diagrams, answer keys and an alphabetical topic index.',`<header class="chapter-title book-cover"><p class="eyebrow">Architect Academy · Fifth edition</p><h1>System design and technical architecture</h1><p class="lead">Study notes, design exercises and architecture practice</p><div class="book-download screen-only"><a class="button" href="${downloadableBook}" download>Download the A4 PDF</a><p>Includes chapter bookmarks, page numbers and a topic index.</p></div></header>${contents}${masterOrder.map(slug => chapterBody(chapters.get(slug),true)).join('')}${index}`);

const oldCssFile = readFileSync(join(root,'..','v4','index.html'),'utf8').replace(/\r\n/g,'\n');
const originalCss = oldCssFile.match(/<style>([\s\S]*?)<\/style>/)?.[1].split('.lesson-breadcrumb{')[0];
if (!originalCss) throw Error('The V4 lesson stylesheet could not be located.');
outputs.set('study.css', originalCss.trim() + '\n' + readFileSync(join(root, 'edition.css'), 'utf8').replace(/\r\n/g,'\n'));

const searchIndex = masterOrder.flatMap(slug => {
  const chapter = chapters.get(slug);
  return chapter.sections.map(s => ({ title:chapter.title, heading:s.title, url:hrefTo(slug,s.id), text:plain(s.html) }));
});
outputs.set('search-index.json',JSON.stringify(searchIndex) + '\n');

function validate() {
  const ids = new Map();
  for (const [file, html] of outputs) {
    if (!file.endsWith('.html')) continue;
    const found = [...html.matchAll(/\bid="([^"]+)"/g)].map(([,id]) => id);
    if (new Set(found).size !== found.length) throw Error('Duplicate IDs in ' + file + ': ' + found.filter((id,i)=>found.indexOf(id) !== i).join(', '));
    ids.set(file,new Set(found));
  }
  const broken = [];
  for (const [file, html] of outputs) {
    if (!file.endsWith('.html')) continue;
    for (const [, url] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (/^(?:[a-z]+:|\/)/i.test(url)) continue;
      const [path,anchor] = url.split('#');
      const key = path || file;
      if (file === 'book.html' && url === downloadableBook) continue; // The Pages workflow builds this file.
      if (!existsSync(join(root,key)) && !outputs.has(key)) broken.push(`${file} → ${url}${anchor ? ' (file)' : ''}`);
      else if (anchor && ids.has(key) && !ids.get(key).has(anchor)) broken.push(`${file} → ${url} (fragment)`);
    }
  }
  if (broken.length) throw Error('Broken local links:\n' + [...new Set(broken)].join('\n'));
}
validate();
const stale = [];
for (const [file, content] of outputs) {
  const dest = join(root,file);
  if (check) {
    if (!existsSync(dest) || readFileSync(dest,'utf8').replace(/\r\n/g,'\n') !== content) stale.push(file);
  } else {
    writeFileSync(dest,content);
  }
}
if (stale.length) throw Error('Run node v5/build.mjs to update: ' + stale.join(', '));
console.log(`${check ? 'Verified' : 'Built'} ${chapters.size} V5 chapters and guides, ${sheets.length} printable cheat sheets and the complete print edition.`);
