import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { TEMPORADAS, FOTO, ALT_OG, temporada, soloTemporada, anio } from './temporada.mjs';
const raiz = new URL('../', import.meta.url), tpl = fs.readFileSync(new URL('site/index.html', raiz), 'utf8');
const ec = s => new Date(s + '-05:00'); // hora de Ecuador

test('la temporada cambia en la fecha de Ecuador, no en la de UTC', () => {
  const casos = [['2026-10-31T23:59:59', 'todo-el-ano'], ['2026-11-01T00:00:00', 'navidad'], ['2026-12-25T23:59:59', 'navidad'], ['2026-12-26T00:00:00', 'san-valentin'], ['2027-01-01T12:00:00', 'san-valentin'], ['2027-02-14T23:59:59', 'san-valentin'], ['2027-02-15T00:00:00', 'todo-el-ano']];
  for (const [f, t] of casos) assert.equal(temporada(ec(f), ''), t, f);
  assert.equal(anio(ec('2026-12-31T23:00:00')), '2026');
});
test('TEMPORADA fuerza la portada y un nombre equivocado detiene el build', () => {
  assert.equal(temporada(ec('2027-07-01T00:00:00'), 'navidad'), 'navidad'); assert.throws(() => temporada(new Date(), 'verano'), /desconocida/);
  assert.throws(() => soloTemporada('<!--t:verano-->x<!--/t-->', 'navidad'), /desconocida/);
});
for (const t of TEMPORADAS) test(`portada ${t}: completa, sin marcas sueltas y con enlaces correctos`, () => {
  const h = soloTemporada(tpl, t).replaceAll('%%ANIO%%', '2026');
  assert.doesNotMatch(h, /<!--\/?t[:-]|<!--\/t-->/);
  assert.equal((h.match(/<h1[ >]/g) || []).length, 1); assert.equal((h.match(/class="noel"/g) || []).length, 1); assert.equal((h.match(/class="feat"/g) || []).length, 1); assert.equal((h.match(/class="tile"/g) || []).length, 7);
  assert.equal((h.match(/name="description"/g) || []).length, 1); assert.equal((h.match(/og:description/g) || []).length, 1); assert.equal((h.match(/\|priority\}\}/g) || []).length, 1);
  const d = h.match(/name="description" content="([^"]+)"/)[1]; assert.ok(d.length >= 80 && d.length <= 160, d.length);
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  for (const [, id] of h.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
  for (const [, msg, href] of h.matchAll(/data-wa="([^"]+)" href="([^"]+)"/g)) assert.equal(decodeURIComponent(href.split('?text=')[1] ?? encodeURIComponent(msg)), msg);
  const [, pre, href] = h.match(/data-wa-engrave="([^"]+)" href="([^"]+)"/); assert.equal(decodeURIComponent(href.split('?text=')[1]), pre + 'Jorge H.');
  assert.ok(fs.existsSync(new URL('assets/src/' + FOTO[t], raiz))); assert.ok(ALT_OG[t]);
});
test('fuera de Navidad no quedan textos ni fotos navideñas en portada, sección y pedido', () => {
  for (const t of ['san-valentin', 'todo-el-ano']) {
    const h = soloTemporada(tpl, t).replace(/<section class="section about"[\s\S]*?<\/section>/, '').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
    assert.doesNotMatch(h, /navid|nacimiento/i);
    if (t === 'todo-el-ano') assert.doesNotMatch(h, /valent[ií]n|14 de febrero/i);
  }
});
