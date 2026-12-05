'use strict';

const rooms = [
  {
    title: 'Laboratorio', art: 'lab', accent: '#a1ffd1', panel: '#102a21', clue: 'Libreta', author: 'Celeste', clueAnchor: ['26%', '70%'],
    question: '¿Cuántas bacterias habrá en 3 horas?',
    facts: ['100 al inicio', '+20 % por hora', 'Paso 1 h'], formula: 'dP/dt = 0,2 × P',
    time: 'Hora', columns: ['Bacterias'], keys: ['Cantidad de bacterias'], initial: [100], periods: 3, stepSize: 1,
    rate: ([population]) => [0.2 * population], key: ([population]) => [Math.round(population)],
    instruction: 'Redondea al entero más cercano.',
    hint: ([p]) => `Suma a ${format(p)} el 20 % de ${format(p)}.`,
    solution: 'Cada hora se suma el 20 % de la población actual. Euler da 172,8 bacterias tras 3 horas. La clave redondeada es 173.',
    meter: ([p]) => ({ caption: 'Cultivo', value: `${format(p)} bacterias`, percent: p / 180 * 100 })
  },
  {
    title: 'Cámara de enfriamiento', art: 'cold', accent: '#86e9ff', panel: '#102938', clue: 'Termómetro', author: 'Tomás', clueAnchor: ['20%', '55%'],
    question: '¿Qué temperatura tendrá en 2 minutos?',
    facts: ['80 °C al inicio', 'Ambiente 20 °C', 'Constante 0,1/min', 'Paso 1 min'], formula: 'dT/dt = −0,1 × (T − 20)',
    time: 'Minuto', columns: ['Temperatura (°C)'], keys: ['Temperatura (°C)'], initial: [80], periods: 2, stepSize: 1,
    rate: ([temperature]) => [-0.1 * (temperature - 20)], key: (row) => row,
    instruction: 'Puedes usar coma o punto decimal.',
    hint: ([t]) => `Resta a ${format(t)} °C el 10 % de la diferencia con 20 °C.`,
    solution: 'La diferencia con el ambiente se vuelve más pequeña. En el primer minuto baja 6 °C y en el segundo 5,4 °C. La clave es 68,6.',
    meter: ([t]) => ({ caption: 'Termómetro', value: `${format(t)} °C`, percent: t })
  },
  {
    title: 'Pista de pruebas', art: 'drive', accent: '#ffd08a', panel: '#332416', clue: 'Tablero', author: 'Nahuel', clueAnchor: ['25%', '61%'],
    question: '¿Cuál será su velocidad y posición en 3 segundos?',
    facts: ['Parte del reposo', 'Posición inicial 0 m', 'Aceleración 2 m/s²', 'Paso 1 s'], formula: 'dv/dt = 2 · dx/dt = v',
    time: 'Segundo', columns: ['Velocidad (m/s)', 'Posición (m)'], keys: ['Velocidad (m/s)', 'Posición (m)'], initial: [0, 0], periods: 3, stepSize: 1,
    rate: ([velocity]) => [2, velocity], key: (row) => row,
    instruction: 'Usa los dos valores de la última fila.',
    hint: ([v, x]) => `Suma 2 a la velocidad. Para la posición, usa ${format(x)} + ${format(v)} × 1 con la velocidad anterior.`,
    solution: 'La velocidad aumenta 2 m/s por segundo. Euler explícito usa las velocidades 0, 2 y 4 m/s para actualizar la posición. La clave es 6 m/s y 6 m.',
    meter: ([v, x]) => ({ caption: 'Tablero del vehículo', value: `${format(v)} m/s · ${format(x)} m`, percent: x / 6 * 94 + 3, kind: 'vehicle' })
  },
  {
    title: 'Archivo SIR', art: 'archive', accent: '#ead1ff', panel: '#2c1d36', clue: 'Informe', author: 'Mateo', clueAnchor: ['24%', '65%'],
    question: '¿Cuántas personas estarán infectadas tras un día?',
    facts: ['900 susceptibles', '100 infectadas', '0 recuperadas', '1000 en total', 'β 0,4 · γ 0,1', 'Paso 1 día'],
    formula: 'dI/dt = β × S × I ÷ N − γ × I',
    time: 'Día', columns: ['Infectadas'], keys: ['Personas infectadas'], initial: [100], periods: 1, stepSize: 1,
    rate: ([infected]) => [0.4 * 900 * infected / 1000 - 0.1 * infected], key: (row) => row,
    instruction: 'Usa la estimación del primer día.',
    hint: () => 'Calcula 0,4 × 900 × 100 ÷ 1000. Resta 0,1 × 100 y suma el cambio a las 100 personas infectadas del inicio.',
    solution: 'La transmisión aporta 36 y la recuperación resta 10. Euler suma ese cambio neto de 26 a los 100 infectados iniciales. La clave es 126.',
    meter: ([i]) => ({ caption: 'Estimación SIR', value: `${format(i)} personas`, percent: i / 150 * 100 })
  }
];

const get = (id) => document.getElementById(id);
const decimals = new Intl.NumberFormat('es-BO', { useGrouping: false, maximumFractionDigits: 5 });
const format = (value) => decimals.format(value);
const points = [100, 70, 40];
const maxScore = rooms.length * points[0];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let game;
let clock;

function euler(room) {
  const rows = [room.initial];
  for (let step = 0; step < room.periods; step++) {
    const current = rows[step];
    const rate = room.rate(current);
    rows.push(current.map((value, index) => value + room.stepSize * rate[index]));
  }
  return rows;
}

function inputNumber(raw) {
  const text = raw.trim();
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return NaN;
  return Number(text.replace(',', '.'));
}

function matches(actual, expected) {
  return Math.abs(actual - expected) < 1e-8;
}

function table(room, rows, activeStep = rows.length) {
  const headings = [room.time, ...room.columns].map((label) => `<th scope="col">${label}</th>`).join('');
  const body = rows.map((values, row) => {
    const cells = values.map((value, column) => {
      if (row < activeStep) return `<td data-confirmed="${row > 0}">${format(value)}</td>`;
      if (row > activeStep) return '<td>—</td>';
      return `<td><input class="step-input" inputmode="decimal" autocomplete="off" placeholder="?" aria-label="${room.columns[column]}, paso ${row}"></td>`;
    }).join('');
    return `<tr${row === activeStep ? ' data-current="true" aria-current="step"' : ''}><th scope="row">${format(row * room.stepSize)}</th>${cells}</tr>`;
  }).join('');
  return `<table><thead><tr>${headings}</tr></thead><tbody>${body}</tbody></table>`;
}

function duration() {
  const seconds = Math.floor((performance.now() - game.started) / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function screen(id) {
  for (const name of ['home', 'game', 'end']) get(name).hidden = name !== id;
  window.scrollTo(0, 0);
}

function drawer(open, focus = true) {
  get('challenge').hidden = !open;
  get('arena').dataset.drawer = open ? 'open' : 'closed';
  get('panel-open').setAttribute('aria-expanded', String(open));
  if (!focus) return;
  if (!open) get('panel-open').focus();
  else get(game.attempts === points.length ? 'exhausted-title' : 'question').focus({ preventScroll: true });
}

function refreshProgress() {
  get('progress').innerHTML = rooms.map((_, i) => {
    const status = game.results[i] ?? (i === game.room ? 'active' : 'locked');
    return `<span data-state="${status}"></span>`;
  }).join('');
}

function renderTable(room) {
  get('work-table').innerHTML = table(room, game.rows, game.step);
  get('check-step').hidden = game.step > room.periods;
}

function updateAttempts() {
  const left = points.length - game.attempts;
  get('attempts').textContent = left;
  get('attempt-label').textContent = left === 1 ? 'intento disponible' : 'intentos disponibles';
}

function renderRoom() {
  const room = rooms[game.room];
  game.rows = euler(room);
  game.step = 1;
  game.attempts = 0;
  game.opening = false;
  const area = get('game');
  area.style.setProperty('--accent', room.accent);
  area.style.setProperty('--panel', room.panel);
  area.style.setProperty('--room-art', `var(--${room.art})`);
  area.style.setProperty('--door-art', `var(--door-${room.art})`);
  const [clueX, clueY] = room.clueAnchor;
  area.style.setProperty('--clue-x', clueX);
  area.style.setProperty('--clue-y', clueY);
  get('scene-reading').dataset.art = room.art;
  get('room-title').textContent = room.title;
  get('room-count').textContent = `Sala ${game.room + 1} de ${rooms.length}`;
  get('hint-name').textContent = room.clue;
  get('question').textContent = room.question;
  get('facts').innerHTML = room.facts.map((fact) => `<li>${fact}</li>`).join('');
  get('formula').textContent = room.formula;
  get('formula').closest('details').open = false;
  get('key-instructions').textContent = room.instruction;
  get('key-fields').innerHTML = room.keys.map((label) => `<label>${label}<input inputmode="decimal" autocomplete="off" aria-describedby="key-instructions"></label>`).join('');
  get('aperture').dataset.state = 'closed';
  for (const id of ['instrument', 'scene-reading', 'transition', 'continue', 'exhausted', 'skip-room', 'skip-explanation']) get(id).hidden = true;
  for (const id of ['hint-open', 'panel-open', 'puzzle']) get(id).hidden = false;
  get('skip-solution').textContent = 'Ver solución';
  get('skip-solution').setAttribute('aria-expanded', 'false');
  get('key-feedback').textContent = '';
  get('step-feedback').textContent = '';
  get('scene-status').textContent = '';
  drawer(false, false);
  renderTable(room);
  updateAttempts();
  refreshProgress();
  screen('game');
  get('room-title').focus({ preventScroll: true });
}

function start() {
  if (game) return;
  game = { room: 0, score: 0, started: performance.now(), results: [] };
  get('score').textContent = '0';
  get('timer').textContent = '00:00';
  clock = window.setInterval(() => { get('timer').textContent = duration(); }, 1000);
  renderRoom();
}

function showInstrument(room, row) {
  const instrument = get('instrument');
  const { caption, value, percent, kind } = room.meter(row);
  instrument.dataset.kind = kind ?? 'normal';
  get('instrument-caption').textContent = caption;
  get('instrument-value').textContent = value;
  get('instrument-fill').style.width = `${percent}%`;
  instrument.style.setProperty('--meter', `${percent}%`);
  instrument.hidden = false;
  const reading = get('scene-reading');
  reading.style.setProperty('--level', `${percent}%`);
  if (room.art === 'lab') reading.style.setProperty('--sample-scale', row[0] / room.initial[0]);
  reading.hidden = false;
}

function reviewStep(event) {
  event.preventDefault();
  const room = rooms[game.room];
  if (game.opening || game.attempts === points.length || game.step > room.periods) return;
  const fields = [...get('work-table').querySelectorAll('input')];
  const expected = game.rows[game.step];
  const incorrect = fields.findIndex((input, column) => !matches(inputNumber(input.value), expected[column]));
  if (incorrect !== -1) {
    get('step-feedback').dataset.tone = 'warning';
    get('step-feedback').textContent = 'Revisa esta fila. El objeto con ? tiene una pista.';
    fields[incorrect].setAttribute('aria-invalid', 'true');
    fields[incorrect].select();
    fields[incorrect].focus();
    return;
  }
  game.step++;
  renderTable(room);
  showInstrument(room, expected);
  get('step-feedback').dataset.tone = 'ok';
  get('step-feedback').textContent = game.step > room.periods ? 'Tabla lista. Prueba tu clave.' : 'Correcto. Completa la siguiente fila.';
  (get('work-table').querySelector('input') ?? get('key-fields').querySelector('input')).focus();
}

function hint() {
  const room = rooms[game.room];
  const current = game.rows[Math.min(game.step - 1, room.periods - 1)];
  get('hint-title').textContent = room.clue;
  get('hint-author').textContent = `— ${room.author}`;
  get('hint-text').textContent = game.step > room.periods ? room.instruction : room.hint(current);
  const book = get('hint-card');
  book.hidden = false;
  book.showModal();
}

function closeHint(returnToChallenge) {
  const book = get('hint-card');
  book.close();
  book.hidden = true;
  if (returnToChallenge) drawer(true);
}

function unlock() {
  game.opening = true;
  game.results[game.room] = 'solved';
  const earned = points[game.attempts - 1];
  game.score += earned;
  get('score').textContent = game.score;
  get('instrument').hidden = true;
  get('scene-reading').hidden = true;
  get('panel-open').hidden = true;
  get('hint-open').hidden = true;
  get('transition').hidden = false;
  get('scene-status').textContent = `Clave correcta · +${earned} puntos`;
  drawer(false, false);
  get('aperture').dataset.state = 'unlocking';
  refreshProgress();
  window.setTimeout(() => {
    get('aperture').dataset.state = 'open';
    get('continue').hidden = false;
    get('continue').textContent = game.room === rooms.length - 1 ? 'Salir de la estación →' : 'Continuar →';
    get('continue').focus({ preventScroll: true });
  }, reducedMotion.matches ? 0 : 1100);
}

function solution(room, rows) {
  return `<p>${room.solution}</p><div class="table-wrap">${table(room, rows)}</div>`;
}

function exhaust(room) {
  get('puzzle').hidden = true;
  get('exhausted').hidden = false;
  get('skip-room').hidden = false;
  get('skip-room').textContent = game.room === rooms.length - 1 ? 'Terminar recorrido →' : 'Saltar sala →';
  get('skip-explanation').innerHTML = solution(room, game.rows);
  get('exhausted-title').focus({ preventScroll: true });
}

function tryKey(event) {
  event.preventDefault();
  if (game.opening || game.attempts === points.length) return;
  const room = rooms[game.room];
  const fields = [...get('key-fields').querySelectorAll('input')];
  const entered = fields.map((input) => inputNumber(input.value));
  const invalid = entered.findIndex((value) => !Number.isFinite(value));
  fields.forEach((input) => input.removeAttribute('aria-invalid'));
  if (invalid !== -1) {
    get('key-feedback').textContent = 'Completa la clave con números.';
    fields[invalid].setAttribute('aria-invalid', 'true');
    fields[invalid].focus();
    return;
  }
  const expected = room.key(game.rows.at(-1));
  const incorrect = entered.findIndex((value, index) => !matches(value, expected[index]));
  game.attempts++;
  updateAttempts();
  if (incorrect === -1) unlock();
  else if (game.attempts === points.length) exhaust(room);
  else {
    get('key-feedback').textContent = 'Revisa la clave.';
    fields[incorrect].setAttribute('aria-invalid', 'true');
    fields[incorrect].select();
    fields[incorrect].focus();
  }
}

function finish() {
  clearInterval(clock);
  const solved = game.results.filter((state) => state === 'solved').length;
  get('end-title').textContent = solved === rooms.length ? '¡Escapaste!' : 'Llegaste a la salida';
  get('final-score').textContent = `${game.score} / ${maxScore}`;
  get('final-solved').textContent = `${solved} de ${rooms.length}`;
  get('final-time').textContent = duration();
  get('review-list').innerHTML = rooms.map((room) => `<details><summary>${room.title}</summary>${solution(room, euler(room))}</details>`).join('');
  screen('end');
  get('end-title').focus({ preventScroll: true });
}

function advance() {
  if (game.room + 1 === rooms.length) finish();
  else {
    game.room++;
    renderRoom();
  }
}

get('start').addEventListener('click', start);
get('guide-open').addEventListener('click', () => get('guide').showModal());
get('guide-close').addEventListener('click', () => get('guide').close());
get('guide-play').addEventListener('click', () => { get('guide').close(); start(); });
get('panel-open').addEventListener('click', () => drawer(true));
get('panel-close').addEventListener('click', () => drawer(false));
get('hint-open').addEventListener('click', hint);
get('hint-close').addEventListener('click', () => closeHint(false));
get('hint-return').addEventListener('click', () => closeHint(true));
get('hint-card').addEventListener('cancel', (event) => { event.preventDefault(); closeHint(false); });
get('step-form').addEventListener('submit', reviewStep);
get('key-form').addEventListener('submit', tryKey);
get('continue').addEventListener('click', () => { if (!get('continue').hidden) advance(); });
get('skip-room').addEventListener('click', () => { game.results[game.room] = 'skipped'; advance(); });
get('skip-solution').addEventListener('click', () => {
  const explanation = get('skip-explanation');
  explanation.hidden = !explanation.hidden;
  get('skip-solution').textContent = explanation.hidden ? 'Ver solución' : 'Ocultar solución';
  get('skip-solution').setAttribute('aria-expanded', String(!explanation.hidden));
});
get('review-open').addEventListener('click', () => get('review').showModal());
get('review-close').addEventListener('click', () => get('review').close());
get('restart').addEventListener('click', () => {
  game = undefined;
  screen('home');
  get('home-title').focus({ preventScroll: true });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !get('challenge').hidden && !document.querySelector('dialog[open]')) drawer(false);
});
