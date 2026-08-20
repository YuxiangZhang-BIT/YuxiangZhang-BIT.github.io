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
      `https://raw.githubusercontent.com/YuxiangZhang-BIT/YuxiangZhang-BIT.github.io/google-scholar-stats/gs_data.json?v=${today}`,
      `https://cdn.jsdelivr.net/gh/YuxiangZhang-BIT/YuxiangZhang-BIT.github.io@google-scholar-stats/gs_data.json?v=${today}`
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
          element.textContent = `${paperCitations.toLocaleString('en-US')} citations`;
          element.title = updatedLabel;
        });
        return;
      } catch (_) {
        // Keep the visible fallback and try the next source.
      }
    }
  };

  updateScholarCitations();
  document.querySelector('#current-year').textContent = new Date().getFullYear();
})();
