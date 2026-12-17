import {showcase} from './showcase/render.mjs';
import fs from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {XLogo} from '@phosphor-icons/react/dist/ssr/XLogo';
import {LinkedinLogo} from '@phosphor-icons/react/dist/ssr/LinkedinLogo';
import {ThreadsLogo} from '@phosphor-icons/react/dist/ssr/ThreadsLogo';
import {EnvelopeSimple} from '@phosphor-icons/react/dist/ssr/EnvelopeSimple';
import {themeSwitch} from './theme.mjs';
import {renderBody} from '../vendor/paideia-framework/build/site-build.js';

const essays = JSON.parse(fs.readFileSync(new URL('../content/essays.json', import.meta.url), 'utf8'));
const styles = fs.readFileSync(new URL('./personal.css', import.meta.url), 'utf8');
const editionStyles = fs.readFileSync(new URL('./showcase/edition.css', import.meta.url), 'utf8');
const publication = 'https://lautarogartner.substack.com';

// Emit static icons at build time. The public pages need no React runtime.
const icon = (component, weight = 'regular') =>
  renderToStaticMarkup(createElement(component, {size:22, weight, 'aria-hidden':true}));
const icons = {
  X: icon(XLogo),
  Substack: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M1 1h22v3H1zm0 5h22v3H1zm0 5h22v13l-11-6-11 6z"/></svg>',
  LinkedIn: icon(LinkedinLogo, 'fill'),
  Threads: icon(ThreadsLogo),
  Email: icon(EnvelopeSimple)
};

export function personalPages({site, path, graph, escape: e, copy, preferences}) {
  return ['en', 'es'].flatMap(lang => {
    const es = lang === 'es';
    const local = route => path(lang, route);
    const email = copy[lang].contact.email;
    const labels = es
      ? {writing:'Ensayos', projects:'Proyectos', about:'Sobre mí', contact:'Contacto', work:'Trabajemos juntos'}
      : {writing:'Writing', projects:'Projects', about:'About', contact:'Contact', work:'Work with me'};
    const work = `<a href="${local('work')}">${es ? 'Trabajemos juntos' : 'Work with me'}</a>`;
    const intro = es
      ? 'Escribo sobre tecnología, negocios y economía.'
      : site.description;
    const date = new Intl.DateTimeFormat(es ? 'es-AR' : 'en-US', {
      day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
    });
    const list = (items, archive = false) => `<ol class="essays ${archive ? 'archive' : 'selected'}" reversed>${items.map((item, index) => `
      <li><a href="${publication}/p/${e(item.slug)}" hreflang="en">
        ${item.cover === false ? '' : `<img src="/essay-covers/${e(item.slug)}.webp" width="800" height="560"
          alt="${e(item.painting)}" title="${e(item.painting)}" loading="${index >= 3 ? 'lazy' : 'eager'}">`}
        <div>
          <span class="metadata">${String(item.number).padStart(3, '0')} <span aria-hidden="true">/</span> <time datetime="${item.date}">${date.format(new Date(item.date))}</time></span>
          <span class="essay-title" lang="en">${e(item.title)}</span>
          ${archive && es && item.summaryEs ? `<p>${e(item.summaryEs)}</p>`
            : archive && item.summary ? `<p lang="en">${e(item.summary)}</p>` : ''}
        </div>
      </a></li>`).join('')}</ol>`;
    const {stack, objects, gallery} = showcase({essays, local, es, labels, publication, escape:e});
    const edition = '<script type="module" src="/showcase/edition.js"></script>';
    const signup = `<section class="letters">
      <div><h2>${es ? 'Mis ensayos en tu mail' : 'Essays by email'}</h2>
      <p>${es ? 'Te llegan en inglés, por Substack.' : 'Get new essays in your inbox via Substack.'}</p></div>
      <form action="${publication}/subscribe" method="get">
        <input type="email" name="email" required autocomplete="email" aria-label="${es ? 'Tu mail' : 'Your email address'}" placeholder="${es ? 'Tu mail' : 'Your email'}">
        <button type="submit" aria-label="${es ? 'Suscribite en Substack' : 'Subscribe on Substack'}">${es ? 'Suscribite' : 'Subscribe'}</button>
      </form>
    </section>`;
    const networks = [
      ['X', site.authorUrl], ['Substack', publication],
      ['LinkedIn', 'https://www.linkedin.com/in/lautarogartner'],
      ['Threads', 'https://www.threads.com/@lautarogartner_']
    ];
    const socialLinks = networks.map(([name,url]) =>
      `<a href="${e(url)}" aria-label="${name}">${icons[name]}<span>${name}</span></a>`).join('');
    const footerHtml = `<footer class="end" data-privacy-controls>
      <div class="social">${socialLinks}<a href="mailto:${e(email)}" aria-label="Email">${icons.Email}<span>Email</span></a></div>
      <a href="${local('contact')}">${labels.contact}</a>
    </footer>`;
    function page(route, description, html) {
      const title = labels[route] || site.author;
      const alternates = ['en','es'].map(language => ({language, path:path(language, route)}));
      const headerHtml = `<a class="skip" href="#content">${es ? 'Saltar al contenido' : 'Skip to content'}</a>
        <header class="mast">
          <a class="signature" href="${local('')}"><img src="/portrait/lautaro-360.webp" width="42" height="42" alt=""> ${e(site.author)}</a>
          <button hidden class="menu-toggle" type="button" aria-label="${es ? 'Menú' : 'Menu'}" aria-controls="site-menu" aria-expanded="false">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
              <path d="M2 5h16M2 10h16M2 15h16"/><path d="M4 4l12 12M16 4L4 16"/>
            </svg>
          </button>
          <div class="site-menu" id="site-menu">
            <nav aria-label="${es ? 'Principal' : 'Main'}">${['writing','projects','about','contact'].map(key =>
              `<a href="${!route && key === 'projects' ? '#projects' : local(key)}"${key === 'contact' ? ' class="mobile-contact"' : ''}${key === route ? ' aria-current="page"' : ''}>${labels[key]}</a>`).join('')}</nav>
            <div class="social">${socialLinks}</div>
            <div class="languages">${alternates.map(({language, path}) =>
              `<a href="${path}" lang="${language}" hreflang="${language}" aria-label="${language === 'en' ? 'English' : 'Español'}"${language === lang ? ' aria-current="page"' : ''}>${language.toUpperCase()}</a>`).join(' / ')}</div>
            ${themeSwitch(lang)}
          </div>
          <script>
            (() => {
              const mast = document.currentScript.closest('header');
              const toggle = mast.querySelector('.menu-toggle');
              const expanded = () => toggle.getAttribute('aria-expanded') === 'true';
              const setOpen = open => toggle.setAttribute('aria-expanded', String(open));
              toggle.addEventListener('click', () => setOpen(!expanded()));
              mast.addEventListener('keydown', event => {
                if (event.key === 'Escape' && expanded()) {
                  setOpen(false);
                  toggle.focus();
                }
              });
              document.addEventListener('click', event => {
                if (expanded() && (event.target === mast || !mast.contains(event.target))) setOpen(false);
              });
              document.addEventListener('focusin', event => {
                if (expanded() && !mast.contains(event.target)) setOpen(false);
              });
              matchMedia('(max-width: 720px)').addEventListener('change', () => setOpen(false));
              window.addEventListener('pageshow', event => {
                if (event.persisted) setOpen(false);
              });
              toggle.hidden = false;
            })();
          </script>
        </header>`;
      const data = graph(lang, route, title);
      const person = data['@graph'].find(node => node['@type'] === 'Person');
      person.jobTitle = es ? 'Emprendedor y desarrollador de software' : 'Entrepreneur and software builder';
      person.description = intro;
      person.sameAs.push(publication, 'https://www.threads.com/@lautarogartner_');
      return {
        path:local(route), title, description, body:description, tokenSummary:description,
        seoTitle:route ? `${title} | ${site.author}` : site.author, language:lang, alternates,
        structuredData:data, shell:'full', styles:preferences + '\n' + styles + (['','writing','projects','about'].includes(route) ? editionStyles : ''), headerHtml, html, footerHtml
      };
    }

    const home = page('', intro, `
      <section class="intro">
        <div class="hello"><h1>${es ? 'Hola, soy Lautaro.' : 'Hi, I’m Lautaro.'}</h1>
          <p>${e(intro)}</p>
          <div class="actions"><a href="#gallery">${es ? 'Leer ensayos' : 'Read my essays'}</a>${work}</div>
        </div>${stack}
      </section>
      <section id="projects" class="homeProjects"><h2>${labels.projects}</h2>${objects(true)}</section>
      ${gallery(true)}${signup}${edition}`);
    const archive = es ? 'En Substack podés leerlos completos, en inglés.' : 'Essays on technology, business and economics, published on Substack.';
    const writing = page('writing', archive, `
      <section class="inner"><h1>${labels.writing}</h1>${gallery(false)}${list(essays, true)}</section>${signup}${edition}`);
    const projects = page('projects', es ? 'Proyectos de Lautaro Gärtner.' : 'Projects by Lautaro Gärtner.', `
      <section class="inner"><h1>${labels.projects}</h1>${objects(false)}</section>${edition}`);
    const bio = site.pages.find(item => item.path === local('about'));
    const about = bio && page('about', bio.description, `
      <section class="inner bio"><div><h1>${labels.about}</h1>${renderBody(bio.body)}</div>
      <img src="/portrait/lautaro-640.webp" width="640" height="800" alt="Lautaro Gärtner"></section>`);
    function messagePage(route, heading, intro, prompt) {
      return page(route, intro, `
        <section class="intro correspondence">
          <h1>${heading}</h1>
          <p>${intro}</p>
          <form data-contact-form data-kind="${route}" data-contact-language="${lang}" method="post" action="/api/enquiry">
            <label>${es ? 'Tu nombre' : 'Name'}
              <input name="name" autocomplete="name" required maxlength="120" pattern=".*\\S.*">
            </label>
            <label>${es ? 'Tu mail' : 'Email'}
              <input type="email" name="email" autocomplete="email" required maxlength="254" pattern=".+@.+\\..+">
            </label>
            <label class="message">${prompt}
              <textarea name="project" rows="5" required maxlength="3000"></textarea>
            </label>
            <label class="trap" aria-hidden="true">Company<input name="company" tabindex="-1" autocomplete="off"></label>
            <div class="send">
              <button type="submit" disabled>${es ? 'Enviar mensaje' : 'Send message'}</button>
              <a href="mailto:${e(email)}">${e(email)}</a>
            </div>
            <p class="contact-status" role="status" tabindex="-1"></p>
            <noscript>${es ? 'Con JavaScript desactivado, escribime por mail.' : 'With JavaScript off, please email me directly.'}</noscript>
          </form>
        </section>
        <script defer src="/contact.js?v=12"></script>`);
    }
    const contact = messagePage('contact', es ? 'Escribime.' : 'Get in touch.',
      es ? 'En español o en inglés, como prefieras.' : 'English or Spanish, whichever you prefer.',
      es ? 'Mensaje' : 'Message');
    const workPage = messagePage('work', es ? '¿Qué tenés en mente?' : 'What do you have in mind?',
      es ? 'Con un par de líneas alcanza. Te respondo por mail.' : 'A few lines are enough. I’ll get back to you by email.',
      es ? 'Tu proyecto' : 'Your project');
    // Keep bookmarked assessment sections and their campaign parameters together.
    if (!es) {
      const legacyLinks = `<script>
        if (['#discuss', '#example', '#questions'].includes(location.hash)) {
          location.replace('/assessment' + location.search + location.hash);
        }
      </script>`;
      home.html += legacyLinks;
      workPage.html = legacyLinks + workPage.html;
    }
    return [home, writing, projects, about, contact, workPage].filter(Boolean);
  });
}
