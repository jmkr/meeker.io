const byId = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12Q12 -2 23 12Q12 26 1 12Z"/><circle cx="12" cy="12" r="3.5"/></svg>';

function archive() {
  const list = document.querySelector('.apps');
  const caption = document.createElement('p');
  caption.id = 'archive';
  caption.setAttribute('aria-live', 'polite');
  list.after(caption);
  const buttons = [];
  for (const img of list.querySelectorAll('img')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed','false');
    img.replaceWith(button);
    button.append(img);
    buttons.push(button);
    const select = () => {
      for (const b of buttons) b.setAttribute('aria-pressed', b === button);
      caption.textContent = img.alt;
    };
    button.addEventListener('click', select);
    button.addEventListener('focus', select);
    button.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') select(); });
  }
}

async function projects() {
  const list = byId('now');
  // The deployed HTML already contains the full list. Keep its links and focus
  // intact. A local server can still serve an unbuilt checkout directly.
  if (list.firstElementChild?.hasAttribute('data-model')) {
    return Array.from(list.children, row => {
      const link = row.querySelector('a');
      return {row, link, name:link.textContent, url:link.href, model:row.dataset.model};
    });
  }
  const stored = await fetch('projects.json').then(r => r.json());
  const items = [];
  for (const entry of stored) {
    if (!entry?.name || !/^https:\/\//.test(entry.url)) continue;
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = entry.url;
    link.textContent = entry.name;
    row.append(link);
    if (entry.blurb) {
      const note = document.createElement('p');
      note.textContent = entry.blurb;
      row.append(note);
    }
    items.push({ ...entry, row, link });
  }
  if (items.length) list.replaceChildren(...items.map(item => item.row));
  return items;
}

function mount(items, makeDisplay) {
  const bench = document.querySelector('.bench');
  const figure = byId('display');
  const canvas = byId('model');
  const open = byId('open');
  let current = -1, hoverTimer;
  function fallback() {
    figure.hidden = true;
    bench.classList.remove('enhanced');
    for (const item of items) {
      item.button?.remove();
      item.row.classList.remove('active');
    }
  }
  const stage = makeDisplay(canvas, reduced, fallback);
  function instructions() {
    byId('turn-help').textContent = reduced.matches ? 'Drag or tap to turn' : 'Drag to turn · Tap to play';
  }
  instructions();
  reduced.addEventListener('change', instructions);
  function select(index, reveal = false) {
    clearTimeout(hoverTimer);
    if (figure.hidden) return;
    if (index !== current) {
      current = (index + items.length) % items.length;
      const entry = items[current];
      items.forEach(({row,button}, i) => {
        row.classList.toggle('active', i === current);
        button.setAttribute('aria-pressed', i === current);
      });
      open.href = entry.url;
      open.textContent = 'Open ' + entry.name;
      canvas.setAttribute('aria-label', entry.name + ' miniature. Use the arrow keys to turn, Enter to interact and Home to reset.');
      try { stage.show(entry); }
      catch (error) {
        fallback();
        console.warn('Keeping the project links', error);
        return;
      }
    } else if (reveal) stage.play();
    const rect = figure.getBoundingClientRect();
    if (reveal && (rect.top < 0 || rect.bottom > innerHeight)) {
      const target = innerWidth < 800 ? byId('work') : figure;
      target.scrollIntoView({block:target===figure ? 'center' : 'start',
        behavior:reduced.matches ? 'instant' : 'smooth'});
    }
  }
  items.forEach(({row,link,name}, i) => {
    const button = document.createElement('button');
    items[i].button = button;
    button.type = 'button';
    button.innerHTML = eye;
    button.className = 'peek';
    button.setAttribute('aria-label', 'Preview ' + name);
    button.setAttribute('aria-controls','display');
    button.title = 'Preview ' + name;
    row.append(button);
    // Moving across the list to turn a model shouldn't swap it out from under you.
    row.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || innerWidth < 800) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => select(i), 155);
    });
    row.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) select(i);
    });
    button.addEventListener('click', () => select(i, true));
  });
  byId('prev').hidden = byId('next').hidden = items.length < 2;
  byId('prev').onclick = () => select(current - 1);
  byId('next').onclick = () => select(current + 1);
  bench.classList.add('enhanced');
  figure.hidden = false;
  stage.resize();
  select(0);
}

export async function init(workshop, saveData) {
  archive();
  const items = await projects();
  if (saveData || !items.length || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (!await workshop) return;
    try {
      const {makeDisplay} = await import('./miniatures.js');
      mount(items, makeDisplay);
    } catch (error) {
      byId('display').hidden = true;
      document.querySelector('.bench').classList.remove('enhanced');
      document.querySelectorAll('.peek').forEach(b => b.remove());
      console.warn('Keeping the project links', error);
    }
  }, {rootMargin:'80% 0px'});
  observer.observe(byId('work'));
}
