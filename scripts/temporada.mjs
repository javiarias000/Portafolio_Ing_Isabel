// Temporada de la portada. El build elige sola por fecha; TEMPORADA=navidad|san-valentin|todo-el-ano la fuerza.
// En site/index.html cada bloque lleva su marca: <!--t:san-valentin,todo-el-ano-->…<!--/t-->
export const TEMPORADAS = ['navidad', 'san-valentin', 'todo-el-ano'];
// Foto de la portada y de la imagen al compartir (assets/src/) de cada temporada.
const CAJA_CORAZON = 'fb/122102832854693206-0.jpg';
export const FOTO = { navidad: 'hero-navidad.jpg', 'san-valentin': CAJA_CORAZON, 'todo-el-ano': CAJA_CORAZON };
export const ALT_OG = { navidad: 'cajitas sorpresa de MDF con nacimiento navideño', 'san-valentin': 'caja en forma de corazón con rosas y chocolates', 'todo-el-ano': 'caja en forma de corazón con rosas y chocolates' };

const enEcuador = fecha => new Date(fecha.getTime() - 5 * 36e5).toISOString(); // UTC-5 todo el año
export const anio = (fecha = new Date()) => enEcuador(fecha).slice(0, 4);

export function temporada(fecha = new Date(), forzada = process.env.TEMPORADA || '') {
  if (forzada) { if (!TEMPORADAS.includes(forzada)) throw new Error(`TEMPORADA desconocida: ${forzada}. Usa ${TEMPORADAS.join(', ')}`); return forzada; }
  const dia = enEcuador(fecha).slice(5, 10);
  if (dia >= '11-01' && dia <= '12-25') return 'navidad';
  if (dia >= '12-26' || dia <= '02-14') return 'san-valentin';
  return 'todo-el-ano';
}

// Deja solo los bloques de la temporada activa.
export const soloTemporada = (html, activa) => html.replace(/<!--t:([a-z,-]+)-->([\s\S]*?)<!--\/t-->/g, (_, lista, cuerpo) => {
  const ids = lista.split(','); const mala = ids.find(i => !TEMPORADAS.includes(i));
  if (mala) throw new Error('bloque con temporada desconocida: ' + mala);
  return ids.includes(activa) ? cuerpo : '';
});
