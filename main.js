(() => {
  const STORAGE_KEY = 'portal_custom_links_v1';

  const searchInput = document.getElementById('searchInput');
  const filterPills = Array.from(document.querySelectorAll('.filter-pill'));
  const sections = Array.from(document.querySelectorAll('.hub-section'));
  const customSection = document.getElementById('customSection');
  const customGrid = document.getElementById('customGrid');
  const emptyState = document.getElementById('emptyState');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  const addModal = document.getElementById('addModal');
  const openAddModalBtn = document.getElementById('openAddModalBtn');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const addLinkForm = document.getElementById('addLinkForm');
  const linkTitleInput = document.getElementById('linkTitleInput');
  const linkUrlInput = document.getElementById('linkUrlInput');
  const formError = document.getElementById('formError');

  let activeFilter = 'all';
  let customLinks = loadCustomLinks();

  function loadCustomLinks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomLinks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customLinks));
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  function formatDisplayUrl(urlString) {
    try {
      const url = new URL(urlString);
      const cleanPath = url.pathname === '/' ? '' : url.pathname.replace(/\/$/, '');
      return `${url.hostname.replace(/^www\./, '')}${cleanPath}`;
    } catch {
      return urlString;
    }
  }

  function createCustomCard(link) {
    const card = document.createElement('a');
    card.href = link.url;
    card.className = 'hub-card';
    card.dataset.category = 'custom';
    card.dataset.title = link.title;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';

    const glow = document.createElement('div');
    glow.className = 'card-glow';
    glow.setAttribute('aria-hidden', 'true');

    const top = document.createElement('div');
    top.className = 'card-top';

    const icon = document.createElement('span');
    icon.className = 'card-icon card-icon--emerald';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
      </svg>
    `;

    const actionsRight = document.createElement('div');
    actionsRight.className = 'card-actions-right';

    const tag = document.createElement('span');
    tag.className = 'card-tag card-tag--emerald';
    tag.textContent = 'Custom';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'card-remove';
    removeBtn.setAttribute('aria-label', `Remove ${link.title}`);
    removeBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 6 6 18"></path>
        <path d="m6 6 12 12"></path>
      </svg>
    `;
    removeBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      customLinks = customLinks.filter((item) => item.id !== link.id);
      saveCustomLinks();
      renderCustomLinks();
      applyFilters();
    });

    actionsRight.append(tag, removeBtn);
    top.append(icon, actionsRight);

    const body = document.createElement('div');
    body.className = 'card-body';

    const titleEl = document.createElement('h3');
    titleEl.className = 'card-title';
    titleEl.textContent = link.title;

    const urlEl = document.createElement('p');
    urlEl.className = 'card-url';
    urlEl.textContent = formatDisplayUrl(link.url);

    body.append(titleEl, urlEl);

    const arrow = document.createElement('span');
    arrow.className = 'card-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 17 17 7"></path>
        <path d="M7 7h10v10"></path>
      </svg>
    `;

    card.append(glow, top, body, arrow);
    bindCardEffects(card);
    return card;
  }

  function renderCustomLinks() {
    customGrid.innerHTML = '';
    customLinks.forEach((link) => {
      customGrid.appendChild(createCustomCard(link));
    });
    updateCounts();
  }

  function updateCounts() {
    const cards = Array.from(document.querySelectorAll('.hub-card'));
    const counts = {
      all: cards.length,
      website: 0,
      project: 0,
      youtube: 0,
      instagram: 0,
      custom: 0,
    };

    cards.forEach((card) => {
      const category = card.dataset.category;
      if (category in counts) {
        counts[category] += 1;
      }
    });

    Object.entries(counts).forEach(([key, value]) => {
      const badge = document.querySelector(`[data-count="${key}"]`);
      if (badge) badge.textContent = String(value);
    });
  }

  function applyFilters() {
    const query = searchInput.value.trim().toLowerCase();
    let totalVisible = 0;

    sections.forEach((section) => {
      const cards = Array.from(section.querySelectorAll('.hub-card'));
      let sectionVisible = 0;

      cards.forEach((card) => {
        const matchesCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
        const haystack = `${card.dataset.title || ''} ${card.textContent || ''} ${card.getAttribute('href') || ''}`.toLowerCase();
        const matchesQuery = !query || haystack.includes(query);
        const visible = matchesCategory && matchesQuery;

        card.classList.toggle('is-hidden', !visible);
        if (visible) {
          sectionVisible += 1;
          totalVisible += 1;
        }
      });

      section.classList.toggle('is-hidden', sectionVisible === 0);
    });

    emptyState.classList.toggle('is-hidden', totalVisible > 0);
  }

  function bindCardEffects(card) {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });

    card.addEventListener('click', (event) => {
      if (event.target.closest('.card-remove')) return;
      const rect = card.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.6;
      const ripple = document.createElement('span');
      ripple.className = 'click-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${(event.clientX || rect.left + rect.width / 2) - rect.left}px`;
      ripple.style.top = `${(event.clientY || rect.top + rect.height / 2) - rect.top}px`;
      card.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    });
  }

  function openModal() {
    formError.classList.add('is-hidden');
    formError.textContent = '';
    addLinkForm.reset();
    addModal.classList.remove('is-hidden');
    linkTitleInput.focus();
  }

  function closeModal() {
    addModal.classList.add('is-hidden');
    openAddModalBtn.focus();
  }

  // Bind existing static cards
  document.querySelectorAll('.hub-card').forEach(bindCardEffects);

  // Category filter clicks
  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeFilter = pill.dataset.filter || 'all';
      filterPills.forEach((item) => item.classList.toggle('is-active', item === pill));
      applyFilters();
    });
  });

  // Search input & "/" keyboard shortcut
  searchInput.addEventListener('input', applyFilters);
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && document.activeElement !== searchInput && addModal.classList.contains('is-hidden')) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        event.preventDefault();
        searchInput.focus();
      }
    } else if (event.key === 'Escape' && !addModal.classList.contains('is-hidden')) {
      closeModal();
    }
  });

  resetFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    activeFilter = 'all';
    filterPills.forEach((item) => item.classList.toggle('is-active', item.dataset.filter === 'all'));
    applyFilters();
  });

  // Modal listeners
  openAddModalBtn.addEventListener('click', openModal);
  closeModalBtn.addEventListener('click', closeModal);
  cancelModalBtn.addEventListener('click', closeModal);
  addModal.addEventListener('click', (event) => {
    if (event.target === addModal) closeModal();
  });

  addLinkForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = linkTitleInput.value.trim();
    let urlValue = linkUrlInput.value.trim();

    if (!title) {
      formError.textContent = 'Please enter a title for the link.';
      formError.classList.remove('is-hidden');
      return;
    }

    if (!/^https?:\/\//i.test(urlValue)) {
      urlValue = `https://${urlValue}`;
    }

    try {
      const parsed = new URL(urlValue);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      urlValue = parsed.href;
    } catch {
      formError.textContent = 'Please enter a valid http:// or https:// URL.';
      formError.classList.remove('is-hidden');
      return;
    }

    customLinks.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      url: urlValue,
    });
    saveCustomLinks();
    renderCustomLinks();
    applyFilters();
    closeModal();
  });

  // Initial render
  renderCustomLinks();
  applyFilters();
})();
