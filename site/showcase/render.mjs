// One server-rendered archive supplies both the static links and the 3D surfaces.
export function showcase({essays, local, es, labels, publication, escape: e}) {
  const cover = item => item.cover === false ? '/art/monogram.svg' : `/essay-covers/${e(item.slug)}.webp`;
  const link = item => `${publication}/p/${e(item.slug)}`;
  const first = essays[0];
  const stack = `<div class="stack"><div class="spines">${essays.slice(0,3).map(item =>
    `<a href="${link(item)}" aria-label="${e(item.title)}" hreflang="en"><img src="${cover(item)}" alt="${e(item.painting)}"><span lang="en">${e(item.title)}</span></a>`
  ).join('')}</div></div>`;

  const objects = home => `<div class="objects">
    <article><a class="item" href="https://filsen.com.ar/" hreflang="es"><div class="piece item0">
      <img class="turnphone" src="/phone/0.webp" draggable="false" alt="">
    </div><span>Filsen</span></a></article>
    <article><a class="item" href="${local('watches')}${home ? '?from=home' : ''}"><div class="piece item1">
      <iframe title="Gärtner Watches" src="/watches?object" tabindex="-1" aria-hidden="true"></iframe>
    </div><span>Gärtner Watches</span></a></article>
    <article><a class="item" href="${local('writing')}"><div class="piece item2">
      <img class="standing" data-title="${e(first.title)}" src="${cover(first)}" alt="">
    </div><span>${labels.writing}</span></a></article>
  </div>`;

  const control = (key, label) => `<button type="button" class="circle ${key}" aria-label="${label}">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 12h16m-7-7 7 7-7 7"/>
    </svg></button>`;
  const gallery = home => `<section class="museum" id="gallery" aria-label="${es ? 'Galería' : 'Gallery'}">
    <div class="wall">${essays.map((item, i) => {
      const offset = i === essays.length - 1 ? -1 : i;
      const visible = Math.abs(offset) <= 1;
      return `<button type="button" class="exhibit${i ? '' : ' central'}" aria-label="${e(item.title)}"
        data-article="${link(item)}" tabindex="${i ? -1 : 0}" style="--ratio:1.25;--offset:${offset};visibility:${visible ? 'visible' : 'hidden'}">
        <span class="frame"><img src="${cover(item)}" alt="${e(item.painting)}" loading="${visible ? 'eager' : 'lazy'}" draggable="false"></span></button>`;
    }).join('')}</div>
    <div class="label"><a class="artname" lang="en" href="${link(first)}">${e(first.title)}</a>
      <div class="arrows">${control('prev',es ? 'Obra anterior' : 'Previous painting')}${control('next',es ? 'Obra siguiente' : 'Next painting')}</div>
    </div>
    <div class="credit" aria-live="polite" lang="en">${e(first.painting)}</div>
    ${home ? `<a class="archive-link" href="${local('writing')}">${es ? 'Todos los ensayos' : 'All essays'}</a>` : ''}
  </section>`;
  return {stack, objects, gallery};
}
