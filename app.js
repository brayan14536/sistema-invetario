/* =========================================================
   HILO — Control de Inventario Textil
   Vanilla JS + localStorage. Sin backend.
========================================================= */

const KEYS = { products:'hilo_products', categories:'hilo_categories', movements:'hilo_movements', session:'hilo_session' };

const USERS = [
  { username:'admin',    password:'admin123',    role:'admin',    name:'María Torres' },
  { username:'ana',      password:'ana123',       role:'empleado', name:'Ana Gómez' },
  { username:'luis',     password:'luis123',      role:'empleado', name:'Luis Ramírez' }
];

const REASONS = {
  entrada: ['Compra a proveedor', 'Devolución de cliente', 'Ajuste de inventario'],
  salida:  ['Venta', 'Pérdida / daño', 'Ajuste de inventario', 'Devolución a proveedor']
};

let state = { products:[], categories:[], movements:[], session:null, view:'dashboard', confirmCb:null };

/* ---------------- PERSISTENCE ---------------- */
function load(){
  state.products   = JSON.parse(localStorage.getItem(KEYS.products)   || 'null') || [];
  state.categories = JSON.parse(localStorage.getItem(KEYS.categories) || 'null') || [];
  state.movements  = JSON.parse(localStorage.getItem(KEYS.movements)  || 'null') || [];
  state.session     = JSON.parse(localStorage.getItem(KEYS.session)   || 'null');
  if(state.products.length === 0 && state.categories.length === 0){ seed(); save(); }
}
function save(){
  localStorage.setItem(KEYS.products, JSON.stringify(state.products));
  localStorage.setItem(KEYS.categories, JSON.stringify(state.categories));
  localStorage.setItem(KEYS.movements, JSON.stringify(state.movements));
}
function saveSession(){ localStorage.setItem(KEYS.session, JSON.stringify(state.session)); }

function seed(){
  state.categories = ['Camisetas','Pantalones','Vestidos','Chaquetas','Accesorios'];
  const now = Date.now();
  state.products = [
    mkProduct('Camiseta cuello redondo', 'Camisetas', 'M', 'Blanco', 39900, 42, 15),
    mkProduct('Camiseta manga larga', 'Camisetas', 'L', 'Negro', 49900, 8, 10),
    mkProduct('Jean recto clásico', 'Pantalones', '32', 'Azul', 129900, 20, 8),
    mkProduct('Pantalón jogger', 'Pantalones', 'M', 'Gris', 89900, 3, 6),
    mkProduct('Vestido midi lino', 'Vestidos', 'S', 'Beige', 159900, 12, 5),
    mkProduct('Chaqueta denim', 'Chaquetas', 'M', 'Azul', 189900, 6, 6),
    mkProduct('Bufanda tejida', 'Accesorios', 'Única', 'Rojo', 34900, 25, 10),
    mkProduct('Gorra bordada', 'Accesorios', 'Única', 'Negro', 29900, 0, 8)
  ];
  const u1 = USERS[0], u2 = USERS[1];
  function day(offset){ const d = new Date(now - offset*86400000); return d.toISOString(); }
  state.movements = [
    mkMove(state.products[0].id,'entrada',50,'Compra a proveedor',u1,day(28),'Pedido inicial'),
    mkMove(state.products[0].id,'salida',8,'Venta',u2,day(20),''),
    mkMove(state.products[1].id,'entrada',15,'Compra a proveedor',u1,day(25),''),
    mkMove(state.products[1].id,'salida',7,'Venta',u2,day(14),''),
    mkMove(state.products[2].id,'entrada',25,'Compra a proveedor',u1,day(24),''),
    mkMove(state.products[2].id,'salida',5,'Venta',u2,day(9),''),
    mkMove(state.products[3].id,'entrada',9,'Compra a proveedor',u1,day(18),''),
    mkMove(state.products[3].id,'salida',6,'Venta',u2,day(5),''),
    mkMove(state.products[4].id,'entrada',14,'Compra a proveedor',u1,day(15),''),
    mkMove(state.products[4].id,'salida',2,'Venta',u2,day(3),''),
    mkMove(state.products[7].id,'entrada',8,'Compra a proveedor',u1,day(12),''),
    mkMove(state.products[7].id,'salida',8,'Venta',u2,day(1),'Se agotó talla única')
  ];
}
function skuFrom(name){
  const base = name.replace(/[^a-zA-Z ]/g,'').split(' ').filter(Boolean).slice(0,2).map(w=>w.slice(0,3).toUpperCase()).join('-');
  return base + '-' + Math.floor(100+Math.random()*900);
}
function productImage(name, category){
  const label = encodeURIComponent((name.split(' ').slice(0,2).join(' ') || category || 'Producto').replace(/\s+/g,'+'));
  return `https://via.placeholder.com/320x240/20304D/FFFFFF?text=${label}`;
}
function mkProduct(name,category,size,color,price,stock,minStock){
  return { id:'p_'+Math.random().toString(36).slice(2,9), name, category, size, color, sku: skuFrom(name), price, stock, minStock, image: productImage(name, category), createdAt: new Date().toISOString() };
}
function mkMove(productId,type,qty,reason,user,date,note){
  return { id:'m_'+Math.random().toString(36).slice(2,9), productId, type, qty, reason, note: note||'', username:user.username, userName:user.name, date };
}

/* ---------------- AUTH ---------------- */
document.getElementById('loginForm').addEventListener('submit', e=>{
  e.preventDefault();
  const u = document.getElementById('loginUser').value.trim().toLowerCase();
  const p = document.getElementById('loginPass').value;
  const found = USERS.find(x=>x.username===u && x.password===p);
  const errBox = document.getElementById('loginError');
  if(!found){
    errBox.classList.remove('d-none');
    errBox.querySelector('span').textContent = 'Usuario o contraseña incorrectos.';
    return;
  }
  errBox.classList.add('d-none');
  state.session = { username:found.username, name:found.name, role:found.role };
  saveSession();
  boot();
});
document.getElementById('logoutBtn').addEventListener('click', ()=>{
  state.session = null;
  localStorage.removeItem(KEYS.session);
  document.getElementById('appShell').classList.add('d-none');
  document.getElementById('loginScreen').classList.remove('d-none');
  document.getElementById('loginForm').reset();
});
document.getElementById('menuToggle').addEventListener('click', ()=> document.getElementById('sidebar').classList.toggle('open'));

/* ---------------- NAV ---------------- */
const NAV_ITEMS = [
  { id:'dashboard',  label:'Panel',        icon:'bi-speedometer2', roles:['admin'] },
  { id:'products',   label:'Productos',    icon:'bi-tags',         roles:['admin'] },
  { id:'inventory',  label:'Inventario',   icon:'bi-boxes',        roles:['admin','empleado'] },
  { id:'movements',  label:'Movimientos',  icon:'bi-arrow-left-right', roles:['admin','empleado'] },
  { id:'reports',    label:'Reportes',     icon:'bi-bar-chart',    roles:['admin'] }
];

function boot(){
  document.getElementById('loginScreen').classList.add('d-none');
  document.getElementById('appShell').classList.remove('d-none');
  document.getElementById('sideUserName').textContent = state.session.name;
  document.getElementById('sideUserRole').textContent = state.session.role === 'admin' ? 'Administrador' : 'Empleado';
  renderSideNav();
  navigate(state.session.role === 'admin' ? 'dashboard' : 'inventory');
}
function renderSideNav(){
  const nav = document.getElementById('sideNav');
  nav.innerHTML = NAV_ITEMS.filter(i=>i.roles.includes(state.session.role)).map(i=>
    `<div class="nav-link" data-view="${i.id}"><i class="bi ${i.icon}"></i>${i.label}</div>`
  ).join('');
  nav.querySelectorAll('.nav-link').forEach(el=>el.addEventListener('click', ()=> navigate(el.dataset.view)));
}
const VIEW_META = {
  dashboard:{title:'Panel de estadísticas', sub:'Resumen general del inventario'},
  products:{title:'Productos', sub:'Crea, edita y elimina productos del catálogo'},
  inventory:{title:'Inventario', sub:'Consulta del stock disponible'},
  movements:{title:'Movimientos', sub:'Entradas y salidas de mercancía'},
  reports:{title:'Reportes', sub:'Bajo stock, valor de inventario y más movidos'}
};
function navigate(view){
  state.view = view;
  document.querySelectorAll('.side-nav .nav-link').forEach(el=> el.classList.toggle('active', el.dataset.view===view));
  document.getElementById('viewTitle').textContent = VIEW_META[view].title;
  document.getElementById('viewSubtitle').textContent = VIEW_META[view].sub;
  document.getElementById('sidebar').classList.remove('open');
  const renderers = { dashboard:renderDashboard, products:renderProducts, inventory:renderInventory, movements:renderMovements, reports:renderReports };
  renderers[view]();
}

/* ---------------- HELPERS ---------------- */
const fmtCOP = n => '$' + Number(n||0).toLocaleString('es-CO');
const fmtDate = iso => new Date(iso).toLocaleDateString('es-CO', {day:'2-digit',month:'short',year:'numeric'});
const catColorClass = cat => { const idx = state.categories.indexOf(cat); return 'tag-c' + (((idx<0?0:idx))%6); };
function tagBadge(cat){ return `<span class="tag-badge ${catColorClass(cat)}">${escapeHtml(cat||'Sin categoría')}</span>`; }
function stockBadge(p){
  if(p.stock<=0) return `<span class="stock-badge stock-zero">Agotado</span>`;
  if(p.stock<=p.minStock) return `<span class="stock-badge stock-low">Bajo · ${p.stock}</span>`;
  return `<span class="stock-badge stock-ok">${p.stock} u.</span>`;
}
function escapeHtml(s){ return String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function toast(msg, type='ok'){
  const host = document.getElementById('toastHost');
  const el = document.createElement('div');
  el.className = 'hilo-toast ' + (type==='err'?'err':'ok');
  el.innerHTML = `<i class="bi ${type==='err'?'bi-x-circle':'bi-check-circle'}"></i><span>${escapeHtml(msg)}</span>`;
  host.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; setTimeout(()=>el.remove(),250); }, 2600);
}
function askConfirm(text, cb){
  document.getElementById('confirmText').textContent = text;
  state.confirmCb = cb;
  new bootstrap.Modal(document.getElementById('confirmModal')).show();
}
document.getElementById('confirmActionBtn').addEventListener('click', ()=>{
  if(state.confirmCb) state.confirmCb();
  bootstrap.Modal.getInstance(document.getElementById('confirmModal')).hide();
});
function productById(id){ return state.products.find(p=>p.id===id); }
function isAdmin(){ return state.session.role === 'admin'; }

/* ================= DASHBOARD ================= */
function renderDashboard(){
  const totalProducts = state.products.length;
  const totalValue = state.products.reduce((s,p)=> s + p.stock*p.price, 0);
  const lowStock = state.products.filter(p=> p.stock<=p.minStock);
  const now = new Date();
  const movesThisMonth = state.movements.filter(m=>{ const d=new Date(m.date); return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear(); });

  const moveCounts = {};
  state.movements.forEach(m=> moveCounts[m.productId] = (moveCounts[m.productId]||0) + m.qty);
  const topMoved = Object.entries(moveCounts).sort((a,b)=>b[1]-a[1]).slice(0,5)
    .map(([pid,qty])=>({ p: productById(pid), qty })).filter(x=>x.p);

  // last 6 months chart data
  const months = [];
  for(let i=5;i>=0;i--){ const d = new Date(now.getFullYear(), now.getMonth()-i, 1); months.push(d); }
  const chartData = months.map(d=>{
    const inQty = state.movements.filter(m=> m.type==='entrada' && sameMonth(new Date(m.date), d)).reduce((s,m)=>s+m.qty,0);
    const outQty = state.movements.filter(m=> m.type==='salida' && sameMonth(new Date(m.date), d)).reduce((s,m)=>s+m.qty,0);
    return { label: d.toLocaleDateString('es-CO',{month:'short'}), inQty, outQty };
  });
  const maxQty = Math.max(1, ...chartData.map(c=>Math.max(c.inQty,c.outQty)));

  document.getElementById('viewContainer').innerHTML = `
    <div class="row g-3 mb-3">
      <div class="col-6 col-lg-3"><div class="kpi-card"><div class="kpi-label">Productos activos</div><div class="kpi-value">${totalProducts}</div><div class="kpi-sub">${state.categories.length} categorías</div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi-card"><div class="kpi-label">Valor de inventario</div><div class="kpi-value" style="font-size:1.5rem;">${fmtCOP(totalValue)}</div><div class="kpi-sub">Al costo de venta</div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi-card"><div class="kpi-label">Bajo stock</div><div class="kpi-value" style="color:var(--clay)">${lowStock.length}</div><div class="kpi-sub">Requieren reposición</div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi-card"><div class="kpi-label">Movimientos del mes</div><div class="kpi-value">${movesThisMonth.length}</div><div class="kpi-sub">Entradas y salidas</div></div></div>
    </div>
    <div class="row g-3">
      <div class="col-lg-7">
        <div class="panel">
          <div class="panel-title">Entradas vs. salidas (últimos 6 meses)
            <span class="small mono"><span class="legend-dot" style="background:var(--sage)"></span>Entradas
             <span class="legend-dot ms-3" style="background:var(--clay)"></span>Salidas</span>
          </div>
          <div class="chart-wrap">
            ${chartData.map(c=>`
              <div class="chart-col">
                <div class="chart-bars">
                  <div class="bar bar-in" style="height:${Math.round(c.inQty/maxQty*120)}px" title="Entradas: ${c.inQty}"></div>
                  <div class="bar bar-out" style="height:${Math.round(c.outQty/maxQty*120)}px" title="Salidas: ${c.outQty}"></div>
                </div>
                <div class="lbl">${c.label}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>
      <div class="col-lg-5">
        <div class="panel h-100">
          <div class="panel-title">Productos con bajo stock</div>
          ${lowStock.length===0 ? `<div class="empty-state"><i class="bi bi-emoji-smile"></i>Todo el inventario está en buen nivel</div>` :
          `<div class="table-wrap"><table class="hilo-table"><tbody>
            ${lowStock.slice(0,6).map(p=>`<tr><td>${escapeHtml(p.name)}<br>${tagBadge(p.category)}</td><td class="text-end">${stockBadge(p)}</td></tr>`).join('')}
          </tbody></table></div>`}
        </div>
      </div>
    </div>
    <div class="row g-3 mt-1">
      <div class="col-12">
        <div class="panel">
          <div class="panel-title">Productos con más movimientos</div>
          ${topMoved.length===0 ? `<div class="empty-state"><i class="bi bi-graph-up"></i>Aún no hay movimientos registrados</div>` :
          `<div class="table-wrap"><table class="hilo-table"><thead><tr><th>Producto</th><th>Categoría</th><th>SKU</th><th class="text-end">Unidades movidas</th></tr></thead><tbody>
            ${topMoved.map(x=>`<tr><td>${escapeHtml(x.p.name)}</td><td>${tagBadge(x.p.category)}</td><td class="mono">${x.p.sku}</td><td class="text-end mono fw-semibold">${x.qty}</td></tr>`).join('')}
          </tbody></table></div>`}
        </div>
      </div>
    </div>
  `;
}
function sameMonth(a,b){ return a.getMonth()===b.getMonth() && a.getFullYear()===b.getFullYear(); }

/* ================= PRODUCTOS (admin) ================= */
let productFilters = { q:'', category:'' };
function renderProducts(){
  document.getElementById('viewContainer').innerHTML = `
    <div class="panel">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div class="filter-bar mb-0">
          <input class="form-control" id="prodSearch" placeholder="Buscar por nombre o SKU..." value="${escapeHtml(productFilters.q)}">
          <select class="form-select" id="prodCatFilter"><option value="">Todas las categorías</option>${state.categories.map(c=>`<option value="${escapeHtml(c)}" ${productFilters.category===c?'selected':''}>${escapeHtml(c)}</option>`).join('')}</select>
        </div>
        <div class="d-flex gap-2">
          <button class="btn btn-outline-secondary btn-sm" id="openCategoryModal"><i class="bi bi-bookmark me-1"></i>Categorías</button>
          <button class="btn btn-denim btn-sm" id="openNewProduct"><i class="bi bi-plus-lg me-1"></i>Nuevo producto</button>
        </div>
      </div>
      <div class="table-wrap"><table class="hilo-table">
        <thead><tr><th>Producto</th><th>SKU</th><th>Talla/Color</th><th>Precio</th><th>Stock</th><th class="text-end">Acciones</th></tr></thead>
        <tbody id="productsBody"></tbody>
      </table></div>
    </div>
  `;
  document.getElementById('openNewProduct').addEventListener('click', ()=> openProductModal());
  document.getElementById('openCategoryModal').addEventListener('click', ()=> openCategoryModal());
  document.getElementById('prodSearch').addEventListener('input', e=>{ productFilters.q=e.target.value; renderProductsBody(); });
  document.getElementById('prodCatFilter').addEventListener('change', e=>{ productFilters.category=e.target.value; renderProductsBody(); });
  renderProductsBody();
}
function filteredProducts(){
  return state.products.filter(p=>{
    const matchQ = !productFilters.q || (p.name.toLowerCase().includes(productFilters.q.toLowerCase()) || p.sku.toLowerCase().includes(productFilters.q.toLowerCase()));
    const matchC = !productFilters.category || p.category===productFilters.category;
    return matchQ && matchC;
  });
}
function renderProductsBody(){
  const list = filteredProducts();
  const body = document.getElementById('productsBody');
  if(list.length===0){ body.innerHTML = `<tr><td colspan="6"><div class="empty-state"><i class="bi bi-search"></i>No se encontraron productos</div></td></tr>`; return; }
  body.innerHTML = list.map(p=>`
    <tr>
      <td><div class="fw-semibold">${escapeHtml(p.name)}</div>${tagBadge(p.category)}</td>
      <td class="mono">${escapeHtml(p.sku)}</td>
      <td>${escapeHtml(p.size||'-')} / ${escapeHtml(p.color||'-')}</td>
      <td class="mono">${fmtCOP(p.price)}</td>
      <td>${stockBadge(p)} <span class="small text-muted">mín. ${p.minStock}</span></td>
      <td class="text-end row-actions">
        <button class="btn-edit" title="Editar" data-id="${p.id}"><i class="bi bi-pencil"></i></button>
        <button class="btn-del" title="Eliminar" data-id="${p.id}"><i class="bi bi-trash"></i></button>
      </td>
    </tr>
  `).join('');
  body.querySelectorAll('.btn-edit').forEach(b=> b.addEventListener('click', ()=> openProductModal(b.dataset.id)));
  body.querySelectorAll('.btn-del').forEach(b=> b.addEventListener('click', ()=>{
    const p = productById(b.dataset.id);
    askConfirm(`Eliminar "${p.name}" del catálogo? Esta acción no se puede deshacer.`, ()=>{
      state.products = state.products.filter(x=>x.id!==p.id);
      save(); toast('Producto eliminado'); renderProductsBody();
    });
  }));
}
function openProductModal(id){
  const editing = !!id;
  document.getElementById('productModalTitle').textContent = editing ? 'Editar producto' : 'Nuevo producto';
  const catSelect = document.getElementById('pCategory');
  catSelect.innerHTML = state.categories.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('') || `<option value="">Crea una categoría primero</option>`;
  const f = document.getElementById('productForm');
  f.reset();
  document.getElementById('pId').value = '';
  if(editing){
    const p = productById(id);
    document.getElementById('pId').value = p.id;
    document.getElementById('pName').value = p.name;
    catSelect.value = p.category;
    document.getElementById('pSku').value = p.sku;
    document.getElementById('pSize').value = p.size;
    document.getElementById('pColor').value = p.color;
    document.getElementById('pPrice').value = p.price;
    document.getElementById('pStock').value = p.stock;
    document.getElementById('pMinStock').value = p.minStock;
  }
  new bootstrap.Modal(document.getElementById('productModal')).show();
}
document.getElementById('productForm').addEventListener('submit', e=>{
  e.preventDefault();
  if(state.categories.length===0){ toast('Primero crea al menos una categoría', 'err'); return; }
  const id = document.getElementById('pId').value;
  const data = {
    name: document.getElementById('pName').value.trim(),
    category: document.getElementById('pCategory').value,
    sku: document.getElementById('pSku').value.trim(),
    size: document.getElementById('pSize').value,
    color: document.getElementById('pColor').value.trim(),
    price: Number(document.getElementById('pPrice').value),
    stock: Number(document.getElementById('pStock').value),
    minStock: Number(document.getElementById('pMinStock').value)
  };
  if(id){
    const p = productById(id);
    Object.assign(p, data);
    p.image = productImage(p.name, p.category);
    toast('Producto actualizado');
  } else {
    state.products.push({ id:'p_'+Math.random().toString(36).slice(2,9), createdAt:new Date().toISOString(), image: productImage(data.name, data.category), ...data });
    toast('Producto creado');
  }
  save();
  bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
  if(state.view==='products') renderProductsBody(); else navigate(state.view);
});

/* ================= CATEGORÍAS (admin) ================= */
function openCategoryModal(){
  renderCategoryList();
  new bootstrap.Modal(document.getElementById('categoryModal')).show();
}
function renderCategoryList(){
  const box = document.getElementById('categoryList');
  if(state.categories.length===0){ box.innerHTML = `<div class="empty-state py-3"><i class="bi bi-bookmark"></i>No hay categorías aún</div>`; return; }
  box.innerHTML = state.categories.map(c=>{
    const count = state.products.filter(p=>p.category===c).length;
    return `<div class="d-flex justify-content-between align-items-center py-2 border-bottom">
      <div>${tagBadge(c)} <span class="small text-muted ms-2">${count} producto(s)</span></div>
      <button class="btn btn-sm btn-outline-danger btn-del-cat" data-cat="${escapeHtml(c)}"><i class="bi bi-trash"></i></button>
    </div>`;
  }).join('');
  box.querySelectorAll('.btn-del-cat').forEach(b=> b.addEventListener('click', ()=>{
    const cat = b.dataset.cat;
    const inUse = state.products.some(p=>p.category===cat);
    if(inUse){ toast('No puedes eliminar una categoría con productos asociados', 'err'); return; }
    state.categories = state.categories.filter(c=>c!==cat);
    save(); toast('Categoría eliminada'); renderCategoryList();
  }));
}
document.getElementById('categoryForm').addEventListener('submit', e=>{
  e.preventDefault();
  const input = document.getElementById('catName');
  const name = input.value.trim();
  if(!name) return;
  if(state.categories.some(c=>c.toLowerCase()===name.toLowerCase())){ toast('Esa categoría ya existe', 'err'); return; }
  state.categories.push(name);
  save(); input.value=''; toast('Categoría añadida'); renderCategoryList();
  if(state.view==='products') renderProductsBody();
});

/* ================= INVENTARIO (admin + empleado) ================= */
let invFilters = { q:'', category:'', status:'' };
function renderInventory(){
  document.getElementById('viewContainer').innerHTML = `
    <div class="panel">
      <div class="filter-bar">
        <input class="form-control" id="invSearch" placeholder="Buscar producto o SKU..." value="${escapeHtml(invFilters.q)}">
        <select class="form-select" id="invCatFilter"><option value="">Todas las categorías</option>${state.categories.map(c=>`<option value="${escapeHtml(c)}" ${invFilters.category===c?'selected':''}>${escapeHtml(c)}</option>`).join('')}</select>
        <select class="form-select" id="invStatusFilter">
          <option value="">Todos los niveles</option>
          <option value="ok" ${invFilters.status==='ok'?'selected':''}>Stock normal</option>
          <option value="low" ${invFilters.status==='low'?'selected':''}>Bajo stock</option>
          <option value="zero" ${invFilters.status==='zero'?'selected':''}>Agotado</option>
        </select>
      </div>
      <div class="table-wrap"><table class="hilo-table">
        <thead><tr><th>Producto</th><th>Categoría</th><th>SKU</th><th>Talla/Color</th><th>Precio</th><th>Stock</th></tr></thead>
        <tbody id="invBody"></tbody>
      </table></div>
    </div>
    <div class="panel mt-4">
      <div class="panel-title">Catálogo visual</div>
      <div class="catalog-grid" id="catalogGrid"></div>
    </div>
  `;
  document.getElementById('invSearch').addEventListener('input', e=>{ invFilters.q=e.target.value; renderInvBody(); });
  document.getElementById('invCatFilter').addEventListener('change', e=>{ invFilters.category=e.target.value; renderInvBody(); });
  document.getElementById('invStatusFilter').addEventListener('change', e=>{ invFilters.status=e.target.value; renderInvBody(); });
  renderInvBody();
}
function renderInvBody(){
  let list = state.products.filter(p=>{
    const matchQ = !invFilters.q || p.name.toLowerCase().includes(invFilters.q.toLowerCase()) || p.sku.toLowerCase().includes(invFilters.q.toLowerCase());
    const matchC = !invFilters.category || p.category===invFilters.category;
    let matchS = true;
    if(invFilters.status==='ok') matchS = p.stock>p.minStock;
    if(invFilters.status==='low') matchS = p.stock>0 && p.stock<=p.minStock;
    if(invFilters.status==='zero') matchS = p.stock<=0;
    return matchQ && matchC && matchS;
  });
  const body = document.getElementById('invBody');
  if(list.length===0){ body.innerHTML = `<tr><td colspan="6"><div class="empty-state"><i class="bi bi-search"></i>No se encontraron productos</div></td></tr>`; renderCatalogGrid(); return; }
  body.innerHTML = list.map(p=>`
    <tr>
      <td class="fw-semibold">${escapeHtml(p.name)}</td>
      <td>${tagBadge(p.category)}</td>
      <td class="mono">${escapeHtml(p.sku)}</td>
      <td>${escapeHtml(p.size||'-')} / ${escapeHtml(p.color||'-')}</td>
      <td class="mono">${fmtCOP(p.price)}</td>
      <td>${stockBadge(p)}</td>
    </tr>`).join('');
  renderCatalogGrid();
}

function filteredInventoryProducts(){
  return state.products.filter(p=>{
    const matchQ = !invFilters.q || p.name.toLowerCase().includes(invFilters.q.toLowerCase()) || p.sku.toLowerCase().includes(invFilters.q.toLowerCase());
    const matchC = !invFilters.category || p.category===invFilters.category;
    let matchS = true;
    if(invFilters.status==='ok') matchS = p.stock>p.minStock;
    if(invFilters.status==='low') matchS = p.stock>0 && p.stock<=p.minStock;
    if(invFilters.status==='zero') matchS = p.stock<=0;
    return matchQ && matchC && matchS;
  });
}

function renderCatalogGrid(){
  const products = filteredInventoryProducts();
  const grid = document.getElementById('catalogGrid');
  if(!grid) return;
  if(products.length===0){
    grid.innerHTML = `<div class="empty-state py-4"><i class="bi bi-search"></i>No hay productos para mostrar en el catálogo</div>`;
    return;
  }
  grid.innerHTML = products.map(p=>`
    <div class="catalog-card">
      <div class="catalog-card-img-wrap"><img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}"></div>
      <div class="catalog-card-body">
        <div class="catalog-card-title">${escapeHtml(p.name)}</div>
        <div class="catalog-card-subtitle mono">${escapeHtml(p.sku)} · ${escapeHtml(p.size||'-')}</div>
        <div class="catalog-card-category">${tagBadge(p.category)}</div>
        <div class="catalog-card-meta">
          <span>${escapeHtml(p.color||'Color no especificado')}</span>
          <span class="mono">${fmtCOP(p.price)}</span>
        </div>
        <div class="catalog-card-stock">${stockBadge(p)}</div>
      </div>
    </div>`).join('');
}

/* ================= MOVIMIENTOS (admin + empleado) ================= */
let moveFilters = { type:'', productId:'', from:'', to:'' };
function renderMovements(){
  const showAll = isAdmin();
  document.getElementById('viewContainer').innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <div></div>
      <button class="btn btn-denim btn-sm" id="openNewMove"><i class="bi bi-plus-lg me-1"></i>Registrar movimiento</button>
    </div>
    <div class="panel">
      <div class="panel-title">${showAll ? 'Historial completo de movimientos' : 'Mis movimientos registrados'}</div>
      <div class="filter-bar">
        <select class="form-select" id="moveTypeFilter">
          <option value="">Todos los tipos</option>
          <option value="entrada" ${moveFilters.type==='entrada'?'selected':''}>Entradas</option>
          <option value="salida" ${moveFilters.type==='salida'?'selected':''}>Salidas</option>
        </select>
        <select class="form-select" id="moveProdFilter">
          <option value="">Todos los productos</option>
          ${state.products.map(p=>`<option value="${p.id}" ${moveFilters.productId===p.id?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
        <input type="date" class="form-control" id="moveFromFilter" value="${moveFilters.from}">
        <input type="date" class="form-control" id="moveToFilter" value="${moveFilters.to}">
      </div>
      <div class="table-wrap"><table class="hilo-table">
        <thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Motivo</th>${showAll?'<th>Usuario</th>':''}<th>Nota</th></tr></thead>
        <tbody id="moveBody"></tbody>
      </table></div>
    </div>
  `;
  document.getElementById('openNewMove').addEventListener('click', ()=> openMovementModal());
  document.getElementById('moveTypeFilter').addEventListener('change', e=>{ moveFilters.type=e.target.value; renderMoveBody(); });
  document.getElementById('moveProdFilter').addEventListener('change', e=>{ moveFilters.productId=e.target.value; renderMoveBody(); });
  document.getElementById('moveFromFilter').addEventListener('change', e=>{ moveFilters.from=e.target.value; renderMoveBody(); });
  document.getElementById('moveToFilter').addEventListener('change', e=>{ moveFilters.to=e.target.value; renderMoveBody(); });
  renderMoveBody();
}
function renderMoveBody(){
  const showAll = isAdmin();
  let list = [...state.movements].sort((a,b)=> new Date(b.date)-new Date(a.date));
  if(!showAll) list = list.filter(m=> m.username===state.session.username);
  if(moveFilters.type) list = list.filter(m=> m.type===moveFilters.type);
  if(moveFilters.productId) list = list.filter(m=> m.productId===moveFilters.productId);
  if(moveFilters.from) list = list.filter(m=> new Date(m.date) >= new Date(moveFilters.from));
  if(moveFilters.to) list = list.filter(m=> new Date(m.date) <= new Date(moveFilters.to+'T23:59:59'));
  const body = document.getElementById('moveBody');
  if(list.length===0){ body.innerHTML = `<tr><td colspan="7"><div class="empty-state"><i class="bi bi-arrow-left-right"></i>No hay movimientos que coincidan</div></td></tr>`; return; }
  body.innerHTML = list.map(m=>{
    const p = productById(m.productId);
    return `<tr>
      <td class="mono">${fmtDate(m.date)}</td>
      <td>${p ? escapeHtml(p.name) : '<span class="text-muted">Producto eliminado</span>'}</td>
      <td><span class="move-badge ${m.type==='entrada'?'move-in':'move-out'}">${m.type==='entrada'?'Entrada':'Salida'}</span></td>
      <td class="mono fw-semibold">${m.type==='entrada'?'+':'-'}${m.qty}</td>
      <td>${escapeHtml(m.reason)}</td>
      ${showAll?`<td>${escapeHtml(m.userName)}</td>`:''}
      <td class="text-muted small">${escapeHtml(m.note||'-')}</td>
    </tr>`;
  }).join('');
}
function openMovementModal(){
  const prodSelect = document.getElementById('mProduct');
  prodSelect.innerHTML = state.products.map(p=>`<option value="${p.id}">${escapeHtml(p.name)} — ${escapeHtml(p.sku)}</option>`).join('') || `<option value="">No hay productos</option>`;
  document.getElementById('movementForm').reset();
  updateReasonOptions();
  updateStockHint();
  new bootstrap.Modal(document.getElementById('movementModal')).show();
}
function updateReasonOptions(){
  const type = document.querySelector('input[name="mType"]:checked').value;
  document.getElementById('mReason').innerHTML = REASONS[type].map(r=>`<option value="${r}">${r}</option>`).join('');
}
function updateStockHint(){
  const p = productById(document.getElementById('mProduct').value);
  document.getElementById('mStockHint').textContent = p ? `Stock actual: ${p.stock} unidades` : '';
}
document.querySelectorAll('input[name="mType"]').forEach(r=> r.addEventListener('change', updateReasonOptions));
document.getElementById('mProduct').addEventListener('change', updateStockHint);
document.getElementById('movementForm').addEventListener('submit', e=>{
  e.preventDefault();
  const type = document.querySelector('input[name="mType"]:checked').value;
  const productId = document.getElementById('mProduct').value;
  const qty = Number(document.getElementById('mQty').value);
  const reason = document.getElementById('mReason').value;
  const note = document.getElementById('mNote').value.trim();
  const p = productById(productId);
  if(!p){ toast('Selecciona un producto válido', 'err'); return; }
  if(type==='salida' && qty > p.stock){ toast(`Stock insuficiente. Disponible: ${p.stock} unidades`, 'err'); return; }
  p.stock += (type==='entrada' ? qty : -qty);
  state.movements.push({ id:'m_'+Math.random().toString(36).slice(2,9), productId, type, qty, reason, note, username:state.session.username, userName:state.session.name, date:new Date().toISOString() });
  save();
  toast(type==='entrada' ? 'Entrada registrada' : 'Salida registrada');
  bootstrap.Modal.getInstance(document.getElementById('movementModal')).hide();
  navigate(state.view);
});

/* ================= REPORTES (admin) ================= */
function renderReports(){
  const lowStock = state.products.filter(p=> p.stock<=p.minStock);
  const valueByCategory = state.categories.map(c=>{
    const prods = state.products.filter(p=>p.category===c);
    return { cat:c, value: prods.reduce((s,p)=>s+p.stock*p.price,0), units: prods.reduce((s,p)=>s+p.stock,0) };
  }).sort((a,b)=>b.value-a.value);
  const maxVal = Math.max(1, ...valueByCategory.map(v=>v.value));
  const moveCounts = {};
  state.movements.forEach(m=> moveCounts[m.productId] = (moveCounts[m.productId]||0) + m.qty);
  const topMoved = Object.entries(moveCounts).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([pid,qty])=>({p:productById(pid),qty})).filter(x=>x.p);

  document.getElementById('viewContainer').innerHTML = `
    <div class="row g-3">
      <div class="col-lg-6">
        <div class="panel h-100">
          <div class="panel-title">Bajo stock <button class="btn btn-sm btn-outline-secondary" id="exportLow"><i class="bi bi-download me-1"></i>CSV</button></div>
          ${lowStock.length===0? `<div class="empty-state"><i class="bi bi-emoji-smile"></i>Sin alertas de stock</div>` :
          `<div class="table-wrap"><table class="hilo-table"><thead><tr><th>Producto</th><th>Stock</th><th>Mínimo</th></tr></thead><tbody>
            ${lowStock.map(p=>`<tr><td>${escapeHtml(p.name)}<br>${tagBadge(p.category)}</td><td>${stockBadge(p)}</td><td class="mono">${p.minStock}</td></tr>`).join('')}
          </tbody></table></div>`}
        </div>
      </div>
      <div class="col-lg-6">
        <div class="panel h-100">
          <div class="panel-title">Valor de inventario por categoría</div>
          ${valueByCategory.length===0 ? `<div class="empty-state"><i class="bi bi-bookmark"></i>No hay categorías</div>` :
          valueByCategory.map(v=>`
            <div class="mb-2">
              <div class="d-flex justify-content-between small mb-1"><span>${tagBadge(v.cat)}</span><span class="mono">${fmtCOP(v.value)} · ${v.units} u.</span></div>
              <div style="background:var(--line); border-radius:6px; height:8px;"><div style="width:${Math.round(v.value/maxVal*100)}%; background:var(--gold); height:8px; border-radius:6px;"></div></div>
            </div>`).join('')}
        </div>
      </div>
      <div class="col-12">
        <div class="panel">
          <div class="panel-title">Movimientos por producto (más movidos)
            <button class="btn btn-sm btn-outline-secondary" id="exportMoves"><i class="bi bi-download me-1"></i>Exportar movimientos CSV</button>
          </div>
          ${topMoved.length===0 ? `<div class="empty-state"><i class="bi bi-graph-up"></i>Aún no hay movimientos</div>` :
          `<div class="table-wrap"><table class="hilo-table"><thead><tr><th>Producto</th><th>Categoría</th><th>SKU</th><th class="text-end">Unidades movidas</th></tr></thead><tbody>
          ${topMoved.map(x=>`<tr><td>${escapeHtml(x.p.name)}</td><td>${tagBadge(x.p.category)}</td><td class="mono">${x.p.sku}</td><td class="text-end mono fw-semibold">${x.qty}</td></tr>`).join('')}
          </tbody></table></div>`}
        </div>
      </div>
      <div class="col-12">
        <div class="panel d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div><div class="panel-title mb-1">Inventario completo</div><div class="small text-muted">Exporta el listado completo de productos y stock</div></div>
          <button class="btn btn-denim btn-sm" id="exportInventory"><i class="bi bi-download me-1"></i>Exportar inventario CSV</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById('exportLow').addEventListener('click', ()=> exportCSV('bajo_stock.csv', ['Producto','SKU','Categoria','Stock','Minimo'], lowStock.map(p=>[p.name,p.sku,p.category,p.stock,p.minStock])));
  document.getElementById('exportMoves').addEventListener('click', ()=> exportCSV('movimientos.csv', ['Fecha','Producto','Tipo','Cantidad','Motivo','Usuario','Nota'], state.movements.map(m=>{ const p=productById(m.productId); return [fmtDate(m.date), p?p.name:'', m.type, m.qty, m.reason, m.userName, m.note]; })));
  document.getElementById('exportInventory').addEventListener('click', ()=> exportCSV('inventario.csv', ['Producto','SKU','Categoria','Talla','Color','Precio','Stock','Minimo'], state.products.map(p=>[p.name,p.sku,p.category,p.size,p.color,p.price,p.stock,p.minStock])));
}
function exportCSV(filename, headers, rows){
  const esc = v => `"${String(v??'').replace(/"/g,'""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map(r=>r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF'+csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
  toast('Archivo CSV exportado');
}

/* ---------------- INIT ---------------- */
load();
if(state.session){ boot(); }