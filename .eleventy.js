// ============================================================
//  .eleventy.js
//  ПІДХІД: один HTML на історію. Українська вшита в розмітку
//  як дефолт (data-i18n="ключ">укр текст). Англійські переклади
//  збираються в окремий stories.i18n.json, який lang.js довантажує.
//
//  Магія: під час рендеру кожна історія наповнює спільний словник
//  переклади[ключ] = англійський текст. Після збірки пишемо його
//  у _site/stories.i18n.json одним файлом.
// ============================================================

const fs = require('fs');
const path = require('path');
const { RenderPlugin } = require('@11ty/eleventy');

module.exports = function (eleventyConfig) {

  eleventyConfig.addPlugin(RenderPlugin);

  // Глобальні акумулятори перекладів: { ключ: "текст" } для кожної мови.
  // EN потрібен для перемикання; UK — для консистентності (повний словник
  // обома мовами, не покладаємось лише на вшитий у HTML дефолт).
  const UK = {};
  const EN = {};
  // Поточний slug історії (ставиться шаблоном перед тілом).
  let curSlug = 'x';
  eleventyConfig.addShortcode('beginStory', (slug) => { curSlug = slug; return ''; });

  // Короткий стабільний хеш рядка (FNV-1a). Дає детермінований ключ:
  // той самий укр-текст -> той самий ключ, незалежно від порядку рендеру.
  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h.toString(36);
  }

  // Зареєструвати пару (укр, англ) під одним ключем у обох словниках.
  // Ключ = slug + хеш укр-тексту.
  function bilingual(uk, en) {
    const key = `story_${curSlug}_${hash(uk)}`.replace(/[^a-z0-9_]/gi, '_');
    UK[key] = uk;
    EN[key] = (en && en.trim()) ? en : uk;
    return { key, uk };
  }

  // ---- Категорії ----
  const CATEGORIES = {
    tribute: { uk: 'Вшанування', en: 'Tribute' },
    maidan:  { uk: 'Майдан',     en: 'Maidan' },
    service: { uk: 'Служба',     en: 'Service' },
    events:  { uk: 'Події',      en: 'Events' },
  };
  eleventyConfig.addGlobalData('categories', CATEGORIES);

  // ---- Дати ----
  const MONTHS = {
    uk: ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'],
    en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  };
  eleventyConfig.addFilter('dateUk', (d) => {
    const dt = new Date(d); return `${dt.getUTCDate()} ${MONTHS.uk[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
  });
  eleventyConfig.addFilter('dateEn', (d) => {
    const dt = new Date(d); return `${MONTHS.en[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
  });

  // =========================================================
  //  ШОРТКОДИ ТІЛА — кожен реєструє переклад і вставляє укр-дефолт
  // =========================================================

  // Абзац: {% p "Текст укр", "Text en" %}
  eleventyConfig.addShortcode('p', (uk, en) => {
    const { key, uk: text } = bilingual(uk, en);
    return `<p data-i18n="${key}">${text}</p>`;
  });

  // Рукописна цитата: {% hw "Текст укр", "Text en" %}
  eleventyConfig.addShortcode('hw', (uk, en) => {
    const { key, uk: text } = bilingual(uk, en);
    return `<p class="handwritten" data-i18n="${key}">${text}</p>`;
  });

  // Бічна заувага / врізка: {% aside "Текст укр", "Text en" %}
  eleventyConfig.addShortcode('aside', (uk, en) => {
    const { key, uk: text } = bilingual(uk, en);
    return `<p class="aside" data-i18n="${key}">${text}</p>`;
  });

  // Звичайний абзац — це текст думки.: {% thought "Текст укр", "Text en" %}
  eleventyConfig.addShortcode('thought', (uk, en) => {
    const { key, uk: text } = bilingual(uk, en);
    return `<p class="thought" data-i18n="${key}">${text}</p>`;
  });

  // Фото: {% photo "/img/..jpg", "підпис укр", "caption en", "portrait" %}
  // Підпис двомовний через i18n; alt теж.
  eleventyConfig.addShortcode('photo', (src, capUk = '', capEn = '', variant = 'portrait') => {
    const mod = variant ? ` story-figure--${variant}` : '';
    let caption = '';
    if (capUk) {
      const { key, uk } = bilingual(capUk, capEn);
      caption = `
    <figcaption class="story-figure-caption" data-i18n="${key}">${uk}</figcaption>`;
    }
    return `<figure class="story-figure${mod}">
  <div class="story-figure-img">
    <img src="${src}" alt="${capUk}" loading="lazy" />
  </div>${caption}
</figure>`;
  });

  // Відео Cloudflare: {% video "UID", "підпис укр", "caption en" %}
  eleventyConfig.addShortcode('video', (uid, capUk = '', capEn = '') => {
    const poster = `https://customer-6q7mcuo4a8705uv5.cloudflarestream.com/${uid}/thumbnails/thumbnail.jpg`;
    const src = `https://customer-6q7mcuo4a8705uv5.cloudflarestream.com/${uid}/iframe?poster=${encodeURIComponent(poster)}`;
    let caption = '';
    if (capUk) {
      const { key, uk } = bilingual(capUk, capEn);
      caption = `
    <figcaption class="story-figure-caption" data-i18n="${key}">${uk}</figcaption>`;
    }
    return `<figure class="story-figure story-figure--video">
  <div class="story-figure-video-wrap">
    <iframe src="${src}" title="${capUk}" loading="lazy"
      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
      allowfullscreen></iframe>
  </div>${caption}
</figure>`;
  });

  // Реєстрація перекладів для метаполів (заголовок, лід, автор).
  // {% field "укр", "англ" %} -> повертає ключ; укр-дефолт ставить шаблон.
  eleventyConfig.addShortcode('field', (uk, en) => {
    const { key } = bilingual(uk || '', en || '');
    return key;
  });

  // Реєстрація перекладу під ФІКСОВАНИМ ключем (для заголовків, що
  // використовуються і в навігації, і в каталозі під тим самим ключем).
  // {% regKey "navtitle_slug", "укр", "англ" %}
  eleventyConfig.addShortcode('regKey', (key, uk, en) => {
    UK[key] = uk || '';
    EN[key] = (en && en.trim()) ? en : (uk || '');
    return key;
  });

  // =========================================================
  //  SEO: збирає мета-дані історії з фолбеком і попередженнями.
  //  Обов'язкові поля: seo_description, seo_keywords.
  //  Якщо порожні — підставляє фолбек і друкує застереження
  //  (збірка не падає, але видно, що забув заповнити).
  // =========================================================
  eleventyConfig.addFilter('seoMeta', (data) => {
    const slug = data.page ? data.page.fileSlug : '?';
    const warn = (field) =>
      console.warn(`[SEO] історія "${slug}": не заповнено "${field}" — використано фолбек`);

    const desc = data.seo_description && data.seo_description.trim()
      ? data.seo_description.trim()
      : (warn('seo_description'), (data.lede_uk || ''));

    let keywords = data.seo_keywords;
    if (Array.isArray(keywords)) keywords = keywords.join(', ');
    if (!keywords || !String(keywords).trim()) { warn('seo_keywords'); keywords = ''; }

    return {
      title:     (data.seo_title && data.seo_title.trim()) || data.title_uk || '',
      desc,
      keywords:  String(keywords).trim(),
      ogTitle:   (data.og_title && data.og_title.trim()) || data.seo_title || data.title_uk || '',
      ogImage:   data.og_image || data.image || '',
      canonical: data.canonical || null,
      robots:    data.robots || 'index, follow',
    };
  });

  // =========================================================
  //  КОЛЕКЦІЯ
  // =========================================================
  eleventyConfig.addCollection('stories', (api) =>
    api.getFilteredByGlob('./src/stories/*.md')
      .filter((i) => i.data.published !== false)
      .sort((a, b) => new Date(b.data.date) - new Date(a.data.date)));

  // =========================================================
  //  Після збірки пишемо зібрані переклади (обидві мови) у файл
  // =========================================================
  eleventyConfig.on('eleventy.after', ({ dir }) => {
    const out = path.join(dir.output, 'stories.i18n.json');
    // Структура під lang.js: { "uk": {...}, "en": {...} }
    // uk дублює вшитий у HTML дефолт — для консистентності й надійності
    // (якщо щось перезапише текст, словник дозволяє повернути українську).
    const payload = { uk: UK, en: EN };
    fs.writeFileSync(out, JSON.stringify(payload, null, 2), 'utf-8');
    console.log(`[stories-i18n] Записано uk:${Object.keys(UK).length} / en:${Object.keys(EN).length} -> ${out}`);
  });

  return {
    dir: { input: 'src', includes: '_includes', data: '_data', output: '_site' },
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
    templateFormats: ['md', 'njk', 'html'],
  };
};
