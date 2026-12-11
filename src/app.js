import './index.css';

const STORAGE_FAVS = 'shelfplay_favorites';
const STORAGE_RECENT = 'shelfplay_recent';
const STORAGE_CUSTOM = 'shelfplay_custom_games';

const CATEGORIES = ['All', 'Arcade', 'Puzzle', 'Classic', 'Action', 'Custom'];

const state = {
  catalogGames: [],
  customGames: loadJson(STORAGE_CUSTOM, []),
  favorites: loadJson(STORAGE_FAVS, []),
  recent: loadJson(STORAGE_RECENT, []),
  view: 'library',
  activeCategory: 'All',
  searchQuery: '',
  activeGameId: null,
  isLoading: true,
  loadError: '',
  showAddModal: false,
  formError: '',
};

const appRoot = document.getElementById('app');

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function getAllGames() {
  return [...state.catalogGames, ...state.customGames];
}

function getGameById(id) {
  return getAllGames().find((g) => g.id === id) || null;
}

function isSafeIframeSrc(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

function parseIframeFromInput(rawInput, title) {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (trimmed.toLowerCase().includes('<iframe')) {
    const doc = new DOMParser().parseFromString(trimmed, 'text/html');
    const el = doc.querySelector('iframe');
    const src = el ? el.getAttribute('src') || '' : '';
    if (!isSafeIframeSrc(src)) return null;
    const safeTitle = el.getAttribute('title') || title || 'Embedded Game';
    return `<iframe src="${escapeAttr(src)}" title="${escapeAttr(safeTitle)}" allowfullscreen loading="lazy"></iframe>`;
  }

  if (isSafeIframeSrc(trimmed)) {
    return `<iframe src="${escapeAttr(trimmed)}" title="${escapeAttr(title || 'Embedded Game')}" allowfullscreen loading="lazy"></iframe>`;
  }

  return null;
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function createSafeIframe(iframeMarkup, fallbackTitle) {
  const doc = new DOMParser().parseFromString(iframeMarkup || '', 'text/html');
  const parsed = doc.querySelector('iframe');
  const rawSrc = parsed ? parsed.getAttribute('src') || '' : '';
  const iframe = document.createElement('iframe');

  iframe.src = isSafeIframeSrc(rawSrc) ? rawSrc : 'about:blank';
  iframe.title = (parsed && parsed.getAttribute('title')) || fallbackTitle || 'Game Frame';
  iframe.className = 'game-iframe';
  iframe.setAttribute('allowfullscreen', '');
  iframe.setAttribute(
    'sandbox',
    'allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups'
  );
  return iframe;
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createCustomSvgCover(game) {
  const wrap = createEl(
    'div',
    'w-full h-full flex flex-col items-center justify-center bg-[#14171f] relative overflow-hidden select-none p-6'
  );

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 240 160');
  svg.setAttribute('class', 'w-full h-full max-w-[220px] max-h-[140px]');
  svg.setAttribute('aria-hidden', 'true');

  if (game.id === 'block-stack') {
    const blocks = [
      { x: 46, y: 98, c: '#38bdf8' },
      { x: 70, y: 98, c: '#38bdf8' },
      { x: 94, y: 98, c: '#38bdf8' },
      { x: 118, y: 98, c: '#38bdf8' },
      { x: 70, y: 74, c: '#f97316' },
      { x: 94, y: 74, c: '#f97316' },
      { x: 94, y: 50, c: '#f97316' },
      { x: 142, y: 98, c: '#10b981' },
      { x: 166, y: 98, c: '#10b981' },
      { x: 142, y: 74, c: '#10b981' },
      { x: 118, y: 26, c: '#f59e0b' },
      { x: 142, y: 26, c: '#f59e0b' },
      { x: 118, y: 50, c: '#f59e0b' },
      { x: 142, y: 50, c: '#f59e0b' },
    ];
    blocks.forEach((b) => {
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('x', String(b.x));
      rect.setAttribute('y', String(b.y));
      rect.setAttribute('width', '22');
      rect.setAttribute('height', '22');
      rect.setAttribute('rx', '3');
      rect.setAttribute('fill', b.c);
      svg.appendChild(rect);
    });
  } else if (game.id === 'asteroids-drift') {
    const poly1 = document.createElementNS(svgNS, 'polygon');
    poly1.setAttribute('points', '54,38 78,28 92,48 80,72 48,66');
    poly1.setAttribute('fill', 'none');
    poly1.setAttribute('stroke', '#64748b');
    poly1.setAttribute('stroke-width', '2.5');

    const poly2 = document.createElementNS(svgNS, 'polygon');
    poly2.setAttribute('points', '166,88 196,82 204,112 182,126 158,110');
    poly2.setAttribute('fill', 'none');
    poly2.setAttribute('stroke', '#64748b');
    poly2.setAttribute('stroke-width', '2.5');

    const ship = document.createElementNS(svgNS, 'polygon');
    ship.setAttribute('points', '128,68 106,92 114,80 102,72');
    ship.setAttribute('fill', '#f4f5f7');

    const dot1 = document.createElementNS(svgNS, 'circle');
    dot1.setAttribute('cx', '146');
    dot1.setAttribute('cy', '56');
    dot1.setAttribute('r', '3.5');
    dot1.setAttribute('fill', '#f97316');

    const dot2 = document.createElementNS(svgNS, 'circle');
    dot2.setAttribute('cx', '160');
    dot2.setAttribute('cy', '46');
    dot2.setAttribute('r', '3.5');
    dot2.setAttribute('fill', '#f97316');

    svg.append(poly1, poly2, ship, dot1, dot2);
  } else {
    const frame = document.createElementNS(svgNS, 'rect');
    frame.setAttribute('x', '48');
    frame.setAttribute('y', '28');
    frame.setAttribute('width', '144');
    frame.setAttribute('height', '104');
    frame.setAttribute('rx', '10');
    frame.setAttribute('fill', '#1c212b');
    frame.setAttribute('stroke', '#333c4d');
    frame.setAttribute('stroke-width', '2');

    const playTri = document.createElementNS(svgNS, 'polygon');
    playTri.setAttribute('points', '108,62 108,98 140,80');
    playTri.setAttribute('fill', '#f97316');

    svg.append(frame, playTri);
  }

  wrap.appendChild(svg);
  return wrap;
}

function createCoverNode(game) {
  const frame = createEl('div', 'aspect-[4/3] w-full bg-[#14171f] overflow-hidden relative');
  const fallback = createCustomSvgCover(game);

  if (game.thumbnail) {
    const img = document.createElement('img');
    img.src = game.thumbnail;
    img.alt = `${game.title} game cover`;
    img.referrerPolicy = 'no-referrer';
    img.loading = 'lazy';
    img.className = 'w-full h-full object-cover';
    img.addEventListener('error', () => {
      img.remove();
      frame.appendChild(fallback);
    });
    frame.appendChild(img);
  } else {
    frame.appendChild(fallback);
  }

  return frame;
}

function toggleFavorite(gameId) {
  const idx = state.favorites.indexOf(gameId);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
  } else {
    state.favorites.unshift(gameId);
  }
  saveJson(STORAGE_FAVS, state.favorites);
  render();
}

function launchGame(gameId, updateHash = true) {
  const game = getGameById(gameId);
  if (!game) return;

  state.activeGameId = gameId;
  state.view = 'player';
  state.recent = [gameId, ...state.recent.filter((id) => id !== gameId)].slice(0, 4);
  saveJson(STORAGE_RECENT, state.recent);

  if (updateHash) {
    window.location.hash = `play=${encodeURIComponent(gameId)}`;
  }
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function returnToLibrary(targetView = 'library') {
  state.view = targetView;
  state.activeGameId = null;
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  render();
}

function launchRandomGame() {
  const all = getAllGames();
  if (!all.length) return;
  const pool = all.length > 1 ? all.filter((g) => g.id !== state.activeGameId) : all;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  launchGame(picked.id);
}

function downloadCatalogJson() {
  const payload = {
    games: getAllGames(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'games.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function getFilteredGames() {
  let list = getAllGames();

  if (state.view === 'favorites') {
    list = list.filter((g) => state.favorites.includes(g.id));
  } else if (state.view === 'recent') {
    list = state.recent.map((id) => getGameById(id)).filter(Boolean);
  }

  if (state.activeCategory !== 'All' && state.view === 'library') {
    list = list.filter((g) => g.category === state.activeCategory);
  }

  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        (g.description && g.description.toLowerCase().includes(q))
    );
  }

  return list;
}

function buildHeader() {
  const header = createEl(
    'header',
    'border-b border-[#252b37] bg-[#0f1115]/95 sticky top-0 z-30 backdrop-blur-sm'
  );
  const inner = createEl(
    'div',
    'max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8'
  );

  // Zone 1: Single-line Brand Wordmark
  const brand = createEl(
    'a',
    'font-display text-xl font-bold tracking-tight text-[#f4f5f7] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f97316] rounded-sm',
    'ShelfPlay'
  );
  brand.href = '#';
  brand.addEventListener('click', (e) => {
    e.preventDefault();
    state.activeCategory = 'All';
    state.searchQuery = '';
    returnToLibrary('library');
  });

  // Zone 2: 4 concise single-line nav links
  const nav = createEl('nav', 'hidden md:flex items-center gap-6 text-sm font-medium');
  nav.setAttribute('aria-label', 'Primary');

  const navItems = [
    { id: 'library', label: 'All Games' },
    { id: 'favorites', label: 'Favorites' },
    { id: 'recent', label: 'Recent' },
    { id: 'add', label: 'Add Game' },
  ];

  navItems.forEach((item) => {
    const isActive =
      (item.id === state.view && !state.showAddModal) ||
      (item.id === 'add' && state.showAddModal);
    const link = createEl(
      'button',
      `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f97316] ${
        isActive
          ? 'text-[#f4f5f7] border-[#f97316]'
          : 'text-[#94a3b8] border-transparent hover:text-[#f4f5f7]'
      }`,
      item.label
    );
    link.type = 'button';
    link.addEventListener('click', () => {
      if (item.id === 'add') {
        state.showAddModal = true;
        state.formError = '';
        render();
      } else {
        state.showAddModal = false;
        returnToLibrary(item.id);
      }
    });
    nav.appendChild(link);
  });

  // Zone 3: 1 Primary CTA
  const actionWrap = createEl('div', 'flex items-center shrink-0');
  const randomBtn = createEl(
    'button',
    'px-4 py-2 text-sm font-semibold rounded-lg bg-[#f97316] text-[#0f1115] hover:bg-[#fb923c] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f97316]',
    'Random Game'
  );
  randomBtn.type = 'button';
  randomBtn.addEventListener('click', launchRandomGame);
  actionWrap.appendChild(randomBtn);

  inner.append(brand, nav, actionWrap);
  header.appendChild(inner);
  return header;
}

function buildMobileViewBar() {
  const bar = createEl('div', 'flex md:hidden items-center gap-2 overflow-x-auto pb-2 mb-4');
  const items = [
    { id: 'library', label: 'All Games' },
    { id: 'favorites', label: 'Favorites' },
    { id: 'recent', label: 'Recent' },
    { id: 'add', label: 'Add Game' },
  ];
  items.forEach((item) => {
    const isActive = item.id === state.view;
    const btn = createEl(
      'button',
      `px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
        isActive
          ? 'bg-[#f97316] text-[#0f1115]'
          : 'bg-[#171a21] text-[#94a3b8] border border-[#252b37]'
      }`,
      item.label
    );
    btn.type = 'button';
    btn.addEventListener('click', () => {
      if (item.id === 'add') {
        state.showAddModal = true;
        render();
      } else {
        returnToLibrary(item.id);
      }
    });
    bar.appendChild(btn);
  });
  return bar;
}

function buildHeroSpotlight(featuredGame) {
  const section = createEl(
    'section',
    'grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-12 pb-10 border-b border-[#252b37]'
  );

  // Left Copy Column
  const left = createEl('div', 'lg:col-span-7 flex flex-col justify-center gap-5');
  const title = createEl(
    'h1',
    'font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#f4f5f7] leading-[1.08] headline-balance',
    'Instant unblocked arcade games, ready in one click.'
  );
  const subtitle = createEl(
    'p',
    'text-base text-[#94a3b8] max-w-xl leading-relaxed',
    'Every game on the shelf loads straight from a local JSON iframe catalog with zero downloads, zero accounts, and full keyboard or touch controls.'
  );

  const ctaRow = createEl('div', 'flex flex-wrap items-center gap-4 pt-1');
  if (featuredGame) {
    const playFeaturedBtn = createEl(
      'button',
      'px-5 py-2.5 rounded-lg bg-[#f97316] text-[#0f1115] font-semibold text-sm hover:bg-[#fb923c] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f97316]',
      `Play ${featuredGame.title}`
    );
    playFeaturedBtn.type = 'button';
    playFeaturedBtn.addEventListener('click', () => launchGame(featuredGame.id));
    ctaRow.appendChild(playFeaturedBtn);
  }

  const exportBtn = createEl(
    'button',
    'px-4 py-2.5 rounded-lg bg-[#171a21] border border-[#252b37] text-[#f4f5f7] font-medium text-sm hover:bg-[#1e222c] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f97316]',
    'Export games.json'
  );
  exportBtn.type = 'button';
  exportBtn.addEventListener('click', downloadCatalogJson);
  ctaRow.appendChild(exportBtn);

  left.append(title, subtitle, ctaRow);

  // Right Featured Game Card
  const right = createEl('div', 'lg:col-span-5 flex');
  if (featuredGame) {
    const card = createEl(
      'button',
      'w-full text-left bg-[#171a21] border border-[#252b37] hover:border-[#394254] rounded-xl overflow-hidden flex flex-col game-card cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f97316]'
    );
    card.type = 'button';
    card.addEventListener('click', () => launchGame(featuredGame.id));

    const cover = createCoverNode(featuredGame);
    const body = createEl('div', 'p-5 flex items-center justify-between gap-4');
    const info = createEl('div', 'min-w-0');
    const name = createEl(
      'div',
      'font-display text-lg font-semibold text-[#f4f5f7] truncate',
      featuredGame.title
    );
    const meta = createEl(
      'div',
      'text-xs text-[#94a3b8] mt-1 truncate',
      `Featured · ${featuredGame.category} · ${featuredGame.controls}`
    );
    info.append(name, meta);

    const launchLabel = createEl(
      'span',
      'text-xs font-semibold text-[#f97316] whitespace-nowrap shrink-0',
      'Play Now →'
    );
    body.append(info, launchLabel);
    card.append(cover, body);
    right.appendChild(card);
  }

  section.append(left, right);
  return section;
}

function buildToolbar(filteredCount) {
  const bar = createEl(
    'div',
    'flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6'
  );

  // Category Tabs (only in main library view)
  const left = createEl('div', 'flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0');
  if (state.view === 'library') {
    CATEGORIES.forEach((cat) => {
      const isSelected = state.activeCategory === cat;
      const btn = createEl(
        'button',
        `px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f97316] ${
          isSelected
            ? 'bg-[#f4f5f7] text-[#0f1115]'
            : 'bg-[#171a21] text-[#94a3b8] border border-[#252b37] hover:text-[#f4f5f7]'
        }`,
        cat
      );
      btn.type = 'button';
      btn.addEventListener('click', () => {
        state.activeCategory = cat;
        render();
      });
      left.appendChild(btn);
    });
  } else {
    const headingText = state.view === 'favorites' ? 'Saved Favorites' : 'Recently Played';
    const h2 = createEl('h2', 'font-display text-xl font-bold text-[#f4f5f7]', headingText);
    left.appendChild(h2);
  }

  // Search + Count
  const right = createEl('div', 'flex items-center gap-4');
  const countEl = createEl(
    'span',
    'text-xs text-[#94a3b8] font-mono-tabular whitespace-nowrap shrink-0',
    `${filteredCount} ${filteredCount === 1 ? 'game' : 'games'}`
  );

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.value = state.searchQuery;
  searchInput.placeholder = 'Search games...';
  searchInput.setAttribute('aria-label', 'Search games');
  searchInput.className =
    'w-full md:w-60 px-3.5 py-2 text-sm rounded-lg bg-[#171a21] border border-[#252b37] text-[#f4f5f7] placeholder:text-[#64748b] focus:outline-none focus:border-[#f97316]';
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const freshInput = appRoot.querySelector('input[type="search"]');
    if (freshInput) {
      freshInput.focus();
      if (typeof pos === 'number') freshInput.setSelectionRange(pos, pos);
    }
  });

  right.append(countEl, searchInput);
  bar.append(left, right);
  return bar;
}

function buildGameCard(game) {
  const isFav = state.favorites.includes(game.id);
  const card = createEl(
    'article',
    'bg-[#171a21] border border-[#252b37] hover:border-[#3b4456] rounded-xl overflow-hidden flex flex-col game-card'
  );

  const launchArea = createEl(
    'button',
    'text-left w-full flex-1 flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f97316]'
  );
  launchArea.type = 'button';
  launchArea.addEventListener('click', () => launchGame(game.id));

  const cover = createCoverNode(game);
  const body = createEl('div', 'p-4 flex-1 flex flex-col justify-between gap-2');
  const title = createEl(
    'h3',
    'font-display text-base font-semibold text-[#f4f5f7] leading-snug',
    game.title
  );
  const meta = createEl(
    'p',
    'text-xs text-[#94a3b8] truncate',
    `${game.category} · ${game.controls}`
  );
  body.append(title, meta);
  launchArea.append(cover, body);

  const footer = createEl(
    'div',
    'px-4 pb-3.5 pt-2 border-t border-[#202531] flex items-center justify-between gap-2'
  );
  const playText = createEl(
    'button',
    'text-xs font-semibold text-[#f97316] hover:text-[#fb923c] cursor-pointer whitespace-nowrap py-1',
    'Launch Game'
  );
  playText.type = 'button';
  playText.addEventListener('click', () => launchGame(game.id));

  const rightBtns = createEl('div', 'flex items-center gap-2');
  if (game.isCustom) {
    const removeBtn = createEl(
      'button',
      'text-xs text-[#94a3b8] hover:text-[#ef4444] cursor-pointer py-1 px-1.5',
      'Remove'
    );
    removeBtn.type = 'button';
    removeBtn.addEventListener('click', () => {
      state.customGames = state.customGames.filter((g) => g.id !== game.id);
      saveJson(STORAGE_CUSTOM, state.customGames);
      render();
    });
    rightBtns.appendChild(removeBtn);
  }

  const favBtn = createEl(
    'button',
    `text-xs font-medium cursor-pointer py-1 px-2 rounded transition-colors ${
      isFav ? 'text-[#f59e0b]' : 'text-[#64748b] hover:text-[#f4f5f7]'
    }`,
    isFav ? 'Saved' : 'Save'
  );
  favBtn.type = 'button';
  favBtn.setAttribute('aria-pressed', String(isFav));
  favBtn.addEventListener('click', () => toggleFavorite(game.id));

  rightBtns.appendChild(favBtn);
  footer.append(playText, rightBtns);
  card.append(launchArea, footer);
  return card;
}

function buildLibraryView() {
  const main = createEl('main', 'max-w-6xl mx-auto px-6 py-8');
  main.appendChild(buildMobileViewBar());

  if (state.isLoading) {
    const loading = createEl(
      'div',
      'py-20 text-center text-sm text-[#94a3b8]',
      'Loading games from games.json...'
    );
    main.appendChild(loading);
    return main;
  }

  if (state.loadError) {
    const errBox = createEl(
      'div',
      'p-6 rounded-xl bg-[#171a21] border border-[#ef4444]/40 text-sm text-[#f4f5f7]',
      state.loadError
    );
    main.appendChild(errBox);
    return main;
  }

  if (state.view === 'library' && !state.searchQuery && state.activeCategory === 'All') {
    const featured =
      getAllGames().find((g) => g.featured) || getAllGames()[0] || null;
    main.appendChild(buildHeroSpotlight(featured));
  }

  const filtered = getFilteredGames();
  main.appendChild(buildToolbar(filtered.length));

  if (!filtered.length) {
    const empty = createEl(
      'div',
      'py-16 px-6 rounded-xl bg-[#171a21] border border-[#252b37] text-center flex flex-col items-center gap-3'
    );
    const msg = createEl(
      'p',
      'text-sm text-[#94a3b8]',
      state.view === 'favorites'
        ? 'No saved games yet. Click Save on any game card to bookmark it here.'
        : state.view === 'recent'
          ? 'No recently played games yet. Launch any game to track your history.'
          : 'No games match your current filter.'
    );
    const resetBtn = createEl(
      'button',
      'px-4 py-2 rounded-lg bg-[#222733] text-xs font-semibold text-[#f4f5f7] hover:bg-[#2c3343] cursor-pointer',
      'Browse All Games'
    );
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
      state.activeCategory = 'All';
      state.searchQuery = '';
      returnToLibrary('library');
    });
    empty.append(msg, resetBtn);
    main.appendChild(empty);
    return main;
  }

  const grid = createEl(
    'div',
    'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
  );
  filtered.forEach((game) => grid.appendChild(buildGameCard(game)));
  main.appendChild(grid);
  return main;
}

function buildPlayerView() {
  const game = getGameById(state.activeGameId);
  if (!game) {
    return buildLibraryView();
  }

  const main = createEl('main', 'max-w-6xl mx-auto px-6 py-6');
  const isFav = state.favorites.includes(game.id);

  // Stage top bar
  const topBar = createEl(
    'div',
    'flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4'
  );
  const left = createEl('div', 'flex items-center gap-4 min-w-0');
  const backBtn = createEl(
    'button',
    'px-3.5 py-2 rounded-lg bg-[#171a21] border border-[#252b37] text-xs font-semibold text-[#f4f5f7] hover:bg-[#1e222c] whitespace-nowrap shrink-0 cursor-pointer',
    '← Back to Games'
  );
  backBtn.type = 'button';
  backBtn.addEventListener('click', () => returnToLibrary('library'));

  const titleWrap = createEl('div', 'min-w-0');
  const title = createEl(
    'h1',
    'font-display text-xl sm:text-2xl font-bold text-[#f4f5f7] truncate',
    game.title
  );
  const meta = createEl(
    'p',
    'text-xs text-[#94a3b8] truncate',
    `${game.category} · ${game.controls}`
  );
  titleWrap.append(title, meta);
  left.append(backBtn, titleWrap);

  const controls = createEl('div', 'flex items-center gap-2 shrink-0');
  const favBtn = createEl(
    'button',
    `px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
      isFav
        ? 'bg-[#f59e0b]/15 border-[#f59e0b] text-[#f59e0b]'
        : 'bg-[#171a21] border-[#252b37] text-[#f4f5f7] hover:bg-[#1e222c]'
    }`,
    isFav ? 'Saved' : 'Save'
  );
  favBtn.type = 'button';
  favBtn.addEventListener('click', () => toggleFavorite(game.id));

  const reloadBtn = createEl(
    'button',
    'px-3.5 py-2 rounded-lg bg-[#171a21] border border-[#252b37] text-xs font-semibold text-[#f4f5f7] hover:bg-[#1e222c] whitespace-nowrap cursor-pointer',
    'Reload'
  );
  reloadBtn.type = 'button';

  const fsBtn = createEl(
    'button',
    'px-3.5 py-2 rounded-lg bg-[#f97316] text-xs font-semibold text-[#0f1115] hover:bg-[#fb923c] whitespace-nowrap cursor-pointer',
    'Fullscreen'
  );
  fsBtn.type = 'button';

  controls.append(favBtn, reloadBtn, fsBtn);
  topBar.append(left, controls);

  // Stage container
  const stageContainer = createEl(
    'div',
    'stage-container bg-[#171a21] border border-[#252b37] rounded-xl overflow-hidden'
  );
  const iframeFrame = createEl(
    'div',
    'iframe-frame w-full aspect-[16/10] max-h-[76vh] min-h-[420px] bg-[#0f1115]'
  );
  const iframeEl = createSafeIframe(game.iframe, game.title);
  iframeFrame.appendChild(iframeEl);
  stageContainer.appendChild(iframeFrame);

  reloadBtn.addEventListener('click', () => {
    const fresh = createSafeIframe(game.iframe, game.title);
    iframeFrame.innerHTML = '';
    iframeFrame.appendChild(fresh);
    fresh.focus();
  });

  fsBtn.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await stageContainer.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable in restricted containers
    }
  });

  // Info strip below stage
  const infoStrip = createEl(
    'div',
    'mt-5 p-5 rounded-xl bg-[#171a21] border border-[#252b37] flex flex-col md:flex-row md:items-center justify-between gap-4'
  );
  const desc = createEl(
    'p',
    'text-sm text-[#94a3b8] max-w-2xl leading-relaxed',
    game.description || 'Play directly inside the embedded iframe stage.'
  );
  const rawJsonHint = createEl(
    'code',
    'text-xs font-mono-tabular text-[#94a3b8] bg-[#0f1115] border border-[#252b37] px-3 py-2 rounded-lg truncate max-w-md',
    game.iframe
  );
  infoStrip.append(desc, rawJsonHint);

  // Up next shelf (3 other games)
  const others = getAllGames()
    .filter((g) => g.id !== game.id)
    .slice(0, 4);
  const upNext = createEl('section', 'mt-10 pt-8 border-t border-[#252b37]');
  const upTitle = createEl(
    'h2',
    'font-display text-lg font-bold text-[#f4f5f7] mb-4',
    'More on the Shelf'
  );
  const upGrid = createEl('div', 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5');
  others.forEach((g) => upGrid.appendChild(buildGameCard(g)));
  upNext.append(upTitle, upGrid);

  main.append(topBar, stageContainer, infoStrip, upNext);

  requestAnimationFrame(() => {
    iframeEl.focus();
  });

  return main;
}

function buildAddModal() {
  const backdrop = createEl(
    'div',
    'fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4'
  );
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      state.showAddModal = false;
      render();
    }
  });

  const dialog = createEl(
    'div',
    'w-full max-w-lg bg-[#171a21] border border-[#252b37] rounded-xl p-6 flex flex-col gap-4'
  );
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Add Iframe Game');

  const header = createEl('div', 'flex items-center justify-between');
  const title = createEl(
    'h2',
    'font-display text-xl font-bold text-[#f4f5f7]',
    'Add Iframe Game'
  );
  const closeBtn = createEl(
    'button',
    'text-xs font-semibold text-[#94a3b8] hover:text-[#f4f5f7] px-2 py-1 cursor-pointer',
    'Close'
  );
  closeBtn.type = 'button';
  closeBtn.addEventListener('click', () => {
    state.showAddModal = false;
    render();
  });
  header.append(title, closeBtn);

  const intro = createEl(
    'p',
    'text-xs text-[#94a3b8] leading-relaxed',
    'Paste an HTML <iframe> tag or a direct https:// / relative game URL. Added games are stored locally and included when you export games.json.'
  );

  const form = createEl('form', 'flex flex-col gap-3.5');

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.required = true;
  titleInput.placeholder = 'Game title (e.g. Slope Tunnel)';
  titleInput.className =
    'w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0f1115] border border-[#252b37] text-[#f4f5f7] placeholder:text-[#64748b] focus:outline-none focus:border-[#f97316]';

  const controlsInput = document.createElement('input');
  controlsInput.type = 'text';
  controlsInput.placeholder = 'Controls (e.g. Arrow Keys or Mouse)';
  controlsInput.className =
    'w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#0f1115] border border-[#252b37] text-[#f4f5f7] placeholder:text-[#64748b] focus:outline-none focus:border-[#f97316]';

  const iframeInput = document.createElement('textarea');
  iframeInput.rows = 3;
  iframeInput.required = true;
  iframeInput.placeholder = '<iframe src="https://example.com/game" allowfullscreen></iframe>';
  iframeInput.className =
    'w-full px-3.5 py-2.5 text-xs font-mono-tabular rounded-lg bg-[#0f1115] border border-[#252b37] text-[#f4f5f7] placeholder:text-[#64748b] focus:outline-none focus:border-[#f97316]';

  const errEl = createEl('p', 'text-xs text-[#ef4444]', state.formError);
  if (!state.formError) errEl.classList.add('hidden');

  const btnRow = createEl('div', 'flex items-center justify-end gap-3 pt-2');
  const cancelBtn = createEl(
    'button',
    'px-4 py-2 rounded-lg bg-[#222733] text-xs font-semibold text-[#f4f5f7] hover:bg-[#2c3343] cursor-pointer',
    'Cancel'
  );
  cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', () => {
    state.showAddModal = false;
    render();
  });

  const saveBtn = createEl(
    'button',
    'px-4 py-2 rounded-lg bg-[#f97316] text-xs font-semibold text-[#0f1115] hover:bg-[#fb923c] cursor-pointer',
    'Add to Shelf'
  );
  saveBtn.type = 'submit';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const cleanTitle = titleInput.value.trim();
    const parsedIframe = parseIframeFromInput(iframeInput.value, cleanTitle);
    if (!cleanTitle || !parsedIframe) {
      state.formError =
        'Enter a game title and a valid <iframe> tag or http(s):// / relative URL.';
      errEl.textContent = state.formError;
      errEl.classList.remove('hidden');
      return;
    }

    const newGame = {
      id: 'custom-' + Date.now(),
      title: cleanTitle,
      category: 'Custom',
      controls: controlsInput.value.trim() || 'Keyboard / Mouse',
      description: 'Custom iframe game added to your local shelf.',
      thumbnail: '',
      featured: false,
      isCustom: true,
      iframe: parsedIframe,
    };

    state.customGames.unshift(newGame);
    saveJson(STORAGE_CUSTOM, state.customGames);
    state.showAddModal = false;
    state.formError = '';
    launchGame(newGame.id);
  });

  btnRow.append(cancelBtn, saveBtn);
  form.append(titleInput, controlsInput, iframeInput, errEl, btnRow);
  dialog.append(header, intro, form);
  backdrop.appendChild(dialog);
  return backdrop;
}

function buildFooter() {
  const footer = createEl(
    'footer',
    'max-w-6xl mx-auto px-6 py-8 mt-12 border-t border-[#252b37] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748b]'
  );
  const copy = createEl('span', '', 'ShelfPlay · Games loaded from /games.json');
  const actions = createEl('div', 'flex items-center gap-4');
  const exportLink = createEl(
    'button',
    'hover:text-[#f4f5f7] transition-colors cursor-pointer',
    'Download games.json'
  );
  exportLink.type = 'button';
  exportLink.addEventListener('click', downloadCatalogJson);
  actions.appendChild(exportLink);
  footer.append(copy, actions);
  return footer;
}

function render() {
  if (!appRoot) return;
  appRoot.innerHTML = '';
  appRoot.appendChild(buildHeader());
  if (state.view === 'player' && state.activeGameId) {
    appRoot.appendChild(buildPlayerView());
  } else {
    appRoot.appendChild(buildLibraryView());
  }
  appRoot.appendChild(buildFooter());
  if (state.showAddModal) {
    appRoot.appendChild(buildAddModal());
  }
}

function syncFromHash() {
  const hash = window.location.hash;
  if (hash.startsWith('#play=')) {
    const id = decodeURIComponent(hash.slice(6));
    if (getGameById(id)) {
      state.activeGameId = id;
      state.view = 'player';
      render();
      return;
    }
  }
  if (state.view === 'player') {
    state.view = 'library';
    state.activeGameId = null;
    render();
  }
}

async function init() {
  render();
  try {
    const res = await fetch('/games.json');
    if (!res.ok) throw new Error('Unable to load games.json');
    const data = await res.json();
    state.catalogGames = Array.isArray(data.games) ? data.games : [];
    state.isLoading = false;
  } catch (err) {
    state.isLoading = false;
    state.loadError = err instanceof Error ? err.message : 'Failed to load games.json';
  }
  syncFromHash();
  render();
}

window.addEventListener('hashchange', syncFromHash);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.showAddModal) {
    state.showAddModal = false;
    render();
  }
});

init();
