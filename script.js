document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('.nav');
  const menuButton = document.querySelector('.menu-toggle');
  menuButton?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  }));

  const CART_KEY = 'yoruHashiriDemoCartV1';
  const cartBox = document.querySelector('.cart-items');
  const cartCountLabel = document.querySelector('.cart-count');
  const totalLabel = document.querySelector('.cart-total strong');
  const form = document.querySelector('#order-form');
  const modal = document.querySelector('.modal');
  let cart = loadCart();

  function loadCart() {
    try {
      const value = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(value) ? value.filter(item => item && typeof item.id === 'string' && Number.isFinite(Number(item.price)) && Number(item.qty) > 0) : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* Storage may be unavailable */ }
    renderCart();
  }

  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const total = cart.reduce((sum, item) => sum + item.qty * item.price, 0);
    if (cartCountLabel) cartCountLabel.textContent = String(count);
    if (totalLabel) totalLabel.textContent = formatPrice(total);
    if (!cartBox) return;
    if (cart.length === 0) {
      cartBox.innerHTML = '<p class="empty-cart">Пусто — выбери вещь из дропа.</p>';
      return;
    }
    cartBox.innerHTML = cart.map(item => `
      <div class="cart-item" data-id="${escapeHTML(item.id)}">
        <span>${escapeHTML(item.name)}</span>
        <div class="quantity-control">
          <button type="button" data-action="decrease" aria-label="Уменьшить количество">−</button>
          <span>${item.qty}</span>
          <button type="button" data-action="increase" aria-label="Увеличить количество">＋</button>
        </div>
        <strong>${formatPrice(item.price * item.qty)}</strong>
        <button class="remove-item" type="button" data-action="remove" aria-label="Удалить товар">×</button>
      </div>`).join('');
  }

  document.querySelectorAll('.add-to-cart').forEach(button => button.addEventListener('click', () => {
    const card = button.closest('.product-card');
    const item = cart.find(product => product.id === card.dataset.id);
    if (item) item.qty += 1;
    else cart.push({ id: card.dataset.id, name: card.dataset.name, price: Number(card.dataset.price), qty: 1 });
    saveCart();
    showToast(`${card.dataset.name} добавлен в корзину`);
  }));

  cartBox?.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const row = button.closest('.cart-item');
    const item = cart.find(product => product.id === row.dataset.id);
    if (!item) return;
    if (button.dataset.action === 'increase') item.qty += 1;
    if (button.dataset.action === 'decrease') item.qty -= 1;
    if (button.dataset.action === 'remove' || item.qty <= 0) cart = cart.filter(product => product.id !== item.id);
    saveCart();
  });

  document.querySelector('.clear-cart')?.addEventListener('click', () => {
    cart = [];
    saveCart();
    showToast('Корзина очищена');
  });

  document.querySelector('.cart-trigger')?.addEventListener('click', () => {
    document.querySelector('#order').scrollIntoView({ behavior: 'smooth' });
  });

  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (!cart.length) {
      document.querySelector('.order-message').textContent = 'Корзина пуста — сначала добавь товар.';
      showToast('Добавь хотя бы один товар');
      return;
    }
    const data = new FormData(form);
    const products = cart.map(item => `${item.name} × ${item.qty}`).join(', ');
    const teeIncluded = cart.some(item => item.id === 'yoru-tee');
    const size = teeIncluded ? String(data.get('size')) : 'не требуется';
    document.querySelector('.modal-text').textContent = `Демо-заказ: ${products}. Размер футболки: ${size}. Регион: ${data.get('region')}. Данные не отправлены, заказ не оформлен и оплата не произведена.`;
    openModal();
  });

  function openModal() {
    modal?.classList.add('open');
    modal?.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    document.querySelector('.modal-close')?.focus();
  }
  function closeModal() {
    modal?.classList.remove('open');
    modal?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  document.querySelector('.modal-close')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  document.querySelector('.modal-done')?.addEventListener('click', () => {
    closeModal();
    cart = [];
    saveCart();
    form?.reset();
    const message = document.querySelector('.order-message');
    if (message) message.textContent = 'Демо-сценарий завершён. Для реальных заказов подключи сервер и оплату.';
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal?.classList.contains('open')) closeModal();
  });

  document.querySelectorAll('.faq-list details').forEach(detail => detail.addEventListener('toggle', () => {
    if (detail.open) document.querySelectorAll('.faq-list details').forEach(other => { if (other !== detail) other.open = false; });
  }));

  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();

  const revealItems = document.querySelectorAll('.section-top, .section-heading, .product-card, .culture-image, .culture-copy, .shipping-steps, .order-layout, .faq-layout, .closing > *');
  revealItems.forEach(item => item.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.1 });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add('visible'));

  let toastTimer;
  function showToast(message) {
    const toast = document.querySelector('.toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }
  function formatPrice(value) {
    return `${Number(value).toLocaleString('ru-RU')} ₽`;
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }
  renderCart();
});