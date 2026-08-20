const toggle = document.getElementById('nav-toggle');
const nav = document.getElementById('nav');

toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});

nav.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

const PRODUCTOS = [
  { id: 'entero', nombre: 'Pollo entero', precio: 180 },
  { id: 'medio', nombre: 'Medio pollo', precio: 100 },
  { id: 'papas', nombre: 'Papas fritas', precio: 50 },
  { id: 'ensalada', nombre: 'Ensalada', precio: 40 },
  { id: 'refresco', nombre: 'Refresco embotellado', precio: 25 },
];

const cantidades = Object.fromEntries(PRODUCTOS.map((p) => [p.id, 0]));
const contenedor = document.getElementById('pedido-productos');
const totalEl = document.getElementById('pedido-total');
const waBtn = document.getElementById('wa-pedido');
const WA_BASE = 'https://wa.me/528112345678?text=';

contenedor.innerHTML = PRODUCTOS.map(
  (p) => `
  <div class="prod-row" data-id="${p.id}">
    <span class="prod-nombre">${p.nombre}</span>
    <span class="prod-precio">$${p.precio}</span>
    <span class="prod-qty">
      <button type="button" data-accion="menos" aria-label="Quitar uno">−</button>
      <output>0</output>
      <button type="button" data-accion="mas" aria-label="Agregar uno">+</button>
    </span>
  </div>`
).join('');

function total() {
  return PRODUCTOS.reduce((s, p) => s + p.precio * cantidades[p.id], 0);
}

function actualizar() {
  contenedor.querySelectorAll('.prod-row').forEach((row) => {
    row.querySelector('output').textContent = cantidades[row.dataset.id];
  });
  totalEl.textContent = `$${total()}`;

  const items = PRODUCTOS.filter((p) => cantidades[p.id] > 0);
  if (items.length) {
    const msg =
      'Hola Don Cuco, quiero pedir para recoger: ' +
      items.map((p) => `${cantidades[p.id]} ${p.nombre}`).join(', ') +
      `. Total $${total()}.`;
    waBtn.href = WA_BASE + encodeURIComponent(msg);
  } else {
    waBtn.href = WA_BASE + encodeURIComponent('Hola Don Cuco, quiero hacer un pedido para recoger');
  }
}

contenedor.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-accion]');
  if (!btn) return;
  const id = btn.closest('.prod-row').dataset.id;
  cantidades[id] = Math.max(0, Math.min(99, cantidades[id] + (btn.dataset.accion === 'mas' ? 1 : -1)));
  actualizar();
});
actualizar();

function calcularRecogida(ahora = new Date()) {
  const t = new Date(ahora.getTime() + 30 * 60000);
  const abrir = (d) => {
    const x = new Date(d);
    x.setHours(11, 0, 0, 0);
    return x;
  };
  let r = t;
  const hora = t.getHours() + t.getMinutes() / 60;
  if (t.getDay() === 6) {
    r = abrir(t);
    r.setDate(r.getDate() + 1);
  } else if (hora < 11) {
    r = abrir(t);
  } else if (hora >= 21) {
    r = abrir(t);
    r.setDate(r.getDate() + 1);
    if (r.getDay() === 6) r.setDate(r.getDate() + 1);
  }
  return { recogida: r, ajustado: r.getTime() !== t.getTime() };
}

const fmtFecha = (d) => {
  const s = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const fmtHora = (d) => new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true }).format(d);

const form = document.getElementById('pedido-form');
const errorEl = document.getElementById('form-error');
const conf = document.getElementById('pedido-confirmacion');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nombre = document.getElementById('f-nombre').value.trim();
  const telefono = document.getElementById('f-telefono').value.trim();
  const email = document.getElementById('f-email').value.trim();
  const notas = document.getElementById('f-notas').value.trim();
  const items = PRODUCTOS.filter((p) => cantidades[p.id] > 0);

  if (!nombre || !telefono || items.length === 0) {
    errorEl.hidden = false;
    return;
  }
  errorEl.hidden = true;

  const { recogida, ajustado } = calcularRecogida();
  const monto = total();
  const lineas = items.map((p) => `${cantidades[p.id]} x ${p.nombre} ($${p.precio * cantidades[p.id]})`);

  form.hidden = true;
  conf.hidden = false;
  document.getElementById('conf-texto').textContent =
    `Gracias, ${nombre}. Recoge tu pedido el ${fmtFecha(recogida)} a las ${fmtHora(recogida)}.` +
    (ajustado ? ' (Estamos fuera de horario en este momento: lo tendremos listo al abrir.)' : '');
  document.getElementById('conf-total').textContent = `Total a pagar: $${monto}`;
  document.getElementById('conf-correo').textContent = email
    ? `Te enviamos la confirmación a ${email}.`
    : 'Tu pedido ya llegó a nuestra bandeja.';

  const payload = {
    _subject: `Nuevo pedido de ${nombre} — $${monto}`,
    _template: 'table',
    _captcha: 'false',
    _autoresponse:
      `Gracias por tu pedido a Pollos Asados Don Cuco.\n` +
      `Pedido: ${lineas.join(', ')}.\nTotal a pagar: $${monto}.\n` +
      `Recoge: ${fmtFecha(recogida)} a las ${fmtHora(recogida)}.\n` +
      `Calle Agustín Melgar, entre Adolfo Prieto e Isaac Garza, Col. Obrera, Monterrey.`,
    Nombre: nombre,
    'Teléfono': telefono,
    Email: email || '—',
    Pedido: lineas.join('\n'),
    Notas: notas || '—',
    'Total a pagar': `$${monto}`,
    'Hora de recogida': `${fmtFecha(recogida)} ${fmtHora(recogida)}`,
  };

  try {
    const res = await fetch('https://formsubmit.co/ajax/dlrica0@gmail.com', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(res.status);
  } catch {
    document.getElementById('conf-correo').textContent =
      'No pudimos enviar el pedido por correo; llámanos al 81 1234 5678 para confirmarlo.';
  }
});

document.getElementById('conf-otro').addEventListener('click', () => {
  conf.hidden = true;
  form.hidden = false;
  form.reset();
  Object.keys(cantidades).forEach((k) => (cantidades[k] = 0));
  actualizar();
});
