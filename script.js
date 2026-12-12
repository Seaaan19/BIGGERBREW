/* ---------- Page switching ---------- */
const PAGES = ['home', 'order', 'rewards', 'branches', 'about'];
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + name));
  document.querySelectorAll('.nav-link').forEach(a => a.classList.toggle('active', a.dataset.page === name));
  document.getElementById('toggle-cart').style.display = name === 'order' ? 'block' : 'none';
  if (name !== 'order') document.getElementById('cart').style.display = 'none';
  window.scrollTo(0, 0);
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
}
document.querySelectorAll('.nav-link').forEach(a => a.addEventListener('click', () => showPage(a.dataset.page)));
document.addEventListener('click', e => {
  const t = e.target.closest('[data-goto]');
  if (t) showPage(t.dataset.goto);
});
const startPage = location.hash.replace('#', '');
showPage(PAGES.includes(startPage) ? startPage : 'home');

/* ---------- Loading screen ---------- */
window.addEventListener('load', () => {
  setTimeout(() => { document.getElementById('loading-screen').style.display = 'none'; }, 1500);
});

/* ---------- Menu data ---------- */
const ADDON_PRICE = 0; // change if add-ons cost extra (e.g. 10)
const ADDONS = ['Tapioca Pearls', 'Pudding'];
const MENU = [
  { id: 'winterMelon',  name: 'Winter Melon Milktea',   img: 'images/wintermelon.png',   small: 37, large: 45 },
  { id: 'okinawa',      name: 'Okinawa Milktea',        img: 'images/okinawa.png',       small: 37, large: 45 },
  { id: 'darkChoco',    name: 'Dark Choco Milktea',     img: 'images/darkchoco.png',     small: 45, large: 55 },
  { id: 'matcha',       name: 'Green Matcha Milktea',   img: 'images/matchamilktea.png', small: 45, large: 55 },
  { id: 'saltedcaramel',name: 'Salted Caramel Milktea', img: 'images/saltedcaramel.png', small: 37, large: 45 }
];

const container = document.getElementById('menu-container');
container.innerHTML = MENU.map(m => `
  <div class="menu-item" id="${m.id}-item">
    <img src="${m.img}" alt="${m.name}" />
    <h3>${m.name}</h3>
    <div class="price">₱${m.small} (Small)</div>
    <div class="price">₱${m.large} (Large)</div>
    <br />
    <div>
      <select class="size-select" id="size-${m.id}">
        <option value="">Select Size</option>
        <option value="Small">Small</option>
        <option value="Large">Large</option>
      </select>
    </div>
    <div class="add-ons-container">
      <label>Add Ons:</label><br />
      ${ADDONS.map(a => `<label><input type="checkbox" class="addon-${m.id}" value="${a}" /> ${a}</label><br />`).join('')}
    </div>
    <div class="quantity">
      <label for="quantity-${m.id}">Qty:</label>
      <input type="number" id="quantity-${m.id}" min="1" value="1" />
    </div>
    <br />
    <button class="btn btn-success" data-add="${m.id}">Add to Cart</button>
  </div>`).join('');

/* =========================================================
   Accounts + Rewards
   Everything is saved in this browser (localStorage). There
   is no server, so accounts and points do not sync between
   devices. Passwords are stored as salted hashes, never as
   plain text.
   ========================================================= */
const PESOS_PER_POINT = 1;    // spend ₱1, earn 1 point
const WELCOME_BONUS = 50;     // points for creating an account (0 to turn off)

// Free-drink rewards take off the price of your priciest cup(s), up to `cap` each.
const REWARDS = [
  { id: 'off10',  points: 100,  type: 'off',  off: 10,            label: '₱10 off',      desc: 'Off your order' },
  { id: 'off30',  points: 250,  type: 'off',  off: 30,            label: '₱30 off',      desc: 'Off your order' },
  { id: 'free1',  points: 500,  type: 'free', count: 1, cap: 55,  label: 'Free drink',   desc: 'Any one milk tea, up to ₱55' },
  { id: 'free2',  points: 1000, type: 'free', count: 2, cap: 55,  label: '2 free drinks', desc: 'Any two milk teas, up to ₱55 each' }
];

// Level is based on all the points you have ever earned.
const TIERS = [
  { name: 'Bronze', from: 0,    bonus: 0,   perk: 'Earn 1 point per ₱1' },
  { name: 'Silver', from: 500,  bonus: 0.1, perk: '+10% bonus points on every order' },
  { name: 'Gold',   from: 1500, bonus: 0.2, perk: '+20% bonus points on every order' }
];
const tierFor = lifetime => [...TIERS].reverse().find(t => lifetime >= t.from);
const nextTierFor = lifetime => TIERS.find(t => t.from > lifetime) || null;

const ACCOUNTS_KEY = 'bigbrew_accounts_v2';
const SESSION_KEY = 'bigbrew_session_v2';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ----- password hashing ----- */
const HAS_SUBTLE = !!(window.crypto && window.crypto.subtle);
const toHex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const randomSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));

// Small SHA-256 for pages opened without the browser's crypto API (plain http on a network address).
const SHA_K = [
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
];
function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const len = bytes.length;
  const buf = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  buf.set(bytes);
  buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, Math.floor((len * 8) / 4294967296));
  dv.setUint32(buf.length - 4, (len * 8) >>> 0);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < buf.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA_K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, k) => { H[k] = (H[k] + v) >>> 0; });
  }
  return H.map(v => v.toString(16).padStart(8, '0')).join('');
}

async function hashPassword(password, salt, algo) {
  if (algo === 'pbkdf2') {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
    return toHex(bits);
  }
  let h = salt + password;
  for (let i = 0; i < 3000; i++) h = sha256Hex(h + salt);
  return h;
}

/* ----- storage ----- */
function loadAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}; } catch (e) { return {}; }
}
function saveAccount(a) {
  try {
    const all = loadAccounts();
    all[a.email] = a;
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all));
  } catch (e) { /* storage blocked: the account just won't persist */ }
}
let sessionEmail = (() => { try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; } })();
function setSession(email) {
  try {
    if (email) localStorage.setItem(SESSION_KEY, email); else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
  sessionEmail = email;
}
const currentAccount = () => (sessionEmail ? loadAccounts()[sessionEmail] || null : null);

/* ----- small helpers ----- */
const validEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
function normalizePhone(raw) {
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('63') && d.length === 12) d = '0' + d.slice(2);
  if (d.length === 10 && d.startsWith('9')) d = '0' + d;
  return /^09\d{9}$/.test(d) ? d : null;
}
function addHistory(a, text, pts) {
  a.history.unshift({ date: new Date().toISOString(), text, pts });
  a.history = a.history.slice(0, 20);
}
function validateDelivery(d) {
  if (!d.name.trim()) return 'Add the name for the drop-off.';
  if (!normalizePhone(d.phone)) return 'Enter a valid mobile number, like 09171234567.';
  if (d.address.trim().length < 10) return 'Add your full address: house or unit, street, barangay and city.';
  return '';
}
const cleanDelivery = d => ({ name: d.name.trim(), phone: normalizePhone(d.phone) || d.phone.trim(), address: d.address.trim(), notes: (d.notes || '').trim() });
const sameDelivery = (a, b) => !!a && !!b && a.name === b.name && a.phone === b.phone && a.address === b.address && (a.notes || '') === (b.notes || '');

/* ----- elements ----- */
const memberPanel = document.getElementById('member-panel');
const deliveryPanel = document.getElementById('delivery-panel');
const rewardListEl = document.getElementById('reward-list');
const tierListEl = document.getElementById('tier-list');
const navPoints = document.getElementById('nav-points');
const orderLoyalty = document.getElementById('order-loyalty');

/* ----- drop-off details for the current order ----- */
let orderDelivery = { name: '', phone: '', address: '', notes: '' };
let deliveryEditing = true;
let saveAsDefault = false;

function resetDelivery() {
  const a = currentAccount();
  if (a && a.delivery) {
    orderDelivery = { ...a.delivery, notes: a.delivery.notes || '' };
    deliveryEditing = false;
    saveAsDefault = false;
  } else {
    orderDelivery = { name: a ? a.name : '', phone: '', address: '', notes: '' };
    deliveryEditing = true;
    saveAsDefault = !!a;   // first address a member uses becomes their default
  }
}

/* ----- rendering: rewards page ----- */
let authTab = 'login';

function renderMemberPanel() {
  const a = currentAccount();
  if (!a) {
    const signup = authTab === 'signup';
    memberPanel.innerHTML = `
      <div class="auth-tabs" role="tablist">
        <button type="button" role="tab" data-tab="login" aria-selected="${!signup}" class="${signup ? '' : 'on'}">Log in</button>
        <button type="button" role="tab" data-tab="signup" aria-selected="${signup}" class="${signup ? 'on' : ''}">Sign up</button>
      </div>
      <h2>${signup ? 'Create your account' : 'Welcome back'}</h2>
      ${signup ? `<p>Join for free and get <strong>${WELCOME_BONUS} welcome points</strong>.</p>` : '<p>Log in to see your points and use your saved address.</p>'}
      <form id="auth-form" data-mode="${signup ? 'signup' : 'login'}" novalidate>
        ${signup ? `<label for="au-name">Name</label>
        <input id="au-name" name="name" type="text" autocomplete="name" maxlength="40" />` : ''}
        <label for="au-email">Email</label>
        <input id="au-email" name="email" type="email" autocomplete="email" inputmode="email" />
        <label for="au-pass">Password${signup ? ' <small>(at least 8 characters)</small>' : ''}</label>
        <input id="au-pass" name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" />
        ${signup ? `<label for="au-pass2">Confirm password</label>
        <input id="au-pass2" name="confirm" type="password" autocomplete="new-password" />` : ''}
        <label class="show-pw"><input type="checkbox" id="show-pw" /> Show password</label>
        <p class="form-error" id="auth-error" role="alert" hidden></p>
        <button type="submit" class="rw-btn">${signup ? 'Create account' : 'Log in'}</button>
      </form>
      <p class="rw-note">Your account is saved in this browser on this device. If you forget your password, it can't be recovered.</p>`;
    return;
  }

  const tier = tierFor(a.lifetime);
  const nextReward = REWARDS.find(r => r.points > a.points);
  const pct = nextReward ? Math.min(100, Math.round((a.points / nextReward.points) * 100)) : 100;
  const nextText = nextReward
    ? `${nextReward.points - a.points} more points for ${nextReward.label}`
    : 'You have enough points for every reward.';
  const nt = nextTierFor(a.lifetime);
  const tierText = nt ? `${nt.from - a.lifetime} more points to reach ${nt.name}` : 'You are at the top level.';
  const rows = a.history.slice(0, 6).map(h => `
    <li><span>${esc(new Date(h.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }))} · ${esc(h.text)}</span>
    <span class="${h.pts >= 0 ? 'pts-plus' : 'pts-minus'}">${h.pts >= 0 ? '+' : '−'}${Math.abs(h.pts)}</span></li>`).join('');

  memberPanel.innerHTML = `
    <h2>Hi, ${esc(a.name)} <span class="tier-badge tier-${tier.name.toLowerCase()}">${tier.name}</span></h2>
    <p class="rw-note" style="margin-top:0">${esc(a.email)}</p>
    <div class="member-points">${a.points}<small> points</small></div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
    <p class="rw-note" style="margin-top:0">${nextText}. ${tierText}.</p>
    <p>Redeem your rewards at checkout, in your cart on the Order page.</p>
    <button class="rw-btn" type="button" data-goto="order">Order now</button>
    <button class="rw-btn rw-btn-line" type="button" id="rw-logout">Log out</button>
    <h3>Recent activity</h3>
    ${rows ? `<ul class="history">${rows}</ul>` : '<p class="rw-note">No activity yet. Place an order to earn points.</p>'}`;
}

function renderDeliveryPanel() {
  const a = currentAccount();
  deliveryPanel.hidden = !a;
  if (!a) return;
  const d = a.delivery || { name: a.name, phone: '', address: '', notes: '' };
  deliveryPanel.innerHTML = `
    <h2>Delivery details</h2>
    <p>${a.delivery ? 'This is your default drop-off. It fills in automatically when you order, and you can still change it for any single order.' : '<strong>Add your contact and address once</strong> and we will fill them in whenever you order.'}</p>
    <form id="delivery-form" novalidate>
      <label for="dl-name">Name for the drop-off</label>
      <input id="dl-name" name="name" type="text" autocomplete="name" maxlength="60" value="${esc(d.name)}" />
      <label for="dl-phone">Mobile number</label>
      <input id="dl-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="09171234567" value="${esc(d.phone)}" />
      <label for="dl-address">Address</label>
      <textarea id="dl-address" name="address" rows="3" autocomplete="street-address" placeholder="House or unit no., street, barangay, city">${esc(d.address)}</textarea>
      <label for="dl-notes">Drop-off notes <small>(optional)</small></label>
      <input id="dl-notes" name="notes" type="text" maxlength="120" placeholder="Landmark, gate color, leave with guard..." value="${esc(d.notes || '')}" />
      <p class="form-error" id="dl-error" role="alert" hidden></p>
      <p class="form-ok" id="dl-ok" role="status" hidden>Saved. We will use this when you order.</p>
      <button type="submit" class="rw-btn">${a.delivery ? 'Save changes' : 'Save details'}</button>
    </form>`;
}

function renderRewardList() {
  const a = currentAccount();
  rewardListEl.innerHTML = REWARDS.map(r => {
    const ready = a && a.points >= r.points;
    return `<li class="${ready ? 'ready' : ''}">
      <span><b>${r.label}</b><br /><small>${r.desc}</small></span>
      <span>${r.points} pts${ready ? ' · ready' : ''}</span></li>`;
  }).join('');
  const cur = a ? tierFor(a.lifetime).name : null;
  tierListEl.innerHTML = TIERS.map(t => `
    <li class="${t.name === cur ? 'here' : ''}">
      <span><b>${t.name}</b><br /><small>${t.perk}</small></span>
      <span>${t.from === 0 ? 'Start' : t.from + ' pts earned'}${t.name === cur ? ' · you' : ''}</span></li>`).join('');
}

function renderLoyalty() {
  const a = currentAccount();
  renderMemberPanel();
  renderDeliveryPanel();
  renderRewardList();
  if (a) {
    navPoints.textContent = a.points + ' pts';
    navPoints.hidden = false;
    orderLoyalty.innerHTML = `Hi, ${esc(a.name)}! You have <strong>${a.points} points</strong>. <button type="button" class="link-btn" data-goto="rewards">View rewards</button>`;
  } else {
    navPoints.hidden = true;
    orderLoyalty.innerHTML = `Earn 1 point for every ₱${PESOS_PER_POINT} you spend. <button type="button" class="link-btn" data-goto="rewards">Log in or sign up</button>`;
  }
  renderCart();
}

/* ----- auth events ----- */
function startSession(email) {
  setSession(email);
  appliedReward = null;
  resetDelivery();
  renderLoyalty();
}

memberPanel.addEventListener('click', e => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { authTab = tab.dataset.tab; renderMemberPanel(); return; }
  if (e.target.id === 'rw-logout') { startSession(null); }
});

memberPanel.addEventListener('change', e => {
  if (e.target.id !== 'show-pw') return;
  memberPanel.querySelectorAll('input[name=password], input[name=confirm]').forEach(i => { i.type = e.target.checked ? 'text' : 'password'; });
});

memberPanel.addEventListener('submit', async e => {
  if (e.target.id !== 'auth-form') return;
  e.preventDefault();
  const f = e.target;
  const mode = f.dataset.mode;
  const err = document.getElementById('auth-error');
  const btn = f.querySelector('button[type=submit]');
  const fail = msg => { err.textContent = msg; err.hidden = false; btn.disabled = false; };
  const val = n => (f.elements[n] ? f.elements[n].value : '');

  const email = val('email').trim().toLowerCase();
  const password = val('password');
  err.hidden = true;
  if (!validEmail(email)) return fail('Enter a valid email address.');
  if (!password) return fail('Enter your password.');
  btn.disabled = true;

  const accounts = loadAccounts();
  if (mode === 'login') {
    const a = accounts[email];
    if (!a || (await hashPassword(password, a.salt, a.algo)) !== a.hash) return fail('Wrong email or password.');
    return startSession(a.email);
  }

  const name = val('name').trim();
  if (!name) return fail('Add your name.');
  if (password.length < 8) return fail('Use a password with at least 8 characters.');
  if (password !== val('confirm')) return fail('The two passwords do not match.');
  if (accounts[email]) return fail('An account with this email already exists. Log in instead.');

  const algo = HAS_SUBTLE ? 'pbkdf2' : 'sha256x';
  const salt = randomSalt();
  const a = {
    name, email, salt, algo, hash: await hashPassword(password, salt, algo),
    delivery: null, points: WELCOME_BONUS, lifetime: WELCOME_BONUS,
    joined: new Date().toISOString(), history: []
  };
  if (WELCOME_BONUS > 0) addHistory(a, 'Welcome bonus', WELCOME_BONUS);
  saveAccount(a);
  authTab = 'login';
  startSession(a.email);
});

deliveryPanel.addEventListener('submit', e => {
  if (e.target.id !== 'delivery-form') return;
  e.preventDefault();
  const a = currentAccount();
  if (!a) return;
  const f = e.target;
  const err = document.getElementById('dl-error');
  const ok = document.getElementById('dl-ok');
  const d = { name: f.elements.name.value, phone: f.elements.phone.value, address: f.elements.address.value, notes: f.elements.notes.value };
  ok.hidden = true;
  const msg = validateDelivery(d);
  if (msg) { err.textContent = msg; err.hidden = false; return; }
  err.hidden = true;
  a.delivery = cleanDelivery(d);
  saveAccount(a);
  resetDelivery();
  renderLoyalty();
  document.getElementById('dl-ok').hidden = false;
});

/* ---------- Cart ---------- */
let cart = [];
let appliedReward = null;
const cartEl = document.getElementById('cart');
const itemsEl = document.getElementById('cart-items');
const counterEl = document.getElementById('cart-counter');
const placeBtn = document.getElementById('place-order');
const cartLoyaltyEl = document.getElementById('cart-loyalty');
const cartDeliveryEl = document.getElementById('cart-delivery');
const cartErrorEl = document.getElementById('cart-error');

function rewardDiscount(r, subtotal) {
  if (r.type === 'off') return Math.min(r.off, subtotal);
  const cups = [];
  cart.forEach(c => { for (let i = 0; i < c.qty; i++) cups.push(Math.round(c.total / c.qty)); });
  cups.sort((x, y) => y - x);
  const free = cups.slice(0, r.count).reduce((s, price) => s + Math.min(price, r.cap), 0);
  return Math.min(free, subtotal);
}

function cartSummary() {
  const subtotal = cart.reduce((s, c) => s + c.total, 0);
  const a = currentAccount();
  let reward = REWARDS.find(r => r.id === appliedReward) || null;
  if (!reward || !a || a.points < reward.points || subtotal === 0) { reward = null; appliedReward = null; }
  const discount = reward ? rewardDiscount(reward, subtotal) : 0;
  const total = subtotal - discount;
  const base = Math.floor(total / PESOS_PER_POINT);
  const tier = a ? tierFor(a.lifetime) : TIERS[0];
  const bonus = Math.floor(base * tier.bonus);
  return { subtotal, discount, total, reward, base, bonus, tier, earn: base + bonus };
}

function renderDelivery() {
  const a = currentAccount();
  const d = orderDelivery;
  if (!cart.length) { cartDeliveryEl.innerHTML = ''; return; }

  if (!deliveryEditing) {
    const isDefault = a && sameDelivery(cleanDelivery(d), a.delivery);
    cartDeliveryEl.innerHTML = `
      <div class="dl-head"><strong>Deliver to</strong>${isDefault ? '<span class="dl-tag">Default</span>' : ''}
        <button type="button" class="link-btn" id="dl-change">Change</button></div>
      <div class="dl-card">
        <div><b>${esc(d.name)}</b> · ${esc(d.phone)}</div>
        <div>${esc(d.address)}</div>
        ${d.notes ? `<div class="dl-notes">Note: ${esc(d.notes)}</div>` : ''}
      </div>`;
    return;
  }

  const hasDefault = a && a.delivery;
  cartDeliveryEl.innerHTML = `
    <div class="dl-head"><strong>Deliver to</strong>
      ${hasDefault ? '<button type="button" class="link-btn" id="dl-usedefault">Use my default</button>' : ''}</div>
    <div class="dl-form">
      <label for="co-name">Name for the drop-off</label>
      <input id="co-name" data-f="name" type="text" maxlength="60" autocomplete="name" value="${esc(d.name)}" />
      <label for="co-phone">Mobile number</label>
      <input id="co-phone" data-f="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="09171234567" value="${esc(d.phone)}" />
      <label for="co-address">Address</label>
      <textarea id="co-address" data-f="address" rows="2" autocomplete="street-address" placeholder="House or unit no., street, barangay, city">${esc(d.address)}</textarea>
      <label for="co-notes">Drop-off notes <small>(optional)</small></label>
      <input id="co-notes" data-f="notes" type="text" maxlength="120" placeholder="Landmark, leave with guard..." value="${esc(d.notes)}" />
      ${a ? `<label class="dl-save"><input type="checkbox" id="co-save" ${saveAsDefault ? 'checked' : ''} /> Save as my default address</label>` : ''}
      <button type="button" class="dl-done" id="dl-done">Done</button>
    </div>`;
}

function renderCart() {
  itemsEl.innerHTML = cart.map((c, i) => `
    <li class="cart-item">
      <img class="cart-thumb" src="${c.img}" alt="${esc(c.name)}" />
      <span class="cart-item-text">${c.qty}x ${c.name} (${c.size})${c.addons.length ? '<br><small>+ ' + c.addons.join(', ') + '</small>' : ''}<br><strong>₱${c.total}</strong></span>
      <button class="remove-btn" data-remove="${i}">Remove</button>
    </li>`).join('');

  const s = cartSummary();
  const a = currentAccount();
  document.getElementById('subtotal-price').textContent = '₱' + s.subtotal;
  document.getElementById('discount-row').hidden = !s.reward;
  document.getElementById('discount-price').textContent = '−₱' + s.discount;
  document.getElementById('total-price').textContent = '₱' + s.total;

  const earnText = `<strong>${s.earn} points</strong>${s.bonus ? ` (includes ${s.bonus} ${s.tier.name} bonus)` : ''}`;
  if (!cart.length) {
    cartLoyaltyEl.innerHTML = '';
  } else if (a) {
    cartLoyaltyEl.innerHTML = `
      <label for="reward-select">Use a reward <small>(you have ${a.points} points)</small></label>
      <select id="reward-select">
        <option value="">No reward</option>
        ${REWARDS.map(r => `<option value="${r.id}" ${r.points > a.points ? 'disabled' : ''} ${s.reward && s.reward.id === r.id ? 'selected' : ''}>${r.label} (${r.points} pts)</option>`).join('')}
      </select>
      <p class="cart-note">You will earn ${earnText} on this order.</p>`;
  } else {
    cartLoyaltyEl.innerHTML = `
      <p class="cart-note" style="margin:0">You could earn ${earnText} on this order.
      <button type="button" class="link-btn" data-goto="rewards">Log in or sign up</button></p>`;
  }

  // Don't rebuild the address form while someone is typing in it
  if (!(deliveryEditing && cartDeliveryEl.contains(document.activeElement) && cart.length)) renderDelivery();

  const count = cart.reduce((n, c) => n + c.qty, 0);
  counterEl.textContent = count;
  counterEl.style.display = count ? 'block' : 'none';
  placeBtn.style.display = cart.length ? 'block' : 'none';
  if (!cart.length) cartErrorEl.hidden = true;
}

cartLoyaltyEl.addEventListener('change', e => {
  if (e.target.id !== 'reward-select') return;
  appliedReward = e.target.value || null;
  renderCart();
});

cartDeliveryEl.addEventListener('input', e => {
  const key = e.target.dataset.f;
  if (key) orderDelivery[key] = e.target.value;
});
cartDeliveryEl.addEventListener('change', e => {
  if (e.target.id === 'co-save') saveAsDefault = e.target.checked;
});
cartDeliveryEl.addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'dl-change') { deliveryEditing = true; renderDelivery(); }
  else if (id === 'dl-usedefault') { resetDelivery(); renderDelivery(); cartErrorEl.hidden = true; }
  else if (id === 'dl-done') {
    const msg = validateDelivery(orderDelivery);
    if (msg) { cartErrorEl.textContent = msg; cartErrorEl.hidden = false; return; }
    cartErrorEl.hidden = true;
    orderDelivery = cleanDelivery(orderDelivery);
    deliveryEditing = false;
    renderDelivery();
  }
});

function toggleCart() {
  cartEl.style.display = cartEl.style.display === 'block' ? 'none' : 'block';
}
document.getElementById('toggle-cart').addEventListener('click', toggleCart);

container.addEventListener('click', e => {
  const id = e.target.dataset.add;
  if (!id) return;
  const m = MENU.find(x => x.id === id);
  const size = document.getElementById('size-' + id).value;
  if (!size) { alert('Please select a size first.'); return; }
  const qty = Math.max(1, parseInt(document.getElementById('quantity-' + id).value) || 1);
  const addons = [...document.querySelectorAll('.addon-' + id + ':checked')].map(c => c.value);
  const unit = (size === 'Small' ? m.small : m.large) + addons.length * ADDON_PRICE;
  cart.push({ name: m.name, img: m.img, size, addons, qty, total: unit * qty });
  renderCart();
  cartEl.style.display = 'block';
});

itemsEl.addEventListener('click', e => {
  const i = e.target.dataset.remove;
  if (i === undefined) return;
  cart.splice(+i, 1);
  renderCart();
});

/* ---------- Place order ---------- */
const modal = document.getElementById('confirmation-modal');
placeBtn.addEventListener('click', () => {
  const msg = validateDelivery(orderDelivery);
  if (msg) {
    deliveryEditing = true;
    renderDelivery();
    cartErrorEl.textContent = msg;
    cartErrorEl.hidden = false;
    return;
  }
  cartErrorEl.hidden = true;
  orderDelivery = cleanDelivery(orderDelivery);
  const s = cartSummary();
  document.getElementById('modal-summary').innerHTML = `
    <div><b>${esc(orderDelivery.name)}</b> · ${esc(orderDelivery.phone)}</div>
    <div>${esc(orderDelivery.address)}</div>
    <div class="modal-total">Total: ₱${s.total}</div>`;
  modal.style.display = 'block';
});
document.getElementById('confirm-no').addEventListener('click', () => { modal.style.display = 'none'; });
document.getElementById('confirm-yes').addEventListener('click', () => {
  modal.style.display = 'none';

  // Settle points and the saved address before the cart is cleared
  const s = cartSummary();
  const a = currentAccount();
  const where = orderDelivery.address;
  let note = '';
  if (a) {
    if (s.reward) {
      a.points -= s.reward.points;
      addHistory(a, 'Redeemed ' + s.reward.label, -s.reward.points);
    }
    if (s.earn > 0) {
      a.points += s.earn;
      a.lifetime += s.earn;
      addHistory(a, 'Order of ₱' + s.total, s.earn);
    }
    if (saveAsDefault) a.delivery = cleanDelivery(orderDelivery);
    saveAccount(a);
    note = ' You earned ' + s.earn + ' points, you now have ' + a.points + '.';
  }

  cart = [];
  appliedReward = null;
  resetDelivery();
  renderLoyalty();
  cartEl.style.display = 'none';
  const msg = document.getElementById('confirmation-message');
  msg.textContent = 'Your order has been confirmed, Thank you for ordering! Drop-off: ' + where + '.' + note;
  msg.style.display = 'block';
  setTimeout(() => { msg.style.display = 'none'; }, 6000);
});

/* ---------- Comment form ---------- */
document.getElementById('comment-form').addEventListener('submit', e => {
  e.preventDefault();
  e.target.reset();
  alert('Thanks for your comment!');
});

resetDelivery();
renderLoyalty();
