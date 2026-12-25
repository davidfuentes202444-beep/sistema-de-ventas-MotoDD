const firebaseConfig = {
  apiKey: "AIzaSyAX1cITerUE-NMopEtxIG5jWxL5eFlM_lg",
  authDomain: "base-de-datos-motodd-ventas.firebaseapp.com",
  projectId: "base-de-datos-motodd-ventas",
  storageBucket: "base-de-datos-motodd-ventas.firebasestorage.app",
  messagingSenderId: "339407010189",
  appId: "1:339407010189:web:cf46bc787d4794ea6da5c4",
  measurementId: "G-CR1Q48ELYZ"
};

const ROLE_PASSWORDS = {
  vendedor: '1234',
  cajera: '5678',
  admin: '9999'
};

const NEGOCIO = {
  nombre: 'MOTO REPUESTOS JESUS DD',
  rif: 'J-50448098-3',
  direccion: [
    'CALLE CAJIGAL DEL VALLE CASA NRO 09',
    'BARRIO LOS CARDONES SAN ANDRES',
    'CARACAS DISTRITO CAPITAL',
    'ZONA POSTAL 1040'
  ],
  logo: 'logo.png'
};

const CATEGORIAS = [
  'Aceites y Lubricantes',
  'Frenos',
  'Transmisión y Cadena',
  'Motor',
  'Eléctrico',
  'Cauchos y Tripas',
  'Filtros',
  'Accesorios',
  'Repuestos Generales'
];

const METODOS_PAGO = [
  'Efectivo USD',
  'Efectivo Bs',
  'Pago Móvil',
  'Punto de Venta',
  'Zelle',
  'Cashea'
];

const DEFAULT_STATE = {
  tasa: 50.00,
  vendedores: ['Nara', 'Lucy', 'David'],
  productos: [
    { id: 'P-001', nombre: 'Aceite Motul 3000 20W50', categoria: 'Aceites y Lubricantes', stock: 24, min: 5, costo: 6.5, precio: 9.5 },
    { id: 'P-002', nombre: 'Pastillas de Freno Delanteras', categoria: 'Frenos', stock: 12, min: 4, costo: 4.0, precio: 7.0 },
    { id: 'P-003', nombre: 'Kit de Arrastre Reforzado', categoria: 'Transmisión y Cadena', stock: 3, min: 4, costo: 18.0, precio: 28.0 },
    { id: 'P-004', nombre: 'Bujía NGK Original', categoria: 'Eléctrico', stock: 30, min: 6, costo: 2.0, precio: 3.5 }
  ],
  clientes: [
    { cedula: 'V-12345678', nombre: 'Carlos Pérez', telefono: '0414-1234567', ubicacion: 'El Valle, Caracas', notas: 'Cliente frecuente' }
  ],
  cola: [],
  ventas: [],
  correlativo: 1
};

let db = null;
let STATE_DOC = null;
let _currentState = cloneDefault();

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function normalizeState(raw) {
  const base = cloneDefault();
  const data = (raw && typeof raw === 'object') ? raw : {};
  return {
    tasa: Number(data.tasa) > 0 ? Number(data.tasa) : base.tasa,
    vendedores: Array.isArray(data.vendedores) && data.vendedores.length ? data.vendedores : base.vendedores,
    productos: Array.isArray(data.productos) ? data.productos : base.productos,
    clientes: Array.isArray(data.clientes) ? data.clientes : base.clientes,
    cola: Array.isArray(data.cola) ? data.cola : [],
    ventas: Array.isArray(data.ventas) ? data.ventas : [],
    correlativo: Number(data.correlativo) > 0 ? Number(data.correlativo) : 1
  };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseNum(val, fallback = 0) {
  const n = Number(String(val ?? '').replace(',', '.').trim());
  return Number.isFinite(n) ? n : fallback;
}

function exigirPasswordRol(rol, tituloRol, onSuccess) {
  const sessionKey = `pos_auth_${rol}`;
  const appContent = document.getElementById('app-content');
  const loginRoot = document.getElementById('login-root');

  if (sessionStorage.getItem(sessionKey) === 'ok') {
    if (loginRoot) loginRoot.innerHTML = '';
    if (appContent) appContent.style.display = 'block';
    onSuccess();
    return;
  }

  if (appContent) appContent.style.display = 'none';
  if (!loginRoot) return;

  loginRoot.innerHTML = `
    <div class="login-box">
      <h2>Acceso ${escapeHtml(tituloRol)}</h2>
      <p style="color:#6b7280;font-size:0.9rem;margin:0 0 12px;">Ingresa la contraseña del módulo.</p>
      <label for="pass-input">Contraseña</label>
      <input id="pass-input" type="password" autocomplete="current-password" placeholder="••••••••">
      <div class="login-error" id="pass-error"></div>
      <button id="pass-btn" style="width:100%;">Entrar</button>
    </div>
  `;

  const input = document.getElementById('pass-input');
  const btn = document.getElementById('pass-btn');
  const err = document.getElementById('pass-error');

  function intentar() {
    if (input.value === ROLE_PASSWORDS[rol]) {
      sessionStorage.setItem(sessionKey, 'ok');
      loginRoot.innerHTML = '';
      if (appContent) appContent.style.display = 'block';
      onSuccess();
    } else {
      err.textContent = 'Contraseña incorrecta.';
      input.select();
    }
  }

  btn.addEventListener('click', intentar);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') intentar();
  });
  input.focus();
}

function cerrarSesionRol(rol) {
  sessionStorage.removeItem(`pos_auth_${rol}`);
  location.reload();
}

function initFirebase() {
  if (typeof firebase === 'undefined') throw new Error('No cargó el SDK de Firebase.');
  if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  STATE_DOC = db.collection('sistema_pos').doc('estado_general');
}

function startRealtimeSync(onUpdate) {
  initFirebase();
  STATE_DOC.onSnapshot((doc) => {
    if (doc.exists) {
      _currentState = normalizeState(doc.data());
    } else {
      _currentState = cloneDefault();
      STATE_DOC.set(_currentState, { merge: true }).catch(err => console.error('Error inicializando doc:', err));
    }
    if (typeof onUpdate === 'function') onUpdate(_currentState);
  }, (err) => {
    console.error('Error Firestore:', err);
    const el = document.getElementById('estado-sync');
    if (el) el.textContent = 'Sin conexión Firebase';
  });
}

function loadState() {
  return _currentState;
}

function saveState(state) {
  const normalized = normalizeState(state);
  _currentState = normalized;
  if (!STATE_DOC) return;
  STATE_DOC.set(normalized, { merge: true }).catch(err => {
    console.error('Error guardando:', err);
    alert('No se pudo guardar en Firebase. Revisa conexión o reglas.');
  });
}

function fillCategoriasSelect(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = CATEGORIAS.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
}

function fmt(n) {
  return Number(n || 0).toFixed(2);
}

function buscarClientePorCedula(cedulaInput) {
  const q = (cedulaInput || '').trim().toUpperCase();
  return loadState().clientes.find(c => String(c.cedula || '').toUpperCase() === q) || null;
}

function agregarProducto(data) {
  const state = normalizeState(loadState());
  if (!data.id || !data.nombre) return { ok: false, msg: 'Código y nombre son obligatorios.' };
  const codigo = data.id.trim().toUpperCase();
  if (state.productos.some(p => String(p.id || '').toUpperCase() === codigo)) {
    return { ok: false, msg: 'Ya existe un producto con ese código.' };
  }
  state.productos.push({
    id: codigo,
    nombre: data.nombre.trim(),
    categoria: data.categoria,
    stock: Math.max(0, Math.floor(parseNum(data.stock, 0))),
    min: Math.max(0, Math.floor(parseNum(data.min, 3))),
    costo: Math.max(0, parseNum(data.costo, 0)),
    precio: Math.max(0, parseNum(data.precio, 0))
  });
  saveState(state);
  return { ok: true };
}

function buildTicketHtml(v) {
  const fechaObj = new Date(v.fecha);
  const fecha = fechaObj.toLocaleDateString('es-VE');
  const hora = fechaObj.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
  const dirHtml = NEGOCIO.direccion.map(line => escapeHtml(line)).join('<br>');

  return `
    <div style="text-align:left;color:#000;">
      <img src="${escapeHtml(NEGOCIO.logo)}" alt="${escapeHtml(NEGOCIO.nombre)}" class="ticket-logo">
      <div class="ticket-center">
        <div class="ticket-bold">${escapeHtml(NEGOCIO.nombre)}</div>
        <div>RIF: ${escapeHtml(NEGOCIO.rif)}</div>
        <div style="font-size:10px;margin-top:2px;">${dirHtml}</div>
      </div>
      <div class="ticket-line"></div>
      <div>C.I./RIF: ${escapeHtml(v.cliente?.cedula || 'CONTADO')}</div>
      <div>CLIENTE: ${escapeHtml(v.cliente?.nombre || 'CONSUMIDOR FINAL')}</div>
      <div>Vendedor: ${escapeHtml(v.vendedor || '')}</div>
      <div class="ticket-row"><span>Nro.: ${escapeHtml(v.nro)}</span></div>
      <div class="ticket-row">
        <span>FECHA: ${escapeHtml(fecha)}</span>
        <span>HORA: ${escapeHtml(hora)}</span>
      </div>
      <div class="ticket-line"></div>
      ${(v.items || []).map(i => `
        <div class="ticket-row">
          <span>${i.cant}x ${escapeHtml(i.nombre)}</span>
          <span>${fmt(i.precio * i.cant)}</span>
        </div>
      `).join('')}
      <div class="ticket-line"></div>
      <div class="ticket-total">
        <span>TOTAL</span>
        <span>${fmt(v.totalUsd)}</span>
      </div>
      ${(v.pagos || []).map(p => `
        <div class="ticket-row">
          <span>${escapeHtml(p.metodo)}</span>
          <span>${fmt(p.monto)}</span>
        </div>
      `).join('')}
      <div class="ticket-line"></div>
      <div class="ticket-small-note">no da derecho a crédito fiscal</div>
    </div>
  `;
}
