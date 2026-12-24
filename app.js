const firebaseConfig = {
  apiKey: "AIzaSyAX1cITerUE-NMopEtxIG5jWxL5eFlM_lg",
  authDomain: "base-de-datos-motodd-ventas.firebaseapp.com",
  projectId: "base-de-datos-motodd-ventas",
  storageBucket: "base-de-datos-motodd-ventas.firebasestorage.app",
  messagingSenderId: "339407010189",
  appId: "1:339407010189:web:cf46bc787d4794ea6da5c4",
  measurementId: "G-CR1Q48ELYZ"
};

// URLs únicas por rol
const URL_KEYS = {
  vendedor: 'VEND-DD99',
  cajera: 'CAJA-DD88',
  admin: 'ADMIN-DD77'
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

function validarAccesoRol(rol) {
  const params = new URLSearchParams(window.location.search);
  const key = params.get('key');
  if (key && key === URL_KEYS[rol]) return true;

  document.body.innerHTML = `
    <div class="bloqueo">
      <h2>Acceso restringido</h2>
      <p style="color:#6b7280;">Este módulo solo se abre desde su enlace único asignado.</p>
    </div>
  `;
  return false;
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
      _currentState = { ...cloneDefault(), ...doc.data() };
    } else {
      _currentState = cloneDefault();
      STATE_DOC.set(_currentState).catch(err => console.error('Error inicializando doc:', err));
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
  _currentState = state;
  if (!STATE_DOC) return;
  STATE_DOC.set(state).catch(err => {
    console.error('Error guardando:', err);
    alert('No se pudo guardar en Firebase. Revisa conexión o reglas.');
  });
}

function fillCategoriasSelect(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = CATEGORIAS.map(c => `<option value="${c}">${c}</option>`).join('');
}

function fmt(n) {
  return Number(n || 0).toFixed(2);
}

function buscarClientePorCedula(cedulaInput) {
  const q = (cedulaInput || '').trim().toUpperCase();
  return loadState().clientes.find(c => c.cedula.toUpperCase() === q) || null;
}

function agregarProducto(data) {
  const state = loadState();
  if (!data.id || !data.nombre) return { ok: false, msg: 'Código y nombre son obligatorios.' };
  const codigo = data.id.trim().toUpperCase();
  if (state.productos.some(p => p.id.toUpperCase() === codigo)) {
    return { ok: false, msg: 'Ya existe un producto con ese código.' };
  }
  state.productos.push({
    id: codigo,
    nombre: data.nombre.trim(),
    categoria: data.categoria,
    stock: Number(data.stock || 0),
    min: Number(data.min || 3),
    costo: Number(data.costo || 0),
    precio: Number(data.precio || 0)
  });
  saveState(state);
  return { ok: true };
}

function eliminarVendedor(nombre) {
  const state = loadState();
  const limpio = (nombre || '').trim();
  if (!limpio) return { ok: false, msg: 'Selecciona un vendedor.' };
  if (state.vendedores.length <= 1) {
    return { ok: false, msg: 'Debe quedar al menos un vendedor activo.' };
  }
  state.vendedores = state.vendedores.filter(v => v !== limpio);
  saveState(state);
  return { ok: true };
}
