(() => {
  'use strict';

  document.documentElement.classList.add('js');
  document.querySelector('[data-print]')?.addEventListener('click', () => window.print());

  for (const tabs of document.querySelectorAll('.tabs')) {
    const group = tabs.closest('.chapter-section');
    const buttons = [...tabs.querySelectorAll('[data-tab]')];
    if (!group || !buttons.length) continue;
    const panels = new Map(buttons.map(button => [button, document.getElementById(button.dataset.tab)]));
    if ([...panels.values()].some(panel => !panel || !group.contains(panel))) continue;
    const select = current => {
      for (const [button, panel] of panels) {
        button.setAttribute('aria-selected', String(button === current));
        panel.classList.toggle('show', button === current);
      }
    };
    buttons.forEach(button => button.addEventListener('click', () => select(button)));
    select(buttons.find(button => button.getAttribute('aria-selected') === 'true') || buttons[0]);
    group.classList.add('has-tabs');
  }

  const search = document.querySelector('[data-search]');
  if (!search || !['http:', 'https:'].includes(location.protocol)) return;
  search.hidden = false;
  const input = search.querySelector('input');
  const status = search.querySelector('[role="status"]');
  const results = search.querySelector('ol');
  const normalize = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  let revision = 0;
  let index;
  status.textContent = 'Search full lesson text and practice sections.';
  input.addEventListener('input', async () => {
    const query = normalize(input.value.trim());
    const current = ++revision;
    results.replaceChildren();
    status.textContent = query ? 'Searching.' : 'Search full lesson text and practice sections.';
    if (!query) return;
    index ||= fetch('search-index.json').then(response => {
      if (!response.ok) throw Error('Search unavailable.');
      return response.json();
    }).catch(error => {
      index = undefined;
      throw error;
    });
    try {
      const records = await index;
      if (revision !== current) return;
      const words = query.split(/\s+/);
      const matches = records.flatMap(record => {
        const title = normalize(record.title);
        const heading = normalize(record.heading);
        const text = normalize(record.text);
        if (!words.every(word => title.includes(word) || heading.includes(word) || text.includes(word))) return [];
        const rank = words.reduce((score, word) => score + 4 * title.includes(word) + 6 * heading.includes(word) + text.includes(word), 0);
        return [{ record, rank, text }];
      }).sort((a, b) => b.rank - a.rank);
      status.textContent = matches.length ? String(matches.length) + ' matching sections.' : 'No matching sections.';
      for (const {record, text} of matches.slice(0,10)) {
        const row = document.createElement('li');
        const link = document.createElement('a');
        const excerpt = document.createElement('p');
        const offset = Math.max(0,text.indexOf(words[0]) - 45);
        link.href = record.url;
        link.textContent = record.title + ' · ' + record.heading;
        excerpt.textContent = (offset ? '…' : '') + record.text.slice(offset,offset + 185) + (record.text.length > offset + 185 ? '…' : '');
        row.append(link,excerpt);
        results.append(row);
      }
    } catch {
      if (revision === current) status.textContent = 'Search could not load. The lesson links below are available.';
    }
  });
})();
