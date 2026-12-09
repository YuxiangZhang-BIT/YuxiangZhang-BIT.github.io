(() => {
  const navToggle = document.querySelector('.nav-toggle');
  const siteNav = document.querySelector('.site-nav');
  const profileToggle = document.querySelector('.profile-toggle');
  const profileDetails = document.querySelector('.author-urls');
  const videoDialog = document.querySelector('.video-dialog');
  const video = videoDialog.querySelector('video');
  const sections = [...document.querySelectorAll('.content-section[id]')];
  const navLinks = [...document.querySelectorAll('.site-nav a')];
  const scholarCitationElements = document.querySelectorAll('[data-scholar-citations]');
  const paperCitationElements = document.querySelectorAll('[data-scholar-paper-id]');
  const visitorMap = document.querySelector('[data-visitor-map]');
  const pageviewCount = document.querySelector('[data-pageviews]');
  const visitorWorkerUrl = 'https://yuxiangzhang-bit-github-io.zyx829625.workers.dev';

  navToggle.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!open));
    siteNav.classList.toggle('open', !open);
  });

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navToggle.setAttribute('aria-expanded', 'false');
      siteNav.classList.remove('open');
    });
  });

  profileToggle.addEventListener('click', () => {
    const open = profileToggle.getAttribute('aria-expanded') === 'true';
    profileToggle.setAttribute('aria-expanded', String(!open));
    profileDetails.classList.toggle('open', !open);
  });

  document.querySelector('[data-video-open]').addEventListener('click', () => {
    videoDialog.showModal();
  });

  const closeVideo = () => {
    video.pause();
    videoDialog.close();
  };

  document.querySelector('[data-video-close]').addEventListener('click', closeVideo);
  videoDialog.addEventListener('click', (event) => {
    if (event.target === videoDialog) closeVideo();
  });

  const updateActiveLink = () => {
    const marker = window.scrollY + 120;
    let activeId = 'about-me';
    sections.forEach((section) => {
      if (section.offsetTop <= marker) activeId = section.id;
    });
    navLinks.forEach((link) => link.classList.toggle('active', link.hash === `#${activeId}`));
  };

  window.addEventListener('scroll', updateActiveLink, { passive: true });
  updateActiveLink();

  const updateScholarCitations = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const sources = [
      `https://raw.githubusercontent.com/YuxiangZhang-BIT/YuxiangZhang-BIT.github.io/google-scholar-stats/gs_data.json?v=${Date.now()}`,
      `https://cdn.jsdelivr.net/gh/YuxiangZhang-BIT/YuxiangZhang-BIT.github.io@google-scholar-stats/gs_data.json?v=${Date.now()}`
    ];

    for (const source of sources) {
      try {
        const response = await fetch(source, { cache: 'no-store' });
        if (!response.ok) continue;
        const data = await response.json();
        const citations = Number(data.citedby);
        if (!Number.isFinite(citations)) continue;
        const updated = data.updated ? new Date(data.updated) : null;
        const updatedLabel = updated && !Number.isNaN(updated.getTime())
          ? `Updated ${updated.toLocaleDateString('en-CA')}`
          : 'Updated automatically from Google Scholar';
        scholarCitationElements.forEach((element) => {
          element.textContent = `${citations.toLocaleString('en-US')} citations`;
          element.title = updatedLabel;
        });
        const publications = data.publications || {};
        paperCitationElements.forEach((element) => {
          const paper = publications[element.dataset.scholarPaperId];
          const paperCitations = Number(paper?.citations);
          if (!Number.isFinite(paperCitations)) return;
          element.textContent = paperCitations.toLocaleString('en-US');
          element.title = updatedLabel;
        });
        return;
      } catch (_) {
        // Keep the visible fallback and try the next source.
      }
    }
  };

  updateScholarCitations();

  const renderVisitorMap = async () => {
    if (!visitorMap || !pageviewCount) return;
    try {
      void fetch(`${visitorWorkerUrl}/track`, { method: 'POST', mode: 'cors', keepalive: true });
      const response = await fetch(`${visitorWorkerUrl}/stats`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Visitor statistics are unavailable.');
      const data = await response.json();
      pageviewCount.textContent = Number(data.pageviews || 0).toLocaleString('en-US');
      if (data.updated) pageviewCount.title = `Updated ${new Date(data.updated).toLocaleString()}`;

      const [d3, topojson, world] = await Promise.all([
        import('https://cdn.jsdelivr.net/npm/d3@7/+esm'),
        import('https://cdn.jsdelivr.net/npm/topojson-client@3/+esm'),
        fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json').then((result) => result.json()),
      ]);
      const width = 470;
      const height = 205;
      const countries = topojson.feature(world, world.objects.countries);
      const projection = d3.geoNaturalEarth1().fitSize([width, height], countries);
      const path = d3.geoPath(projection);
      const svg = d3.create('svg')
        .attr('viewBox', `0 0 ${width} ${height}`)
        .attr('role', 'img')
        .attr('aria-label', 'Global visitor distribution');
      svg.append('g')
        .selectAll('path')
        .data(countries.features)
        .join('path')
        .attr('class', 'visitor-map-country')
        .attr('d', path);

      const tooltip = document.createElement('div');
      tooltip.className = 'visitor-tooltip';
      tooltip.hidden = true;
      const locations = (data.locations || []).filter((location) => (
        Number.isFinite(Number(location.latitude)) && Number.isFinite(Number(location.longitude))
      ));
      svg.append('g')
        .selectAll('circle')
        .data(locations)
        .join('circle')
        .attr('class', 'visitor-map-dot')
        .attr('cx', (location) => projection([Number(location.longitude), Number(location.latitude)])?.[0])
        .attr('cy', (location) => projection([Number(location.longitude), Number(location.latitude)])?.[1])
        .attr('r', (location) => Math.min(7, 2.5 + Math.log2(Number(location.count || 1))))
        .on('pointerenter', (event, location) => {
          tooltip.textContent = `${location.city}, ${location.country} · ${location.count} pageview${Number(location.count) === 1 ? '' : 's'}`;
          tooltip.style.left = `${Math.min(event.offsetX + 12, width - 175)}px`;
          tooltip.style.top = `${Math.max(event.offsetY - 8, 4)}px`;
          tooltip.hidden = false;
        })
        .on('pointerleave', () => { tooltip.hidden = true; });
      visitorMap.replaceChildren(svg.node(), tooltip);
    } catch (_) {
      visitorMap.textContent = 'Global visitor map is temporarily unavailable.';
    }
  };

  renderVisitorMap();
  document.querySelector('#current-year').textContent = new Date().getFullYear();
})();
