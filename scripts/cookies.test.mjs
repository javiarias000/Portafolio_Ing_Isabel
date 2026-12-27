import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { initCookies, leerDecision, ocultarTexto } from '../site/js/cookies.js';
const raiz = new URL('../', import.meta.url), leer = f => fs.readFileSync(new URL(f, raiz), 'utf8');

function pagina({ id = 'G-PRUEBA123', guardado = null, cookie = '' } = {}) {
  const nodo = (hidden = true) => ({ hidden, focos: 0, ev: {}, addEventListener(t, f) { this.ev[t] = f; }, focus() { this.focos++; }, clic() { this.ev.click(); } });
  const n = { cookies: nodo(), 'cookies-si': nodo(false), 'cookies-no': nodo(false), 'cookies-abrir': nodo() };
  const datos = new Map(guardado ? [['midea-cookies', guardado]] : []), scripts = [], borradas = [];
  const doc = {
    querySelector: () => (id ? { getAttribute: () => id } : null), getElementById: i => n[i], createElement: () => ({}), head: { append: s => scripts.push(s.src) },
    get cookie() { return cookie; }, set cookie(v) { borradas.push(v); }
  };
  const win = { localStorage: { getItem: k => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) } };
  return { n, win, scripts, borradas, datos, medicion: initCookies(win, doc) };
}
const eventos = w => (w.dataLayer || []).map(a => [...a]).filter(a => a[0] === 'event');

test('primera visita: aparece el aviso y no se carga ni se envía nada', () => {
  const p = pagina(); p.medicion.evento('whatsapp_click');
  assert.equal(p.n.cookies.hidden, false); assert.deepEqual(p.scripts, []); assert.equal(p.win.dataLayer, undefined);
});
test('rechazar: se recuerda, no se carga nada y no se vuelve a preguntar', () => {
  const p = pagina(); p.n['cookies-no'].clic(); p.medicion.evento('whatsapp_click');
  assert.deepEqual(p.scripts, []); assert.equal(p.n.cookies.hidden, true);
  const q = pagina({ guardado: p.datos.get('midea-cookies') }); assert.equal(q.n.cookies.hidden, true); assert.deepEqual(q.scripts, []);
});
test('aceptar: carga Google Analytics una sola vez, con la cookie limitada a esta página', () => {
  const p = pagina(); p.n['cookies-si'].clic(); p.medicion.evento('whatsapp_click', { link_location: 'inicio' });
  assert.deepEqual(p.scripts, ['https://www.googletagmanager.com/gtag/js?id=G-PRUEBA123']);
  const cfg = p.win.dataLayer.map(a => [...a]).find(a => a[0] === 'config');
  assert.equal(cfg[2].cookie_domain, 'none'); assert.equal(cfg[2].allow_google_signals, false);
  assert.equal(eventos(p.win).length, 1);
  assert.deepEqual(pagina({ guardado: p.datos.get('midea-cookies') }).scripts.length, 1);
});
test('cambiar de idea desde el pie: deja de medir y borra las cookies de Google', () => {
  const p = pagina({ guardado: JSON.stringify({ v: 'si', t: Date.now() }), cookie: '_ga=1; _ga_PRUEBA123=2; otra=3' });
  p.n['cookies-abrir'].clic(); assert.equal(p.n.cookies.hidden, false); assert.equal(p.n['cookies-no'].focos, 1);
  p.n['cookies-no'].clic(); p.medicion.evento('whatsapp_click');
  assert.equal(eventos(p.win).length, 0); assert.equal(p.win['ga-disable-G-PRUEBA123'], true);
  assert.deepEqual(p.borradas.map(c => c.split('=')[0]), ['_ga', '_ga_PRUEBA123']); assert.equal(p.n['cookies-abrir'].focos, 1);
});
test('la decisión vence a los 6 meses y un dato dañado no rompe la página', () => {
  const con = v => ({ getItem: () => v });
  assert.equal(leerDecision(con(JSON.stringify({ v: 'si', t: Date.now() - 181 * 864e5 }))), '');
  assert.equal(leerDecision(con('{malo')), ''); assert.equal(leerDecision(null), '');
});
test('sin ID de medición no hay aviso', () => { const p = pagina({ id: '' }); assert.equal(p.n.cookies.hidden, true); assert.equal(p.n['cookies-abrir'].hidden, true); });
test('durante el clic, el enlace de WhatsApp no muestra el nombre escrito; al abrirse, sí lo lleva', () => {
  const oyentes = [], win = { addEventListener: (t, f, captura) => oyentes.push([!!captura, f]) };
  const enlace = { href: 'https://wa.me/593987738663?text=Ana', contains: x => x === enlace }; ocultarTexto(enlace, win);
  const lanzar = captura => oyentes.filter(o => o[0] === captura).forEach(o => o[1]({ target: enlace }));
  lanzar(true); assert.equal(enlace.href, 'https://wa.me/593987738663');
  lanzar(false); assert.equal(enlace.href, 'https://wa.me/593987738663?text=Ana');
});
test('la política de seguridad permite Google Analytics y el Dockerfile trae el ID público', () => {
  const csp = leer('nginx-security.conf');
  assert.match(csp, /script-src [^;]*https:\/\/www\.googletagmanager\.com/); assert.match(csp, /connect-src [^;]*https:\/\/\*\.google-analytics\.com/);
  assert.match(leer('Dockerfile'), /ARG GA_ID="G-[A-Z0-9]{4,15}"/);
});
