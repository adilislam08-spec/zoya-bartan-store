const $ = (id) => document.getElementById(id);
const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);
const safe = (value = '') => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const fallbackImage = 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=700&q=80';
let products = [];
let activeCategory = 'All';
let cart = JSON.parse(localStorage.getItem('zoyaCart') || '[]');
let token = localStorage.getItem('ownerToken');
let toastTimer;

function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}
function setBodyLock() {
  const visible = !$('cartOverlay').hidden || !$('checkoutModal').hidden || !$('ownerModal').hidden || !$('adminShell').hidden;
  document.body.classList.toggle('no-scroll', visible);
}
function openModal(id) { $(id).hidden = false; setBodyLock(); }
function closeModal(id) { $(id).hidden = true; setBodyLock(); }
function categoryFor(product) {
  const text = `${product.name || ''} ${product.description || ''}`.toLowerCase();
  if (/plate|bowl|glass|cup|dinner|serve|spoon|thali|serving/.test(text)) return 'Dining';
  if (/spatula|ladle|strainer|knife|peeler|tongs|chopper|kitchen tool/.test(text)) return 'Kitchen Essentials';
  return 'Cookware';
}
const validImg = (u) => /^(https?:\/\/|\/api\/images\/)/i.test(u || '');
const imagesOf = (p) => (p.images && p.images.length ? p.images : (p.image ? [p.image] : [])).filter(validImg);
const firstImage = (p) => imagesOf(p)[0] || '';
function productMedia(product) {
  const imgs = imagesOf(product);
  if (!imgs.length) return `<div class="product-placeholder" aria-label="Product image placeholder">Z</div>`;
  const tag = (u, i) => `<img class="product-image" src="${safe(u)}" alt="${safe(product.name)}${imgs.length > 1 ? ` – photo ${i + 1}` : ''}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackImage}'" />`;
  if (imgs.length === 1) return tag(imgs[0], 0);
  return `<div class="slider">${imgs.map(tag).join('')}</div><div class="slide-dots">${imgs.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div><button class="slide-nav prev" data-slide="-1" aria-label="Previous photo">‹</button><button class="slide-nav next" data-slide="1" aria-label="Next photo">›</button>`;
}
function priceBlock(p) {
  const price = Number(p.price) || 0, mrp = Number(p.mrp) || 0;
  if (mrp > price) {
    const off = Math.round((mrp - price) / mrp * 100);
    return `<div class="price-block"><div class="price-line"><span class="price-now">${money(price)}</span><s class="price-mrp">${money(mrp)}</s></div><span class="price-off">${off}% OFF</span></div>`;
  }
  return `<div class="price-block"><div class="price-line"><span class="price-now">${money(price)}</span></div></div>`;
}
function visibleProducts() {
  const query = $('productSearch').value.trim().toLowerCase();
  let result = products.filter(p => {
    const matchesQuery = `${p.name || ''} ${p.description || ''}`.toLowerCase().includes(query);
    const matchesCategory = activeCategory === 'All' || categoryFor(p) === activeCategory;
    return matchesQuery && matchesCategory;
  });
  const sort = $('sortProducts').value;
  if (sort === 'price-low') result.sort((a,b) => a.price - b.price);
  if (sort === 'price-high') result.sort((a,b) => b.price - a.price);
  if (sort === 'name') result.sort((a,b) => a.name.localeCompare(b.name));
  return result;
}
function renderProducts() {
  const list = visibleProducts();
  $('productGrid').innerHTML = list.map(p => `<article class="product-card"><div class="product-image-wrap">${productMedia(p)}<span class="product-tag">${safe(categoryFor(p))}</span></div><div class="product-info"><span class="product-category">ZOYA COLLECTION</span><h3>${safe(p.name)}</h3><p class="product-description">${safe(p.description || 'A useful everyday essential for your home.')}</p><div class="product-bottom">${priceBlock(p)}<button class="add-cart" data-add="${safe(p._id)}" aria-label="Add ${safe(p.name)} to cart" ${Number(p.stock) < 1 ? 'disabled' : ''}>${Number(p.stock) < 1 ? '–' : '+'}</button></div><div class="stock-note">${Number(p.stock) > 0 ? `${Number(p.stock)} available` : 'Currently out of stock'}</div></div></article>`).join('');
  $('emptyProducts').hidden = list.length > 0;
  $('productGrid').hidden = list.length === 0;
}
async function loadProducts() {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Could not load products');
    products = await response.json(); renderProducts();
  } catch (error) {
    $('productGrid').innerHTML = `<div class="loading-state"><p>We couldn’t connect to the store just now.</p><button class="button button-outline" id="retryProducts">Try again</button><p>Make sure the backend server is running and MongoDB is connected.</p></div>`;
    $('emptyProducts').hidden = true;
    $('retryProducts')?.addEventListener('click', loadProducts);
  }
}
function saveCart() { localStorage.setItem('zoyaCart', JSON.stringify(cart)); renderCart(); }
function addToCart(id) {
  const p = products.find(item => item._id === id); if (!p) return;
  if (Number(p.stock) < 1) return toast('This item is out of stock.');
  const line = cart.find(item => item.productId === id);
  if (line) { if (line.quantity >= Number(p.stock)) return toast('You’ve reached the available stock.'); line.quantity += 1; }
  else cart.push({ productId: id, name: p.name, price: Number(p.price), image: firstImage(p), mrp: Number(p.mrp) || 0, stock: Number(p.stock), quantity: 1 });
  saveCart(); toast(`${p.name} added to your cart.`);
}
function cartTotal() { return cart.reduce((sum, item) => sum + item.price * item.quantity, 0); }
function renderCart() {
  $('cartCount').textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  $('cartSubtotal').textContent = money(cartTotal()); $('checkoutTotal').textContent = money(cartTotal());
  $('cartItems').innerHTML = cart.length ? cart.map(item => `<div class="cart-line"><div class="cart-line-image">${validImg(item.image) ? `<img src="${safe(item.image)}" alt="" onerror="this.style.display='none'"/>` : '<span>✧</span>'}</div><div><h4>${safe(item.name)}</h4><p>${money(item.price)}${Number(item.mrp) > item.price ? ` <s class="price-mrp">${money(item.mrp)}</s>` : ''} each</p><div class="qty-control"><button data-qty="${safe(item.productId)}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button data-qty="${safe(item.productId)}" data-delta="1" aria-label="Increase quantity">+</button></div><button class="remove-line" data-remove="${safe(item.productId)}">Remove</button></div><strong class="cart-line-price">${money(item.price * item.quantity)}</strong></div>`).join('') : '<div class="cart-empty"><strong>Your cart is taking a little rest.</strong><p>Add something lovely for your kitchen.</p></div>';
  $('checkoutOpen').disabled = cart.length === 0;
  $('checkoutOpen').style.opacity = cart.length ? '1' : '.5';
}
function changeQty(id, delta) {
  const line = cart.find(item => item.productId === id); if (!line) return;
  const product = products.find(item => item._id === id); const stock = product ? Number(product.stock) : Number(line.stock || 99);
  line.quantity += delta;
  if (line.quantity <= 0) cart = cart.filter(item => item.productId !== id);
  else if (line.quantity > stock) { line.quantity = stock; toast('You’ve reached the available stock.'); }
  saveCart();
}
async function submitOrder(event) {
  event.preventDefault(); if (!cart.length) return;
  const form = event.currentTarget; const message = $('checkoutMessage'); message.textContent = 'Sending your order request…'; message.className = 'form-message';
  const data = new FormData(form);
  try {
    const response = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerName: data.get('customerName').trim(), phone: data.get('phone').trim(), address: data.get('address').trim(), items: cart.map(item => ({ productId: item.productId, quantity: item.quantity })) }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Order could not be placed. Please try again.');
    cart = []; saveCart(); form.reset(); message.textContent = `Thank you! Your order request ${result._id ? `(#${result._id.slice(-6).toUpperCase()}) ` : ''}has been received. The store will confirm it with you.`; message.className = 'form-message success';
    await loadProducts(); setTimeout(() => { closeModal('checkoutModal'); $('cartOverlay').hidden = true; setBodyLock(); message.textContent = ''; toast('Your order request was sent.'); }, 2600);
  } catch (error) { message.textContent = error.message; message.className = 'form-message'; }
}
const authHeaders = () => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });
async function ownerLogin(event) {
  event.preventDefault(); $('ownerLoginMessage').textContent = 'Signing in…';
  try {
    const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: $('ownerEmail').value.trim(), password: $('ownerPassword').value }) });
    const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Sign in failed');
    token = data.token; localStorage.setItem('ownerToken', token); closeModal('ownerModal'); $('ownerLoginForm').reset(); $('ownerLoginMessage').textContent = ''; await openAdmin();
  } catch (error) { $('ownerLoginMessage').textContent = error.message; }
}
async function adminFetch(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  if (response.status === 401) { logoutOwner(); throw new Error('Your session expired. Please sign in again.'); }
  const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message || 'Request failed'); return data;
}
async function openAdmin() {
  $('adminShell').hidden = false; setBodyLock();
  try { await refreshAdmin(); } catch (error) { toast(error.message); }
}
async function refreshAdmin() {
  const [ps, os] = await Promise.all([adminFetch('/api/products'), adminFetch('/api/orders')]);
  $('statProducts').textContent = ps.length; $('statOrders').textContent = os.length; $('statPending').textContent = os.filter(o => o.status === 'Pending').length;
  $('adminProducts').innerHTML = ps.length ? ps.map(p => `<div class="admin-product">${firstImage(p) ? `<img class="admin-thumb" src="${safe(firstImage(p))}" alt="" />` : '<div class="admin-thumb"></div>'}<div><strong>${safe(p.name)}</strong><small>${Number(p.mrp) > p.price ? `<s>${money(p.mrp)}</s> ` : ''}<b>${money(p.price)}</b> · Stock: ${p.stock} · ${imagesOf(p).length} photo(s)<br/>${safe(p.description || 'No description added')}</small></div><button data-delete-product="${safe(p._id)}">Delete</button></div>`).join('') : '<p class="stock-note">No products yet. Add your first product using the form.</p>';
  $('adminOrders').innerHTML = os.length ? os.map(o => `<div class="admin-order"><div><strong>${safe(o.customerName)} · ${money(o.total)}</strong><small>${safe(o.phone)}<br/>${safe(o.address)}<br/>${new Date(o.createdAt).toLocaleString('en-IN')}</small></div><select data-order-status="${safe(o._id)}" aria-label="Update order status"><option ${o.status === 'Pending' ? 'selected' : ''}>Pending</option><option ${o.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option><option ${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option><option ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option><option ${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option></select><div class="order-items">${(o.items || []).map(i => `${safe(i.name)} × ${i.quantity}`).join(' · ')}</div></div>`).join('') : '<p class="stock-note">No customer orders yet.</p>';
}
const MAX_PHOTOS = 5, MIN_PHOTOS = 2;
let photos = []; // { kind:'file'|'url', blob?, preview, url? }
function photoMsg(text, ok = false) { const m = $('photoMessage'); m.textContent = text; m.className = 'form-message' + (ok ? ' success' : ''); }
function renderPhotos() {
  const slots = Math.max(0, MIN_PHOTOS - photos.length);
  $('photoGrid').innerHTML = photos.map((ph, i) => `<div class="photo-tile"><img src="${safe(ph.preview)}" alt="Photo ${i + 1}" /><button type="button" class="photo-remove" data-remove-photo="${i}" aria-label="Remove photo ${i + 1}">×</button>${i === 0 ? '<span class="photo-main">MAIN</span>' : ''}</div>`).join('') + Array.from({ length: slots }, () => '<div class="photo-slot">+</div>').join('');
  const ok = photos.length >= MIN_PHOTOS;
  $('photoCount').textContent = `${photos.length} / ${MAX_PHOTOS} · minimum ${MIN_PHOTOS}`;
  $('photoCount').classList.toggle('ok', ok);
}
function clearPhotos() { photos.forEach(ph => ph.kind === 'file' && URL.revokeObjectURL(ph.preview)); photos = []; renderPhotos(); }
function compressImage(file, max = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not process photo')), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This photo could not be opened')); };
    img.src = url;
  });
}
async function addFiles(fileList) {
  photoMsg('');
  const files = [...fileList].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
  if (!files.length) return photoMsg('Please choose an image file.');
  let skipped = 0;
  for (const file of files) {
    if (photos.length >= MAX_PHOTOS) { skipped++; continue; }
    try { const blob = await compressImage(file); photos.push({ kind: 'file', blob, preview: URL.createObjectURL(blob) }); renderPhotos(); }
    catch (error) { photoMsg(error.message); }
  }
  if (skipped) photoMsg(`Only ${MAX_PHOTOS} photos are allowed per product.`);
}
function addPhotoUrl() {
  const value = $('photoUrl').value.trim();
  if (photos.length >= MAX_PHOTOS) return photoMsg(`Only ${MAX_PHOTOS} photos are allowed per product.`);
  if (!/^https?:\/\/\S+$/i.test(value)) return photoMsg('Paste a full image link starting with https://');
  photoMsg('Checking image link…');
  const test = new Image();
  test.onload = () => { photos.push({ kind: 'url', url: value, preview: value }); $('photoUrl').value = ''; renderPhotos(); photoMsg(''); };
  test.onerror = () => photoMsg('This link does not open as an image. Use a direct image link (ending in .jpg / .png) or upload from your phone.');
  test.src = value;
}
async function uploadPhoto(ph) {
  if (ph.url) return ph.url;
  const response = await fetch('/api/images', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg' }, body: ph.blob });
  if (response.status === 401) { logoutOwner(); throw new Error('Your session expired. Please sign in again.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Photo upload failed');
  ph.url = data.url; return data.url;
}
function updatePricePreview() {
  const mrp = Number($('mrp').value), price = Number($('price').value), el = $('pricePreview');
  if (!mrp || $('price').value === '') { el.textContent = ''; return; }
  if (price > mrp) { el.className = 'price-preview bad'; el.textContent = 'Discounted price cannot be more than MRP.'; return; }
  el.className = 'price-preview';
  el.innerHTML = price < mrp ? `Customer will see: <s>${money(mrp)}</s> <b>${money(price)}</b> · ${Math.round((mrp - price) / mrp * 100)}% OFF` : `Customer will see: <b>${money(price)}</b> (no discount)`;
}
async function addProduct(event) {
  event.preventDefault(); const message = $('productMessage'); const submit = event.currentTarget.querySelector('[type="submit"]');
  const mrp = Number($('mrp').value), price = Number($('price').value);
  message.className = 'form-message';
  if (price > mrp) return (message.textContent = 'Discounted price cannot be more than MRP.');
  if (photos.length < MIN_PHOTOS) return (message.textContent = `Please add at least ${MIN_PHOTOS} photos.`);
  submit.disabled = true;
  try {
    const images = [];
    for (let i = 0; i < photos.length; i++) { message.textContent = `Uploading photo ${i + 1} of ${photos.length}…`; images.push(await uploadPhoto(photos[i])); }
    message.textContent = 'Saving product…';
    const body = { name: $('pname').value.trim(), description: $('pdesc').value.trim(), mrp, price, stock: Number($('stock').value), images };
    await adminFetch('/api/products', { method: 'POST', body: JSON.stringify(body) });
    $('productForm').reset(); clearPhotos(); updatePricePreview(); photoMsg('');
    message.textContent = 'Product added successfully.'; message.className = 'form-message success';
    await Promise.all([refreshAdmin(), loadProducts()]); toast('Product added to your store.');
  } catch (error) { message.textContent = error.message; }
  finally { submit.disabled = false; }
}
async function deleteProduct(id) {
  if (!confirm('Delete this product from your store?')) return;
  try { await adminFetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' }); await Promise.all([refreshAdmin(), loadProducts()]); toast('Product deleted.'); }
  catch (error) { toast(error.message); }
}
async function updateOrder(id, status) {
  try { await adminFetch(`/api/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); await refreshAdmin(); toast('Order status updated.'); }
  catch (error) { toast(error.message); }
}
function logoutOwner() { token = null; localStorage.removeItem('ownerToken'); $('adminShell').hidden = true; setBodyLock(); }

$('productSearch').addEventListener('input', renderProducts);
$('sortProducts').addEventListener('change', renderProducts);
$('categoryFilters').addEventListener('click', event => { const btn = event.target.closest('[data-filter]'); if (!btn) return; activeCategory = btn.dataset.filter; document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('active', b === btn)); renderProducts(); });
document.querySelectorAll('[data-category]').forEach(btn => btn.addEventListener('click', () => { activeCategory = btn.dataset.category; document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('active', b.dataset.filter === activeCategory)); renderProducts(); $('shop').scrollIntoView({ behavior: 'smooth' }); }));
$('productGrid').addEventListener('click', event => { const btn = event.target.closest('[data-add]'); if (btn) addToCart(btn.dataset.add); });
$('clearFilters').addEventListener('click', () => { activeCategory = 'All'; $('productSearch').value = ''; $('sortProducts').value = 'featured'; document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('active', b.dataset.filter === 'All')); renderProducts(); });
$('searchToggle').addEventListener('click', () => { $('productSearch').focus(); $('shop').scrollIntoView({ behavior: 'smooth' }); });
$('cartOpen').addEventListener('click', () => { $('cartOverlay').hidden = false; setBodyLock(); });
$('cartClose').addEventListener('click', () => { $('cartOverlay').hidden = true; setBodyLock(); });
$('cartOverlay').addEventListener('click', event => { if (event.target === $('cartOverlay')) { $('cartOverlay').hidden = true; setBodyLock(); } });
$('cartItems').addEventListener('click', event => { const qty = event.target.closest('[data-qty]'); const remove = event.target.closest('[data-remove]'); if (qty) changeQty(qty.dataset.qty, Number(qty.dataset.delta)); if (remove) { cart = cart.filter(item => item.productId !== remove.dataset.remove); saveCart(); } });
$('checkoutOpen').addEventListener('click', () => { if (!cart.length) return; $('checkoutMessage').textContent = ''; closeModal('cartOverlay'); openModal('checkoutModal'); });
$('checkoutForm').addEventListener('submit', submitOrder);
$('ownerOpen').addEventListener('click', () => { if (token) openAdmin(); else openModal('ownerModal'); });
$('ownerLoginForm').addEventListener('submit', ownerLogin);
document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', () => closeModal(btn.dataset.close)));
document.querySelectorAll('.modal-backdrop').forEach(el => el.addEventListener('click', event => { if (event.target === el) closeModal(el.id); }));
$('productForm').addEventListener('submit', addProduct);
$('adminProducts').addEventListener('click', event => { const btn = event.target.closest('[data-delete-product]'); if (btn) deleteProduct(btn.dataset.deleteProduct); });
$('adminOrders').addEventListener('change', event => { const select = event.target.closest('[data-order-status]'); if (select) updateOrder(select.dataset.orderStatus, select.value); });
$('refreshAdmin').addEventListener('click', () => refreshAdmin().then(() => toast('Dashboard refreshed.')).catch(error => toast(error.message)));
$('adminLogout').addEventListener('click', logoutOwner);
$('adminClose').addEventListener('click', () => { $('adminShell').hidden = true; setBodyLock(); });
$('contactButton').addEventListener('click', () => { const email = document.createElement('a'); email.href = 'mailto:store@zoyabartan.example?subject=ZOYA%20Bartan%20Store%20enquiry'; email.click(); toast('Add your real store email in app.js before publishing.'); });
$('menuToggle').addEventListener('click', () => { const nav = document.querySelector('.desktop-nav'); nav.classList.toggle('open'); $('menuToggle').textContent = nav.classList.contains('open') ? '×' : '☰'; });
document.querySelectorAll('.desktop-nav a').forEach(a => a.addEventListener('click', () => { document.querySelector('.desktop-nav').classList.remove('open'); $('menuToggle').textContent = '☰'; }));
document.addEventListener('keydown', event => { if (event.key === 'Escape') { ['cartOverlay','checkoutModal','ownerModal'].forEach(id => { $(id).hidden = true; }); $('adminShell').hidden = true; setBodyLock(); } });
$('year').textContent = new Date().getFullYear();
$('mrp').addEventListener('input', updatePricePreview); $('price').addEventListener('input', updatePricePreview);
$('takePhoto').addEventListener('click', () => $('fileCamera').click());
$('pickPhoto').addEventListener('click', () => $('fileGallery').click());
$('fileCamera').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
$('fileGallery').addEventListener('change', e => { addFiles(e.target.files); e.target.value = ''; });
$('addPhotoUrl').addEventListener('click', addPhotoUrl);
$('photoUrl').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addPhotoUrl(); } });
$('photoGrid').addEventListener('click', e => { const b = e.target.closest('[data-remove-photo]'); if (!b) return; const [ph] = photos.splice(Number(b.dataset.removePhoto), 1); if (ph.kind === 'file') URL.revokeObjectURL(ph.preview); renderPhotos(); });
$('productGrid').addEventListener('click', e => { const b = e.target.closest('[data-slide]'); if (!b) return; const s = b.parentElement.querySelector('.slider'); s.scrollBy({ left: Number(b.dataset.slide) * s.clientWidth, behavior: 'smooth' }); });
$('productGrid').addEventListener('scroll', e => { const s = e.target; if (!s.classList || !s.classList.contains('slider')) return; const i = Math.round(s.scrollLeft / s.clientWidth); s.parentElement.querySelectorAll('.slide-dots i').forEach((d, n) => d.classList.toggle('on', n === i)); }, true);
renderPhotos(); renderCart(); loadProducts();
