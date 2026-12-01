(async () => {
  const pageNames = new Set(['intro', 'theory', 'analysis', 'practice', 'evaluation']);
  const page = new URLSearchParams(location.search).get('page');
  const pageId = pageNames.has(page) ? page : 'home';
  const body = document.body;
  body.dataset.page = pageId;

  const content = document.getElementById('pageContent');
  content.className = pageId === 'home' ? 'home-shell' : 'page-shell';
  if (pageId !== 'home') {
    const homeLink = document.createElement('a');
    homeLink.className = 'top-home-link';
    homeLink.href = './';
    homeLink.textContent = 'Содержание';
    document.querySelector('.topbar').append(homeLink);
  }

  const bundleParts = Array.from({ length: 13 }, (_, i) => `bundle-${String(i + 1).padStart(2, '0')}.txt`);
  const responses = await Promise.all(bundleParts.map(async (name) => {
    const response = await fetch(name, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Не удалось загрузить ${name}: ${response.status}`);
    return response.text();
  }));

  const base64 = responses.join('').replace(/\\s+/g, '');
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
  if (!('DecompressionStream' in window)) {
    throw new Error('Для открытия сайта нужен современный браузер с поддержкой gzip-декомпрессии.');
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const bundle = JSON.parse(await new Response(stream).text());

  const style = document.createElement('style');
  style.textContent = bundle['site.css'];
  document.head.append(style);

  for (const filename of ['data.js', 'scenarios.js', 'site.js']) {
    const script = document.createElement('script');
    script.textContent = bundle[filename];
    document.body.append(script);
  }
})().catch((error) => {
  console.error(error);
  const root = document.getElementById('pageContent');
  root.innerHTML = `<section style="max-width:760px;margin:12vh auto;padding:32px;font:16px/1.6 Inter,Arial,sans-serif;color:#30312c"><h1>Не удалось загрузить сайт</h1><p>${String(error.message || error)}</p><p>Обновите страницу или откройте её в актуальной версии браузера.</p></section>`;
});
