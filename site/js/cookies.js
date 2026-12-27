// Medición con Google Analytics solo si la persona acepta. Sin <meta name="ga-id"> no hace nada:
// ni aviso, ni script, ni cookies. La decisión se guarda 6 meses en este navegador.
const CLAVE = 'midea-cookies', SEIS_MESES = 180 * 24 * 3600;

export function leerDecision(almacen, ahora = Date.now()) {
  try {
    const d = JSON.parse(almacen.getItem(CLAVE));
    return (d.v === 'si' || d.v === 'no') && ahora - d.t < SEIS_MESES * 1000 ? d.v : '';
  } catch { return ''; }
}

export function initCookies(win = window, doc = document) {
  const id = doc.querySelector('meta[name="ga-id"]')?.getAttribute('content') || '';
  const aviso = doc.getElementById('cookies');
  let activa = false, cargada = false;
  const evento = (nombre, datos = {}) => { if (activa) win.gtag('event', nombre, datos); };
  if (!/^G-[A-Z0-9]{4,15}$/.test(id) || !aviso) return { evento };
  let almacen = null; try { almacen = win.localStorage; } catch { /* navegador sin almacenamiento */ }

  const encender = () => {
    activa = true; win['ga-disable-' + id] = false;
    if (cargada) return;
    cargada = true;
    win.dataLayer = win.dataLayer || [];
    win.gtag = function () { win.dataLayer.push(arguments); };
    win.gtag('js', new Date());
    // cookie_domain none: la cookie es solo de esta página, no de todo javlabsautomatic.com
    win.gtag('config', id, { cookie_domain: 'none', cookie_expires: SEIS_MESES, allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = doc.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    doc.head.append(s);
  };
  const apagar = () => {
    activa = false; win['ga-disable-' + id] = true;
    for (const c of doc.cookie.split(';')) {
      const n = c.split('=')[0].trim();
      if (n === '_ga' || n.startsWith('_ga_')) doc.cookie = `${n}=; path=/; max-age=0`;
    }
  };
  const decidir = v => {
    try { almacen?.setItem(CLAVE, JSON.stringify({ v, t: Date.now() })); } catch { /* se preguntará en la próxima visita */ }
    aviso.hidden = true;
    if (v === 'si') encender(); else apagar();
  };
  const abrir = doc.getElementById('cookies-abrir');
  let volver = null;
  doc.getElementById('cookies-si').addEventListener('click', () => { decidir('si'); volver?.focus(); volver = null; });
  doc.getElementById('cookies-no').addEventListener('click', () => { decidir('no'); volver?.focus(); volver = null; });
  if (abrir) {
    abrir.hidden = false;
    abrir.addEventListener('click', () => { volver = abrir; aviso.hidden = false; doc.getElementById('cookies-no').focus(); });
  }
  const previa = leerDecision(almacen);
  if (previa === 'si') encender(); else if (!previa) aviso.hidden = false;
  return { evento };
}

/**
 * Un enlace de WhatsApp con texto escrito por la persona (un nombre) no debe llegar a Analytics, que anota
 * la dirección de cada enlace de salida. Mientras dura el clic el enlace muestra la dirección sin texto; justo antes de
 * que el navegador lo abra vuelve a la completa.
 */
export function ocultarTexto(enlace, win = window) {
  let completa = '';
  const es = e => enlace.contains(e.target);
  win.addEventListener('click', e => { if (es(e)) { completa = enlace.href; enlace.href = completa.split('?')[0]; } }, true);
  win.addEventListener('click', e => { if (es(e) && completa) { enlace.href = completa; completa = ''; } });
}
