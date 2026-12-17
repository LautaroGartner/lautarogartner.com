import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {escape} from '../site/presentation.mjs';

const {outputDirectory, redirects} = JSON.parse(fs.readFileSync('vercel.json'));
const files = fs.readdirSync(outputDirectory, {recursive:true});
const read = file => fs.readFileSync(path.join(outputDirectory,file), 'utf8');
const personal = ['/','/writing','/projects','/about','/contact','/es','/es/writing','/es/projects','/es/about','/es/contact','/work','/es/work'];
const visible = personal;
const routes = [...visible,'/assessment','/privacy','/thank-you'];
const watchRoutes = ['/watches','/es/watches'];
const htmlFile = route => path.join(route.slice(1), 'index.html');

test('only personal pages, the consulting funnel, support pages and admin ship', () => {
  const pages = files.filter(file => file.endsWith('.html')).sort();
  assert.deepEqual(pages, ['404.html','admin/index.html',...routes.map(htmlFile),...watchRoutes.map(htmlFile)].sort());
  for (const file of files) {
    assert.doesNotMatch(file, /^(archive|services|articles|social|downloads|demo)(\/|$)/);
    if (file.startsWith('work/')) assert.equal(file,'work/index.html');
  }
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(match[1]).pathname), visible);
  assert.deepEqual(JSON.parse(read('context.json')).pages.map(page=>page.path), visible);
  assert.doesNotMatch(read('llms.txt'), /\/archive|\/services|\/thank-you|\/privacy/);
  for (const route of ['/assessment','/privacy','/thank-you']) assert.match(read(htmlFile(route)), /name="robots" content="noindex,follow"/);
  assert.ok(!redirects.some(rule=>[...routes,...watchRoutes].includes(rule.source)));
  assert.ok(redirects.some(rule=>rule.source==='/more-clients' && rule.destination==='/assessment'));
});

test('release navigation, anchors and assets resolve within the allowlist', () => {
  for (const file of [...routes.map(htmlFile),...watchRoutes.map(htmlFile),'404.html']) {
    const html = read(file);
    for (const [,link] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
      const {pathname,hash} = new URL(link,'https://www.lautarogartner.com/');
      const target = link.startsWith('#') ? file : path.extname(pathname) ? pathname.slice(1) : htmlFile(pathname);
      assert.ok(files.includes(target),file+' → '+link);
      if (hash) assert.ok(read(target).includes('id="'+hash.slice(1)+'"'), file+' → '+link);
    }
  }
});

test('watch scenes and the phone turntable ship complete in both languages', () => {
  for (const route of watchRoutes) {
    const html = read(htmlFile(route));
    assert.match(html, /content="noindex,nofollow,noarchive" name="robots"/);
    assert.match(html, /src="\/showcase\/watch.js"/);
    assert.ok(html.includes('href="'+route.replace('watches','projects')+'" id="return"'));
  }
  for (const file of ['calibre.bin','object.webp','face.webp','face-m.webp','back.webp','back-m.webp','layers.webp','layers-m.webp']) {
    assert.ok(files.includes('watches/media/'+file),file);
  }
  for (const part of ['Cierre puente','Cierre ala 12','Cierre ala 06']) assert.ok(read('showcase/watch.js').includes(part));
  for (let i=0;i<72;i++) assert.ok(files.includes('phone/'+i+'.webp'));
});

test('personal pages have localized navigation, real essays and a Substack signup', () => {
  const essays = JSON.parse(fs.readFileSync('content/essays.json'));
  assert.ok(essays.length >= 5);
  assert.equal(new Set(essays.map(essay=>essay.slug)).size, essays.length);
  for (const route of personal) {
    const html = read(htmlFile(route));
    assert.ok(html.includes('<html lang="'+(route.startsWith('/es')?'es':'en')+'">'));
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    assert.equal((html.match(/rel="alternate" hreflang=/g)||[]).length,2);
    assert.doesNotMatch(html, /Under construction|data-application|motion-shell\.js|route-boot\.js/);
    if (['/', '/es', '/writing', '/es/writing'].includes(route)) {
      const expected = route.endsWith('writing') ? essays : essays.slice(0,3);
      const section = route.endsWith('writing')
        ? html.match(/<ol class="essays archive"[\s\S]*?<\/ol>/)[0]
        : html.match(/<div class="spines">[\s\S]*?<\/div>/)[0];
      const gallery = html.match(/<section class="museum"[\s\S]*?<\/section>/)[0];
      const urls = essays.map(item=>'https://lautarogartner.substack.com/p/'+item.slug);
      assert.deepEqual([...gallery.matchAll(/data-article="([^"]+)"/g)].map(m=>m[1]),urls);
      assert.deepEqual([...gallery.matchAll(/<img src="([^"]+)"/g)].map(m=>m[1]),
        essays.map(item=>item.cover === false ? '/art/monogram.svg' : '/essay-covers/'+item.slug+'.webp'));
      assert.ok(gallery.includes('class="artname" lang="en" href="'+urls[0]+'"'));
      assert.deepEqual([...section.matchAll(/href="https:\/\/lautarogartner\.substack\.com\/p\/([^"]+)"/g)].map(m=>m[1]),expected.map(item=>item.slug));
      const illustrated = expected.filter(item => item.cover !== false);
      assert.deepEqual([...section.matchAll(/src="\/essay-covers\/([^"]+)\.webp"/g)].map(m=>m[1]),illustrated.map(item=>item.slug));
      for (const essay of illustrated) {
        assert.ok(files.includes('essay-covers/' + essay.slug + '.webp'));
        assert.ok(html.includes('alt="' + escape(essay.painting) + '"'));
      }
      if (route.endsWith('writing')) {
        for (const essay of expected) {
          const summary = (route.startsWith('/es') && essay.summaryEs) || essay.summary;
          if (summary) assert.ok(html.includes(escape(summary)));
        }
      }
      assert.match(html,/form action="https:\/\/lautarogartner.substack.com\/subscribe" method="get"/);
      assert.match(html,/type="email" name="email" required/);
    }
  }
  assert.match(read('index.html'), /<h1>Hi, I’m Lautaro\.<\/h1>/);
  assert.match(read('es/index.html'), /<h1>Hola, soy Lautaro\.<\/h1>/);
  assert.match(read('index.html'), /href="\/work"/);
  assert.match(read('assessment/index.html'), /id="discuss" tabindex="-1" data-application/);
});

test('mobile menu and footer share the same social destinations on both language versions', () => {
  for (const route of personal) {
    const html = read(htmlFile(route));
    const header = html.match(/<header class="mast">([\s\S]*?)<\/header>/)[1];
    const footer = html.match(/<footer class="end"[^>]*>([\s\S]*?)<\/footer>/)[1];
    assert.match(header, /aria-controls="site-menu" aria-expanded="false"/);
    assert.match(header, /id="site-menu"/);
    for (const name of ['X','Substack','LinkedIn','Threads']) {
      const link = new RegExp('href="(https://[^"]+)" aria-label="' + name + '"');
      assert.match(header, link, route);
      assert.equal(header.match(link)[1], footer.match(link)[1], route);
    }
    const prefix = route.startsWith('/es') ? '/es' : '';
    assert.ok(header.includes('href="' + prefix + '/contact"'));
    assert.ok(footer.includes('href="' + prefix + '/contact"'));
  }
});

test('every public page offers the same three themes before any explicit preference', () => {
  for (const file of [...routes.map(htmlFile),'404.html']) {
    const html = read(file);
    assert.deepEqual([...html.matchAll(/name="theme" value="([^"]+)"/g)].map(m=>m[1]), ['system','light','dark'], file);
    assert.match(html, /value="system"[^>]+ checked>/);
    assert.ok(html.indexOf("matchMedia('(prefers-color-scheme: dark)')") < html.indexOf('<header'));
    assert.doesNotMatch(html.split('<body>')[1], /[→↗]|class="arrow"/);
  }
});

test('bios and homepages stay personal in both languages', () => {
  for (const route of ['/','/es','/about','/es/about']) {
    const html = read(htmlFile(route));
    assert.doesNotMatch(html, /hospitality|hoteler[ií]a/i);
    assert.doesNotMatch(html.replace(/<section id="projects"[\s\S]*?<\/section>/,''), /filsen/i);
  }
  for (const route of ['/','/es','/projects','/es/projects']) {
    assert.equal(read(htmlFile(route)).match(/href="https:\/\/filsen.com.ar\/"/g)?.length, 1);
  }
});

test('work and contact offer one short form and a direct email address in each language', () => {
  for (const prefix of ['', '/es']) {
    assert.ok(read(htmlFile(prefix || '/')).includes('href="' + prefix + '/work"'));
    for (const route of ['work', 'contact']) {
      const html = read(htmlFile(prefix + '/' + route));
      const form = html.match(/<form data-contact-form[^>]*>[\s\S]*?<\/form>/)[0];
      assert.ok(form.includes('data-kind="' + route + '"'));
      assert.ok(form.includes('data-contact-language="' + (prefix ? 'es' : 'en') + '"'));
      assert.match(form, /method="post" action="\/api\/enquiry"/);
      assert.deepEqual([...form.matchAll(/name="(\w+)"[^>]* required/g)].map(m => m[1]), ['name','email','project']);
      assert.match(form, /href="mailto:/);
      assert.match(html, /src="\/contact\.js/);
      assert.doesNotMatch(html, /data-application|growth assessment|evaluación gratuita|name="phone"|name="budget"/i);
    }
  }
});
