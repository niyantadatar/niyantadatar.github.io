
const accessibilitySettings = {
  contrast: 'accessibility-high-contrast',
  underline: 'accessibility-underlined-links',
  motion: 'accessibility-reduced-motion'
};
const readAccessibilityPreference = (key) => {
  try { return localStorage.getItem(`nd-${key}`) === 'true'; } catch { return false; }
};
const saveAccessibilityPreference = (key, value) => {
  try { localStorage.setItem(`nd-${key}`, String(value)); } catch { /* Settings still work for this page. */ }
};

Object.entries(accessibilitySettings).forEach(([key, className]) => {
  const button = document.querySelector(`#${key === 'underline' ? 'links' : key}-toggle`);
  const enabled = readAccessibilityPreference(key);
  document.body.classList.toggle(className, enabled);
  if (button) {
    button.setAttribute('aria-pressed', String(enabled));
    button.addEventListener('click', () => {
      const next = !document.body.classList.contains(className);
      document.body.classList.toggle(className, next);
      button.setAttribute('aria-pressed', String(next));
      saveAccessibilityPreference(key, next);
    });
  }
});

const dyslexiaToggle = document.querySelector('#dyslexia-toggle');
let dyslexiaFontLink = null;
const enableDyslexiaFont = () => {
  document.body.classList.add('accessibility-dyslexia-font');
  if (!dyslexiaFontLink) {
    dyslexiaFontLink = document.createElement('link');
    dyslexiaFontLink.rel = 'stylesheet';
    dyslexiaFontLink.href = 'https://cdn.jsdelivr.net/npm/@fontsource/opendyslexic@5.3.1/index.css';
    document.head.append(dyslexiaFontLink);
  }
};
let dyslexiaFontEnabled = readAccessibilityPreference('dyslexia-font');
if (dyslexiaFontEnabled) enableDyslexiaFont();
if (dyslexiaToggle) {
  dyslexiaToggle.setAttribute('aria-pressed', String(dyslexiaFontEnabled));
  dyslexiaToggle.addEventListener('click', () => {
    dyslexiaFontEnabled = !dyslexiaFontEnabled;
    if (dyslexiaFontEnabled) enableDyslexiaFont();
    else document.body.classList.remove('accessibility-dyslexia-font');
    dyslexiaToggle.setAttribute('aria-pressed', String(dyslexiaFontEnabled));
    saveAccessibilityPreference('dyslexia-font', dyslexiaFontEnabled);
  });
}

const themeToggle = document.querySelector('#theme-toggle');
const paletteToggle = document.querySelector('#palette-toggle');
const systemThemeQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
let manualMode = (() => { try { return localStorage.getItem('nd-color-mode-choice'); } catch { return null; } })();
if (manualMode !== 'dark' && manualMode !== 'light') manualMode = null;
const themes = ['default', 'ocean', 'forest', 'warm'];
const themeNames = { default: 'Default', ocean: 'Ocean', forest: 'Forest', warm: 'Warm' };
let activeTheme = (() => { try { return localStorage.getItem('nd-color-theme') || 'default'; } catch { return 'default'; } })();
if (!themes.includes(activeTheme)) activeTheme = 'default';
let activeMode = manualMode || (systemThemeQuery?.matches ? 'dark' : 'light');
const applyAppearance = () => {
  document.body.dataset.mode = activeMode;
  document.body.dataset.theme = activeTheme;
  if (themeToggle) {
    const dark = activeMode === 'dark';
    themeToggle.textContent = dark ? '☀' : '☾';
    themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeToggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    themeToggle.setAttribute('aria-pressed', String(dark));
  }
  if (paletteToggle) {
    paletteToggle.setAttribute('aria-label', `Change color theme. Current theme: ${themeNames[activeTheme]}`);
    paletteToggle.title = `Color theme: ${themeNames[activeTheme]}`;
  }
  try {
    if (manualMode) localStorage.setItem('nd-color-mode-choice', activeMode);
    else localStorage.removeItem('nd-color-mode-choice');
    localStorage.setItem('nd-color-theme', activeTheme);
  } catch { /* Appearance remains active for this page. */ }
};
applyAppearance();
themeToggle?.addEventListener('click', () => {
  activeMode = activeMode === 'dark' ? 'light' : 'dark';
  manualMode = activeMode;
  applyAppearance();
});
if (systemThemeQuery) {
  const updateFromSystem = (event) => {
    if (manualMode) return;
    activeMode = event.matches ? 'dark' : 'light';
    applyAppearance();
  };
  if (systemThemeQuery.addEventListener) systemThemeQuery.addEventListener('change', updateFromSystem);
  else systemThemeQuery.addListener(updateFromSystem);
}
paletteToggle?.addEventListener('click', () => {
  activeTheme = themes[(themes.indexOf(activeTheme) + 1) % themes.length];
  applyAppearance();
});

const textLarger = document.querySelector('#text-larger');
const textSmaller = document.querySelector('#text-smaller');
const textReset = document.querySelector('#text-reset');
let textScale = Number(readAccessibilityPreference('large-text') ? 1.12 : 1);
try { textScale = Number(localStorage.getItem('nd-text-scale')) || textScale; } catch { /* Use the default size when storage is unavailable. */ }
const applyTextSize = () => {
  document.body.style.zoom = String(textScale);
  saveAccessibilityPreference('large-text', textScale > 1);
  try { localStorage.setItem('nd-text-scale', String(textScale)); } catch { /* Settings still work for this page. */ }
};
applyTextSize();
textLarger?.addEventListener('click', () => { textScale = 1.12; applyTextSize(); });
textSmaller?.addEventListener('click', () => { textScale = 0.9; applyTextSize(); });
textReset?.addEventListener('click', () => {
  textScale = 1;
  applyTextSize();
  manualMode = null;
  activeMode = systemThemeQuery?.matches ? 'dark' : 'light';
  activeTheme = 'default';
  applyAppearance();
  document.body.classList.remove('accessibility-dyslexia-font');
  dyslexiaFontEnabled = false;
  dyslexiaToggle?.setAttribute('aria-pressed', 'false');
  saveAccessibilityPreference('dyslexia-font', false);
  Object.entries(accessibilitySettings).forEach(([key, className]) => {
    document.body.classList.remove(className);
    document.querySelector(`#${key === 'underline' ? 'links' : key}-toggle`)?.setAttribute('aria-pressed', 'false');
    saveAccessibilityPreference(key, false);
  });
});

const translateToggle = document.querySelector('#google-translate-toggle');
const translateWidget = document.querySelector('#google_translate_element');
const translationHelp = document.querySelector('#translation-help');
let translateScriptRequested = false;

window.googleTranslateElementInit = () => {
  if (!window.google?.translate?.TranslateElement || !translateWidget) return;
  new window.google.translate.TranslateElement({
    pageLanguage: 'en',
    includedLanguages: 'es,fr,de,hi,mr,gu,ar,bn,zh-CN,ja,pt,ru',
    autoDisplay: false
  }, 'google_translate_element');
  if (translationHelp) translationHelp.textContent = 'Choose a language in the Google Translate menu to translate this page.';
};

translateToggle?.addEventListener('click', () => {
  const expanded = translateToggle.getAttribute('aria-expanded') === 'true';
  translateToggle.setAttribute('aria-expanded', String(!expanded));
  translateWidget.hidden = expanded;
  translateToggle.closest('.tools-panel')?.classList.toggle('is-translate-open', !expanded);
  if (expanded || translateScriptRequested) return;
  translateScriptRequested = true;
  const script = document.createElement('script');
  script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  script.async = true;
  script.onerror = () => {
    translateScriptRequested = false;
    if (translationHelp) translationHelp.textContent = 'Google Translate could not load. Please check your internet connection and try again.';
  };
  document.head.append(script);
});

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('#site-nav');

menuToggle.addEventListener('click', () => {
  const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isExpanded));
  menuToggle.setAttribute('aria-label', isExpanded ? 'Open navigation' : 'Close navigation');
  siteNav.classList.toggle('is-open', !isExpanded);
});

siteNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    siteNav.classList.remove('is-open');
  });
});

const visitCarousel = document.querySelector('.site-visit-carousel');

if (visitCarousel) {
  const parseCsv = (text) => {
    const records = [];
    let record = [];
    let field = '';
    let inQuotes = false;

    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      if (inQuotes && character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = !inQuotes;
      } else if (character === ',' && !inQuotes) {
        record.push(field);
        field = '';
      } else if ((character === '\n' || character === '\r') && !inQuotes) {
        if (character === '\r' && text[index + 1] === '\n') index += 1;
        record.push(field);
        if (record.some((value) => value.trim())) records.push(record);
        record = [];
        field = '';
      } else {
        field += character;
      }
    }

    if (field || record.length) {
      record.push(field);
      if (record.some((value) => value.trim())) records.push(record);
    }
    if (records.length < 2) return [];

    const headers = records.shift().map((header) => header.trim().replace(/^\uFEFF/, ''));
    return records.map((values) => Object.fromEntries(headers.map((header, index) => [header, (values[index] || '').trim()])));
  };

  const escapeHtml = (value = '') => value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);

  const renderSiteVisits = (visits) => {
    const index = document.querySelector('.site-visit-index');
    const slides = visitCarousel.querySelector('.site-visit-slides');
    index.innerHTML = visits.map((visit, number) => `
      <button type="button" data-carousel-go="${number}" aria-label="Show ${escapeHtml(visit['Index Label'])} site visit">
        <span class="visit-index-number">${number + 1}</span><span>${escapeHtml(visit['Index Label'])}</span>
      </button>`).join('');

    slides.innerHTML = visits.map((visit, number) => {
      const photoAlbum = escapeHtml(visit['Photo Album Link']);
      const photoItems = [1, 2].map((photoNumber) => {
        const photoUrl = visit[`Photo ${photoNumber} URL`];
        if (!photoUrl) return '';
        const description = visit[`Photo ${photoNumber} Description`] || visit['Site Visit Title'];
        return `<a href="${photoAlbum}" target="_blank" rel="noreferrer" aria-label="Open ${escapeHtml(description)} photo in Google Photos">
          <img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(description)}" loading="lazy">
        </a>`;
      }).join('');
      const photoGallery = photoItems || `<a class="visit-photo-album-card" href="${photoAlbum}" target="_blank" rel="noreferrer"><span>Google Photos</span><strong>View the Sardar Sarovar site visit album ↗</strong></a>`;
      const detailRows = [
        [visit['Date Label'], visit['Visit Date']],
        [visit['Location Label'], visit['Location']],
        [visit['Additional Detail Label'], visit['Additional Detail']]
      ].filter(([label, value]) => label && value);
      const detailList = detailRows.length ? `<dl class="visit-details">${detailRows.map(([label, value]) => `
        <div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}
      </dl>` : '';
      const mapLink = visit['Google Maps Link'] ? `<a href="${escapeHtml(visit['Google Maps Link'])}" target="_blank" rel="noreferrer">${escapeHtml(visit['Google Maps Label'] || 'Open map ↗')}</a>` : '';
      const albumLink = photoAlbum ? `<a href="${photoAlbum}" target="_blank" rel="noreferrer">Open photo album ↗</a>` : '';
      const referenceItems = [1, 2].map((referenceNumber) => {
        const title = visit[`Reference ${referenceNumber}`];
        const url = visit[`Reference ${referenceNumber} URL`];
        return title && url ? `<li><a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${escapeHtml(title)}</a></li>` : '';
      }).join('');
      const references = referenceItems ? `<div class="visit-references"><h4>References</h4><ol>${referenceItems}</ol></div>` : '';

      return `<article class="site-visit-slide${number === 0 ? ' is-current' : ''}" role="group" aria-roledescription="slide" aria-label="${number + 1} of ${visits.length}"${number ? ' aria-hidden="true"' : ''}>
        <div class="visit-photo-gallery${photoItems ? '' : ' has-album-card'}">${photoGallery}</div>
        <div class="visit-details-panel">
          <h3>${escapeHtml(visit['Site Visit Title'])}</h3>
          ${detailList}
          <div class="visit-links">${albumLink}${mapLink}</div>
          ${references}
        </div>
      </article>`;
    }).join('');
  };

  const loadSiteVisits = async () => {
    try {
      const response = await fetch('assets/site-visits.csv', { cache: 'no-store' });
      if (!response.ok) throw new Error('Site visit data is unavailable');
      const visits = parseCsv(await response.text()).filter((visit) => visit['Site Visit Title']);
      if (visits.length) {
        renderSiteVisits(visits);
        return visits;
      }
    } catch (error) {
      // Keep the existing page content as a fallback when opened as a local file.
    }
    return null;
  };

  const startCarousel = (visits) => {
    const previousButton = visitCarousel.querySelector('[data-carousel-previous]');
    const nextButton = visitCarousel.querySelector('[data-carousel-next]');
    const slideStatus = visitCarousel.querySelector('[data-carousel-status]');
    const mapContainer = document.querySelector('#site-visits-map');
    const googleMapsLink = document.querySelector('#google-maps-link');
    const fallbackLocations = [
      { name: 'Vanakbori Weir', coordinates: '22.949233,73.425058', googleUrl: 'https://maps.app.goo.gl/QmV9aSfYmAFCCAmP7' },
      { name: 'Madhuban Dam', coordinates: '20.1934,73.061', googleUrl: 'https://maps.app.goo.gl/pWpMdGojdHRVfK8H6' },
      { name: 'GERI, Vadodara', coordinates: '22.3105,73.1651', googleUrl: 'https://maps.app.goo.gl/gsrTMxab74XJPV1u8' },
      { name: 'Narmada Main Canal', coordinates: '21.8833042,73.7290358', googleUrl: 'https://maps.app.goo.gl/3T5i4kr5mwM6zNVK9' },
      { name: 'Sardar Sarovar Dam', coordinates: '21.83028,73.74722', googleUrl: 'https://maps.app.goo.gl/JaNbQt8VPVjxLefV8' },
      { name: 'Sardar Sarovar - Narmada Dam', coordinates: '21.83028,73.74722', googleUrl: 'https://maps.app.goo.gl/VxnDjLJjTimiYrHV7', linkLabel: 'Sardar Sarovar - Narmada Dam map ↗' }
    ];
    const mapPoints = visits ? visits.map((visit) => ({
      name: visit['Index Label'],
      coordinates: `${visit.Latitude},${visit.Longitude}`,
      googleUrl: visit['Google Maps Link'],
      linkLabel: visit['Google Maps Label']
    })) : fallbackLocations;
    let activeSlide = 0;
    let map = null;
    const mapMarkers = [];

    const markerIcon = (number, isActive) => L.divIcon({
      className: 'site-map-marker-shell',
      html: `<span class="site-map-marker${isActive ? ' is-active' : ''}">${number}</span>`,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      popupAnchor: [0, -17]
    });

    if (window.L) {
      map = L.map(mapContainer, { scrollWheelZoom: false, zoomControl: true });
      L.tileLayer('https://tile.openstreetmap.de/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.de/nutzen/dienste-osm-de/">OSM Deutschland tiles</a>',
        maxZoom: 19
      }).addTo(map);

      mapPoints.forEach((point, index) => {
        const coordinates = point.coordinates.split(',').map(Number);
        const hasValidCoordinates = coordinates.length === 2
          && coordinates.every(Number.isFinite)
          && Math.abs(coordinates[0]) <= 90
          && Math.abs(coordinates[1]) <= 180;
        if (!hasValidCoordinates) return;

        const marker = L.marker(coordinates, { icon: markerIcon(index + 1, index === 0) }).addTo(map);
        marker.bindPopup(`<strong>${escapeHtml(point.name)}</strong><br><a href="${escapeHtml(point.googleUrl)}" target="_blank" rel="noreferrer">Open in Google Maps ↗</a>`);
        marker.on('click', () => showSlide(index));
        mapMarkers[index] = marker;
      });

      const validMarkers = mapMarkers.filter(Boolean);
      if (validMarkers.length > 1) {
        map.fitBounds(L.featureGroup(validMarkers).getBounds().pad(0.15));
      } else if (validMarkers.length === 1) {
        map.setView(validMarkers[0].getLatLng(), 8);
      }

      const mapActionsControl = L.control({ position: 'topright' });
      mapActionsControl.onAdd = () => {
        const actions = L.DomUtil.create('div', 'leaflet-control-map-actions');

        if (validMarkers.length > 1) {
          const showAllButton = L.DomUtil.create('button', 'leaflet-control-show-all', actions);
          showAllButton.type = 'button';
          showAllButton.textContent = 'Show all';
          showAllButton.setAttribute('aria-label', 'Show all site visit locations');
          L.DomEvent.on(showAllButton, 'click', () => map.fitBounds(L.featureGroup(validMarkers).getBounds().pad(0.15)));
        }

        const fullscreenButton = L.DomUtil.create('button', 'leaflet-control-fullscreen', actions);
        const expandIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3"/></svg>';
        const exitFullscreenIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';
        fullscreenButton.type = 'button';
        fullscreenButton.disabled = typeof mapContainer.requestFullscreen !== 'function';

        const updateFullscreenButton = () => {
          const isFullscreen = document.fullscreenElement === mapContainer;
          fullscreenButton.innerHTML = isFullscreen ? exitFullscreenIcon : expandIcon;
          fullscreenButton.title = fullscreenButton.disabled
            ? 'Full screen is not supported by this browser.'
            : isFullscreen ? 'Exit full screen' : 'View map full screen';
          fullscreenButton.setAttribute('aria-label', isFullscreen ? 'Exit map full screen' : 'View map full screen');
          fullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
        };

        fullscreenButton.setAttribute('aria-label', 'View map full screen');
        updateFullscreenButton();
        L.DomEvent.disableClickPropagation(actions);
        L.DomEvent.on(fullscreenButton, 'click', async () => {
          try {
            if (document.fullscreenElement === mapContainer) {
              await document.exitFullscreen();
            } else {
              await mapContainer.requestFullscreen();
            }
          } catch {
            fullscreenButton.title = 'Full screen could not be opened.';
          }
        });
        document.addEventListener('fullscreenchange', () => {
          updateFullscreenButton();
          window.requestAnimationFrame(() => map.invalidateSize());
        });
        return actions;
      };
      mapActionsControl.addTo(map);
    } else {
      mapContainer.innerHTML = '<p class="map-fallback">The interactive map needs an internet connection. Use the Google Maps link beside the selected visit.</p>';
    }

    const updateMapSelection = (slideIndex, focusMap = true) => {
      const location = mapPoints[slideIndex];
      if (!location) return;
      googleMapsLink.href = location.googleUrl;
      googleMapsLink.textContent = `Open ${location.linkLabel || location.name + ' in Google Maps ↗'}`;
      googleMapsLink.setAttribute('aria-label', `Open ${location.name} in Google Maps`);
      mapMarkers.forEach((marker, markerIndex) => {
        if (marker) marker.setIcon(markerIcon(markerIndex + 1, markerIndex === slideIndex));
      });
      const selectedMarker = mapMarkers[slideIndex];
      if (map && selectedMarker && focusMap) {
        map.flyTo(selectedMarker.getLatLng(), Math.max(map.getZoom(), 13), { duration: 0.55 });
        selectedMarker.openPopup();
      }
    };

    const showSlide = (index, focusMap = true) => {
      const slides = [...visitCarousel.querySelectorAll('.site-visit-slide')];
      const indexButtons = [...document.querySelectorAll('[data-carousel-go]')];
      if (!slides.length) return;
      activeSlide = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === activeSlide;
        slide.classList.toggle('is-current', isActive);
        slide.setAttribute('aria-hidden', String(!isActive));
      });
      slideStatus.textContent = `${activeSlide + 1} of ${slides.length}`;
      indexButtons.forEach((button, buttonIndex) => {
        if (buttonIndex === activeSlide) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      updateMapSelection(activeSlide, focusMap);
    };

    visitCarousel.classList.add('is-ready');
    previousButton.hidden = false;
    nextButton.hidden = false;
    showSlide(0, false);
    previousButton.addEventListener('click', () => showSlide(activeSlide - 1));
    nextButton.addEventListener('click', () => showSlide(activeSlide + 1));
    document.querySelector('.site-visit-index').addEventListener('click', (event) => {
      const button = event.target.closest('[data-carousel-go]');
      if (button) showSlide(Number(button.dataset.carouselGo));
    });
  };

  loadSiteVisits().then(startCarousel);
}

const searchForm = document.querySelector('.site-search');
if (searchForm) {
  const searchInput = searchForm.querySelector('input');
  const resultsPanel = searchForm.querySelector('.search-results');
  const searchablePages = [
    { file: 'index.html', label: 'Home' },
    { file: 'cv.html', label: 'Curriculum Vitae' },
    { file: 'projects.html', label: 'Projects' },
    { file: 'research.html', label: 'Research' },
    { file: 'site-visits.html', label: 'Site Visits' }
  ];
  let pageIndexPromise;

  const loadPageIndex = () => {
    if (!pageIndexPromise) {
      pageIndexPromise = Promise.all(searchablePages.map(async (page) => {
        try {
          const response = await fetch(page.file);
          if (!response.ok) return null;
          const parsed = new DOMParser().parseFromString(await response.text(), 'text/html');
          parsed.querySelectorAll('header, nav, footer, script, style, .site-search').forEach((node) => node.remove());
          return {
            ...page,
            title: parsed.querySelector('h1')?.textContent.trim() || page.label,
            text: parsed.body.textContent.replace(/\s+/g, ' ').trim()
          };
        } catch {
          return null;
        }
      }));
    }
    return pageIndexPromise;
  };

  const showSearchMessage = (message) => {
    resultsPanel.replaceChildren();
    const note = document.createElement('p');
    note.className = 'search-message';
    note.textContent = message;
    resultsPanel.append(note);
    resultsPanel.hidden = false;
  };

  searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) {
      resultsPanel.hidden = true;
      return;
    }

    showSearchMessage('Searching all pages…');
    const loadedPages = (await loadPageIndex()).filter(Boolean);
    const pageMatches = loadedPages
      .filter((page) => {
        const searchableText = `${page.title} ${page.text}`.toLocaleLowerCase();
        return terms.every((term) => searchableText.includes(term));
      })
      .map((page) => {
        const lowerText = page.text.toLocaleLowerCase();
        const matchAt = lowerText.indexOf(terms[0]);
        const excerptStart = Math.max(0, matchAt - 65);
        const excerptEnd = Math.min(page.text.length, matchAt + query.length + 115);
        const excerpt = `${excerptStart ? '…' : ''}${page.text.slice(excerptStart, excerptEnd).trim()}${excerptEnd < page.text.length ? '…' : ''}`;
        return { ...page, excerpt };
      });

    resultsPanel.replaceChildren();
    if (!loadedPages.length) {
      showSearchMessage('Search is unavailable right now. Please try again.');
      return;
    }
    if (!pageMatches.length) {
      showSearchMessage(`No pages matched “${query}”. Try different words.`);
      return;
    }

    pageMatches.forEach((page) => {
      const link = document.createElement('a');
      link.className = 'search-result';
      link.href = page.file;
      const heading = document.createElement('strong');
      heading.textContent = page.title;
      const excerpt = document.createElement('span');
      excerpt.textContent = `${page.label} · ${page.excerpt}`;
      link.append(heading, excerpt);
      resultsPanel.append(link);
    });
    resultsPanel.hidden = false;
  });

  searchInput.addEventListener('input', () => {
    if (!searchInput.value.trim()) resultsPanel.hidden = true;
  });
  document.addEventListener('click', (event) => {
    if (!searchForm.contains(event.target)) resultsPanel.hidden = true;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') resultsPanel.hidden = true;
  });
}