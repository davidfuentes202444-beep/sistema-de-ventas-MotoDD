// =========================================================
// CONFIGURACIÓN COMPARTIDA Y DATOS (LISTO PARA FIREBASE)
// =========================================================
const STORAGE_KEY = 'pos_jesus_dd_v2';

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
  cola: [],     // Pedidos enviados por Vendedora esperando cobro en Caja
  ventas: [],   // Ventas ya cobradas
  correlativo: 1
};

// NOTA: Cuando conectes Firebase, solo reemplazaremos loadState() y saveState()
function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
    return structuredClone(DEFAULT_STATE);
  }
  return JSON.parse(raw);
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
  const state = loadState();
  const q = cedulaInput.trim().toUpperCase();
  return state.clientes.find(c => c.cedula.toUpperCase() === q) || null;
}

function agregarProducto(data) {
  const state = loadState();
  if (!data.id || !data.nombre) return { ok: false, msg: 'Código y nombre son obligatorios.' };
  const exists = state.productos.find(p => p.id.toUpperCase() === data.id.toUpperCase());
  if (exists) return { ok: false, msg: 'Ya existe un producto con ese código.' };
  state.productos.push({
    id: data.id.trim().toUpperCase(),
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
