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
   Loyalty (Big Brew Rewards)
   Members are saved in this browser (localStorage), keyed by
   mobile number. There is no server, so points do not sync
   across devices.
   ========================================================= */
const PESOS_PER_POINT = 10;   // spend ₱10, earn 1 point
const WELCOME_BONUS = 10;     // points for joining (set 0 to turn off)
const REWARDS = [
  { id: 'off20',  points: 40,  off: 20,  label: '₱20 off' },
  { id: 'off50',  points: 90,  off: 50,  label: '₱50 off' },
  { id: 'off100', points: 170, off: 100, label: '₱100 off' }
];
const MEMBERS_KEY = 'bigbrew_members_v1';
const SESSION_KEY = 'bigbrew_member_session_v1';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function loadMembers() {
  try { return JSON.parse(localStorage.getItem(MEMBERS_KEY)) || {}; } catch (e) { return {}; }
}
function saveMember(m) {
  try {
    const all = loadMembers();
    all[m.phone] = m;
    localStorage.setItem(MEMBERS_KEY, JSON.stringify(all));
  } catch (e) { /* storage blocked: points just won't persist */ }
}
function setSession(phone) {
  try {
    if (phone) localStorage.setItem(SESSION_KEY, phone); else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
  sessionPhone = phone;
}
let sessionPhone = (() => { try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; } })();

function currentMember() {
  return sessionPhone ? (loadMembers()[sessionPhone] || null) : null;
}
function normalizePhone(raw) {
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('63') && d.length === 12) d = '0' + d.slice(2);
  if (d.length === 10 && d.startsWith('9')) d = '0' + d;
  return /^09\d{9}$/.test(d) ? d : null;
}
const maskPhone = p => p.slice(0, 4) + ' *** ' + p.slice(-4);

function addHistory(m, text, pts) {
  m.history.unshift({ date: new Date().toISOString(), text, pts });
  m.history = m.history.slice(0, 20);
}

const memberPanel = document.getElementById('member-panel');
const rewardListEl = document.getElementById('reward-list');
const navPoints = document.getElementById('nav-points');
const orderLoyalty = document.getElementById('order-loyalty');

function renderMemberPanel() {
  const m = currentMember();
  if (!m) {
    memberPanel.innerHTML = `
      <h2>Join or sign in</h2>
      <p>Enter your mobile number. New here? Add your name and you get <strong>${WELCOME_BONUS} welcome points</strong>.</p>
      <form id="join-form" novalidate>
        <label for="rw-phone">Mobile number</label>
        <input id="rw-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="09171234567" required />
        <label for="rw-name">Name <small>(new members only)</small></label>
        <input id="rw-name" name="name" type="text" autocomplete="name" maxlength="40" />
        <p class="form-error" id="rw-error" role="alert" hidden></p>
        <button type="submit" class="rw-btn">Continue</button>
      </form>
      <p class="rw-note">Your points are saved in this browser on this device.</p>`;
    return;
  }

  const next = REWARDS.find(r => r.points > m.points);
  const pct = next ? Math.min(100, Math.round((m.points / next.points) * 100)) : 100;
  const nextText = next
    ? `${next.points - m.points} more points for ${next.label}`
    : 'You have enough points for every reward.';
  const rows = m.history.slice(0, 6).map(h => `
    <li><span>${esc(new Date(h.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }))} · ${esc(h.text)}</span>
    <span class="${h.pts >= 0 ? 'pts-plus' : 'pts-minus'}">${h.pts >= 0 ? '+' : '−'}${Math.abs(h.pts)}</span></li>`).join('');

  memberPanel.innerHTML = `
    <h2>Hi, ${esc(m.name)}</h2>
    <p class="rw-note" style="margin-top:0">${esc(maskPhone(m.phone))}</p>
    <div class="member-points">${m.points}<small> points</small></div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
    <p class="rw-note" style="margin-top:0">${nextText}</p>
    <p>Redeem your rewards at checkout, in your cart on the Order page.</p>
    <button class="rw-btn" type="button" data-goto="order">Order now</button>
    <button class="rw-btn rw-btn-line" type="button" id="rw-signout">Sign out</button>
    <h3>Recent activity</h3>
    ${rows ? `<ul class="history">${rows}</ul>` : '<p class="rw-note">No activity yet. Place an order to earn points.</p>'}`;
}

function renderRewardList() {
  const m = currentMember();
  rewardListEl.innerHTML = REWARDS.map(r => {
    const ready = m && m.points >= r.points;
    return `<li class="${ready ? 'ready' : ''}">
      <span><b>${r.label}</b><br /><small>on your order</small></span>
      <span>${r.points} pts${ready ? ' · ready' : ''}</span></li>`;
  }).join('');
}

function renderLoyalty() {
  const m = currentMember();
  renderMemberPanel();
  renderRewardList();
  if (m) {
    navPoints.textContent = m.points + ' pts';
    navPoints.hidden = false;
    orderLoyalty.innerHTML = `Hi, ${esc(m.name)}! You have <strong>${m.points} points</strong>. <button type="button" class="link-btn" data-goto="rewards">View rewards</button>`;
  } else {
    navPoints.hidden = true;
    orderLoyalty.innerHTML = `Earn 1 point for every ₱${PESOS_PER_POINT} you spend. <button type="button" class="link-btn" data-goto="rewards">Join Rewards</button>`;
  }
  renderCart();
}

memberPanel.addEventListener('submit', e => {
  if (e.target.id !== 'join-form') return;
  e.preventDefault();
  const err = document.getElementById('rw-error');
  const fail = msg => { err.textContent = msg; err.hidden = false; };
  const phone = normalizePhone(e.target.phone.value);
  const name = e.target.name.value.trim();
  if (!phone) return fail('Enter a valid mobile number, like 09171234567.');

  let m = loadMembers()[phone];
  if (!m) {
    if (!name) return fail('Add your name to join.');
    m = { name, phone, points: 0, lifetime: 0, joined: new Date().toISOString(), history: [] };
    if (WELCOME_BONUS > 0) {
      m.points = WELCOME_BONUS;
      m.lifetime = WELCOME_BONUS;
      addHistory(m, 'Welcome bonus', WELCOME_BONUS);
    }
    saveMember(m);
  }
  setSession(phone);
  renderLoyalty();
});

memberPanel.addEventListener('click', e => {
  if (e.target.id !== 'rw-signout') return;
  setSession(null);
  appliedReward = null;
  renderLoyalty();
});

/* ---------- Cart ---------- */
let cart = [];
let appliedReward = null;
const cartEl = document.getElementById('cart');
const itemsEl = document.getElementById('cart-items');
const counterEl = document.getElementById('cart-counter');
const placeBtn = document.getElementById('place-order');
const cartLoyaltyEl = document.getElementById('cart-loyalty');

function cartSummary() {
  const subtotal = cart.reduce((s, c) => s + c.total, 0);
  const m = currentMember();
  let reward = REWARDS.find(r => r.id === appliedReward) || null;
  if (!reward || !m || m.points < reward.points || subtotal === 0) { reward = null; appliedReward = null; }
  const discount = reward ? Math.min(reward.off, subtotal) : 0;
  const total = subtotal - discount;
  return { subtotal, discount, total, reward, earn: Math.floor(total / PESOS_PER_POINT) };
}

function renderCart() {
  itemsEl.innerHTML = cart.map((c, i) => `
    <li class="cart-item">
      <span>${c.qty}x ${c.name} (${c.size})${c.addons.length ? ' + ' + c.addons.join(', ') : ''} — ₱${c.total}</span>
      <button class="remove-btn" data-remove="${i}">Remove</button>
    </li>`).join('');

  const s = cartSummary();
  const m = currentMember();
  document.getElementById('subtotal-price').textContent = '₱' + s.subtotal;
  document.getElementById('discount-row').hidden = !s.reward;
  document.getElementById('discount-price').textContent = '−₱' + s.discount;
  document.getElementById('total-price').textContent = '₱' + s.total;

  if (!cart.length) {
    cartLoyaltyEl.innerHTML = '';
  } else if (m) {
    cartLoyaltyEl.innerHTML = `
      <label for="reward-select">Use a reward <small>(you have ${m.points} points)</small></label>
      <select id="reward-select">
        <option value="">No reward</option>
        ${REWARDS.map(r => `<option value="${r.id}" ${r.points > m.points ? 'disabled' : ''} ${s.reward && s.reward.id === r.id ? 'selected' : ''}>${r.label} (${r.points} pts)</option>`).join('')}
      </select>
      <p class="cart-note">You will earn <strong>${s.earn} points</strong> on this order.</p>`;
  } else {
    cartLoyaltyEl.innerHTML = `
      <p class="cart-note" style="margin:0">You could earn <strong>${s.earn} points</strong> on this order.
      <button type="button" class="link-btn" data-goto="rewards">Join Rewards</button></p>`;
  }

  const count = cart.reduce((n, c) => n + c.qty, 0);
  counterEl.textContent = count;
  counterEl.style.display = count ? 'block' : 'none';
  placeBtn.style.display = cart.length ? 'block' : 'none';
}

cartLoyaltyEl.addEventListener('change', e => {
  if (e.target.id !== 'reward-select') return;
  appliedReward = e.target.value || null;
  renderCart();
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
  cart.push({ name: m.name, size, addons, qty, total: unit * qty });
  renderCart();
  cartEl.style.display = 'block';
});

itemsEl.addEventListener('click', e => {
  const i = e.target.dataset.remove;
  if (i === undefined) return;
  cart.splice(+i, 1);
  renderCart();
});

const modal = document.getElementById('confirmation-modal');
placeBtn.addEventListener('click', () => { modal.style.display = 'block'; });
document.getElementById('confirm-no').addEventListener('click', () => { modal.style.display = 'none'; });
document.getElementById('confirm-yes').addEventListener('click', () => {
  modal.style.display = 'none';

  // Settle loyalty points before the cart is cleared
  const s = cartSummary();
  const m = currentMember();
  let note = '';
  if (m) {
    if (s.reward) {
      m.points -= s.reward.points;
      addHistory(m, 'Redeemed ' + s.reward.label, -s.reward.points);
    }
    if (s.earn > 0) {
      m.points += s.earn;
      m.lifetime += s.earn;
      addHistory(m, 'Order of ₱' + s.total, s.earn);
    }
    saveMember(m);
    note = ' You earned ' + s.earn + ' points, you now have ' + m.points + '.';
  }

  cart = [];
  appliedReward = null;
  renderLoyalty();
  cartEl.style.display = 'none';
  const msg = document.getElementById('confirmation-message');
  msg.textContent = 'Your order has been confirmed, Thank you for ordering!' + note;
  msg.style.display = 'block';
  setTimeout(() => { msg.style.display = 'none'; }, 5000);
});

/* ---------- Comment form ---------- */
document.getElementById('comment-form').addEventListener('submit', e => {
  e.preventDefault();
  e.target.reset();
  alert('Thanks for your comment!');
});

renderLoyalty();
