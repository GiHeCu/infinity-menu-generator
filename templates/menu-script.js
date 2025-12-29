/**
 * Infinity Menu - Client-side Menu Script
 * Template Version
 *
 * This script handles:
 * - Menu rendering
 * - Cart management
 * - Order form
 * - WhatsApp integration
 * - LocalStorage persistence
 */

(function() {
  'use strict';

  // Get config from window
  const config = window.MENU_CONFIG;

  // State
  let cart = [];
  let menuData = null;

  /**
   * Initialize the menu
   */
  async function init() {
    // Check if restaurant is open
    if (!isRestaurantOpen()) {
      showClosedMessage();
      return;
    }

    try {
      // Load menu data
      const response = await fetch('data/menu-data.json');
      menuData = await response.json();

      // Render the app
      renderApp();

      // Load saved cart
      loadCart();

      // Setup event listeners
      setupEventListeners();

    } catch (error) {
      console.error('Error loading menu:', error);
      showError('Error al cargar el menú. Por favor recarga la página.');
    }
  }

  /**
   * Check if restaurant is currently open
   */
  function isRestaurantOpen() {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const [openH, openM] = config.openTime.split(':').map(Number);
    const [closeH, closeM] = config.closeTime.split(':').map(Number);

    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  }

  /**
   * Show closed message
   */
  function showClosedMessage() {
    const [openH, openM] = config.openTime.split(':').map(Number);
    const timeStr = formatTime(openH, openM);

    document.getElementById('app').innerHTML = `
      <div class="closed-overlay">
        <div class="closed-message">
          <div class="closed-icon">🕐</div>
          <h2 class="closed-title">Horario Cerrado</h2>
          <p class="closed-text">Abrimos mañana a las ${timeStr}</p>
        </div>
      </div>
    `;
  }

  /**
   * Show error message
   */
  function showError(message) {
    document.getElementById('app').innerHTML = `
      <div class="closed-overlay">
        <div class="closed-message">
          <div class="closed-icon">⚠️</div>
          <h2 class="closed-title">Error</h2>
          <p class="closed-text">${escapeHtml(message)}</p>
        </div>
      </div>
    `;
  }

  /**
   * Render the main application
   */
  function renderApp() {
    const categories = [
      { key: 'mainDishes', icon: '🍳', title: 'Platillos Principales', defaultOpen: true },
      { key: 'croissants', icon: '🥐', title: 'Croissants' },
      { key: 'desserts', icon: '🍰', title: 'Postres' },
      { key: 'hotDrinks', icon: '☕', title: 'Bebidas Calientes' },
      { key: 'coldDrinks', icon: '🧊', title: 'Bebidas Frías' },
      { key: 'sides', icon: '🥗', title: 'Secundarios' }
    ];

    // Render logo
    const logoHtml = menuData.logo
      ? '<img src="images/logo.webp" alt="Logo">'
      : '<span class="menu-logo-emoji">🍽️</span>';

    // Render categories
    const categoriesHtml = categories
      .map(cat => renderCategory(cat))
      .filter(html => html !== '')
      .join('');

    // Render suggestions
    const suggestionsHtml = renderSuggestions();

    document.getElementById('app').innerHTML = `
      <header class="menu-header">
        <div class="menu-logo">${logoHtml}</div>
        <h1 class="menu-title">${escapeHtml(config.restaurant)}</h1>
        <p class="menu-schedule">${formatSchedule()}</p>
        <div class="menu-status">
          <span class="menu-status-dot"></span>
          <span>Abierto ahora</span>
        </div>
      </header>

      <div class="menu-categories">
        ${categoriesHtml}
      </div>

      ${suggestionsHtml}

      <button class="cart-fab" id="cartBtn" aria-label="Ver carrito">
        🛒
        <span class="cart-badge" id="cartBadge">0</span>
      </button>

      <div class="modal-overlay" id="cartModal">
        <div class="modal-content" role="dialog" aria-labelledby="cartTitle">
          <div class="modal-header">
            <h2 class="modal-title" id="cartTitle">Tu Pedido</h2>
            <button class="modal-close" id="closeCart" aria-label="Cerrar">✕</button>
          </div>
          <div class="modal-body" id="cartBody">
            <!-- Cart content -->
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render a category section
   */
  function renderCategory(cat) {
    const items = menuData[cat.key]?.filter(item => item.name?.trim()) || [];

    if (items.length === 0) return '';

    const itemsHtml = items
      .map((item, index) => renderItem(item, cat.key, index))
      .join('');

    return `
      <div class="category ${cat.defaultOpen ? 'open' : ''}" data-category="${cat.key}">
        <div class="category-header" role="button" tabindex="0" aria-expanded="${cat.defaultOpen}">
          <span class="category-title">
            <span class="category-icon">${cat.icon}</span>
            <span>${cat.title}</span>
            <span class="category-count">${items.length}</span>
          </span>
          <span class="category-arrow">▼</span>
        </div>
        <div class="category-items">
          ${itemsHtml}
        </div>
      </div>
    `;
  }

  /**
   * Render a menu item
   */
  function renderItem(item, category, index) {
    const imageSrc = item.image ? `images/${category}-${index}.webp` : null;
    const emoji = getItemEmoji(item.name);

    return `
      <div class="menu-item" data-id="${item.id}" data-category="${category}">
        <div class="item-image">
          ${imageSrc
            ? `<img src="${imageSrc}" alt="${escapeHtml(item.name)}" loading="lazy">`
            : emoji
          }
        </div>
        <div class="item-info">
          <div class="item-name">${escapeHtml(item.name)}</div>
          <div class="item-price">$${formatPrice(item.price)}</div>
        </div>
        <button class="item-add" data-add="${item.id}" aria-label="Agregar ${escapeHtml(item.name)}">
          +
        </button>
      </div>
    `;
  }

  /**
   * Render suggestions section
   */
  function renderSuggestions() {
    const suggestions = menuData.suggestions || [];

    if (suggestions.length === 0) return '';

    const emojis = {
      tacos: '🌮',
      hamburguesas: '🍔',
      pizza: '🍕',
      sushi: '🍣'
    };

    const buttonsHtml = suggestions.map(s => `
      <button class="suggestion-btn" data-suggestion="${s}">
        ${emojis[s] || '✨'} ${capitalize(s)}
      </button>
    `).join('');

    return `
      <div class="suggestions-section">
        <p class="suggestions-title">¿Qué te gustaría ver en el menú?</p>
        <div class="suggestions-buttons">
          ${buttonsHtml}
        </div>
      </div>
    `;
  }

  /**
   * Setup event listeners
   */
  function setupEventListeners() {
    // Category toggles
    document.querySelectorAll('.category-header').forEach(header => {
      header.addEventListener('click', () => toggleCategory(header));
      header.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleCategory(header);
        }
      });
    });

    // Add to cart buttons
    document.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        addToCart(btn.dataset.add);
        animateButton(btn);
      });
    });

    // Cart button
    document.getElementById('cartBtn').addEventListener('click', openCart);

    // Close cart
    document.getElementById('closeCart').addEventListener('click', closeCart);

    // Click outside to close
    document.getElementById('cartModal').addEventListener('click', (e) => {
      if (e.target.id === 'cartModal') closeCart();
    });

    // Suggestion buttons
    document.querySelectorAll('[data-suggestion]').forEach(btn => {
      btn.addEventListener('click', () => {
        btn.style.background = 'var(--success)';
        btn.style.color = 'white';
        btn.style.borderColor = 'var(--success)';
        btn.textContent = '✓ ¡Gracias!';
        btn.disabled = true;
      });
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCart();
    });
  }

  /**
   * Toggle category accordion
   */
  function toggleCategory(header) {
    const category = header.closest('.category');
    const isOpen = category.classList.toggle('open');
    header.setAttribute('aria-expanded', isOpen);
  }

  /**
   * Animate add button
   */
  function animateButton(btn) {
    btn.style.transform = 'scale(0.8)';
    setTimeout(() => {
      btn.style.transform = '';
    }, 150);
  }

  /**
   * Add item to cart
   */
  function addToCart(itemId) {
    // Find item in menu data
    let item = null;
    let category = null;

    const categories = ['mainDishes', 'croissants', 'desserts', 'hotDrinks', 'coldDrinks', 'sides'];

    for (const cat of categories) {
      const found = menuData[cat]?.find(i => i.id === itemId);
      if (found) {
        item = found;
        category = cat;
        break;
      }
    }

    if (!item) return;

    // Check limits
    if (category === 'mainDishes' || category === 'croissants') {
      const mainCount = cart
        .filter(c => c.category === 'mainDishes' || c.category === 'croissants')
        .reduce((sum, c) => sum + c.qty, 0);

      if (mainCount >= config.mainDishLimit) {
        showToast(`Máximo ${config.mainDishLimit} platillos principales por pedido`);
        return;
      }
    }

    if (category === 'sides') {
      const sidesCount = cart
        .filter(c => c.category === 'sides')
        .reduce((sum, c) => sum + c.qty, 0);

      if (sidesCount >= config.sidesLimit) {
        showToast(`Máximo ${config.sidesLimit} secundarios por pedido`);
        return;
      }
    }

    // Add or increment
    const existing = cart.find(c => c.id === itemId);
    if (existing) {
      existing.qty++;
    } else {
      cart.push({
        id: itemId,
        name: item.name,
        price: item.price,
        qty: 1,
        category
      });
    }

    saveCart();
    updateCartBadge();
    showToast(`${item.name} agregado`);
  }

  /**
   * Update cart badge
   */
  function updateCartBadge() {
    const total = cart.reduce((sum, c) => sum + c.qty, 0);
    const badge = document.getElementById('cartBadge');
    badge.textContent = total;

    // Animate badge
    badge.style.transform = 'scale(1.3)';
    setTimeout(() => {
      badge.style.transform = '';
    }, 200);
  }

  /**
   * Open cart modal
   */
  function openCart() {
    renderCart();
    document.getElementById('cartModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  /**
   * Close cart modal
   */
  function closeCart() {
    document.getElementById('cartModal').classList.remove('open');
    document.body.style.overflow = '';
  }

  /**
   * Render cart content
   */
  function renderCart() {
    const body = document.getElementById('cartBody');

    if (cart.length === 0) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🛒</div>
          <p class="cart-empty-text">Tu carrito está vacío</p>
        </div>
      `;
      return;
    }

    const hasMainDish = cart.some(c =>
      c.category === 'mainDishes' || c.category === 'croissants'
    );

    const total = cart.reduce((sum, c) => sum + (c.price * c.qty), 0);

    const itemsHtml = cart.map(item => `
      <div class="cart-item">
        <div class="cart-item-info">
          <div class="cart-item-name">${escapeHtml(item.name)}</div>
          <div class="cart-item-price">$${formatPrice(item.price * item.qty)}</div>
        </div>
        <div class="cart-item-qty">
          <button class="qty-btn" data-qty-minus="${item.id}" aria-label="Reducir cantidad">−</button>
          <span class="qty-value">${item.qty}</span>
          <button class="qty-btn" data-qty-plus="${item.id}" aria-label="Aumentar cantidad">+</button>
        </div>
      </div>
    `).join('');

    body.innerHTML = `
      <div id="cartItems">
        ${itemsHtml}
      </div>

      <div class="cart-total">
        <div class="cart-total-row">
          <span>Total</span>
          <span class="cart-total-price">$${formatPrice(total)}</span>
        </div>

        ${!hasMainDish ? `
          <div class="cart-warning">
            ⚠️ Agrega al menos 1 platillo principal
          </div>
        ` : ''}

        <button
          class="btn btn-primary"
          id="checkoutBtn"
          ${!hasMainDish ? 'disabled' : ''}
        >
          Continuar con el pedido
        </button>
      </div>
    `;

    // Quantity buttons
    body.querySelectorAll('[data-qty-minus]').forEach(btn => {
      btn.addEventListener('click', () => decreaseQty(btn.dataset.qtyMinus));
    });

    body.querySelectorAll('[data-qty-plus]').forEach(btn => {
      btn.addEventListener('click', () => addToCart(btn.dataset.qtyPlus));
    });

    // Checkout button
    document.getElementById('checkoutBtn')?.addEventListener('click', showCheckoutForm);
  }

  /**
   * Decrease item quantity
   */
  function decreaseQty(itemId) {
    const item = cart.find(c => c.id === itemId);
    if (item) {
      item.qty--;
      if (item.qty <= 0) {
        cart = cart.filter(c => c.id !== itemId);
      }
      saveCart();
      updateCartBadge();
      renderCart();
    }
  }

  /**
   * Show checkout form
   */
  function showCheckoutForm() {
    const body = document.getElementById('cartBody');
    const pickupTimes = generatePickupTimes();

    const companiesOptions = config.companies
      .map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join('');

    const timesOptions = pickupTimes
      .map(t => `<option value="${t.value}">${t.label}</option>`)
      .join('');

    body.innerHTML = `
      <form id="orderForm">
        <div class="form-group">
          <label class="form-label">Nombre del empleado *</label>
          <input
            type="text"
            class="form-input"
            name="name"
            required
            placeholder="Tu nombre completo"
            autocomplete="name"
          >
        </div>

        <div class="form-group">
          <label class="form-label">Empresa *</label>
          <select class="form-select" name="company" required>
            <option value="">Selecciona tu empresa</option>
            ${companiesOptions}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Teléfono *</label>
          <input
            type="tel"
            class="form-input"
            name="phone"
            required
            placeholder="(81) 1234-5678"
            maxlength="14"
            autocomplete="tel"
          >
        </div>

        <div class="form-group">
          <label class="form-label">Hora de recogida *</label>
          <select class="form-select" name="pickupTime" required>
            <option value="">Selecciona una hora</option>
            ${timesOptions}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Comentarios (opcional)</label>
          <textarea
            class="form-textarea"
            name="comments"
            rows="3"
            placeholder="Indicaciones especiales para tu pedido..."
          ></textarea>
        </div>

        <button type="submit" class="btn btn-whatsapp">
          📱 Enviar por WhatsApp
        </button>
      </form>
    `;

    // Phone mask
    const phoneInput = body.querySelector('[name="phone"]');
    phoneInput.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\D/g, '');
      if (value.length > 10) value = value.slice(0, 10);

      if (value.length > 6) {
        value = `(${value.slice(0, 2)}) ${value.slice(2, 6)}-${value.slice(6)}`;
      } else if (value.length > 2) {
        value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
      } else if (value.length > 0) {
        value = `(${value}`;
      }

      e.target.value = value;
    });

    // Form submit
    document.getElementById('orderForm').addEventListener('submit', sendOrder);
  }

  /**
   * Generate pickup time options
   */
  function generatePickupTimes() {
    const times = [];
    const now = new Date();
    const minTime = new Date(now.getTime() + config.prepTime * 60000);

    const [closeH, closeM] = config.closeTime.split(':').map(Number);
    const closeMinutes = closeH * 60 + closeM;

    // Start from next 30-minute block
    let startHour = minTime.getHours();
    let startMin = minTime.getMinutes() < 30 ? 30 : 0;
    if (minTime.getMinutes() >= 30) startHour++;

    for (let h = startHour; h <= 23; h++) {
      for (let m = (h === startHour ? startMin : 0); m < 60; m += 30) {
        const totalMin = h * 60 + m;
        if (totalMin >= closeMinutes) break;

        const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        const label = formatTime(h, m);

        times.push({ value, label });
      }
    }

    return times;
  }

  /**
   * Send order via WhatsApp
   */
  function sendOrder(e) {
    e.preventDefault();

    const form = e.target;
    const data = {
      name: form.name.value,
      company: form.company.value,
      phone: form.phone.value,
      pickupTime: form.pickupTime.value,
      comments: form.comments.value
    };

    // Format pickup time
    const [h, m] = data.pickupTime.split(':').map(Number);
    const timeStr = formatTime(h, m);

    // Build WhatsApp message
    let message = `🍽️ PEDIDO EMPLEADO - ${config.restaurant}\n\n`;
    message += `Nombre: ${data.name}\n`;
    message += `Empresa: ${data.company}\n`;
    message += `Tel: ${data.phone}\n`;
    message += `Hora de recogida: ${timeStr}\n`;
    message += `\n━━━━━━━━━━━━━━━━━━\n`;
    message += `ORDEN:\n`;
    message += `━━━━━━━━━━━━━━━━━━\n\n`;

    // Group items by category
    const categoryNames = {
      mainDishes: 'PLATILLOS PRINCIPALES',
      croissants: 'CROISSANTS',
      desserts: 'POSTRES',
      hotDrinks: 'BEBIDAS CALIENTES',
      coldDrinks: 'BEBIDAS FRÍAS',
      sides: 'SECUNDARIOS'
    };

    for (const [key, title] of Object.entries(categoryNames)) {
      const items = cart.filter(c => c.category === key);
      if (items.length > 0) {
        message += `${title}:\n`;
        items.forEach(item => {
          message += `- ${item.qty}x ${item.name}\n`;
        });
        message += `\n`;
      }
    }

    if (data.comments) {
      message += `━━━━━━━━━━━━━━━━━━\n`;
      message += `💬 NOTAS:\n${data.comments}\n`;
      message += `━━━━━━━━━━━━━━━━━━\n`;
    }

    // Open WhatsApp
    const encoded = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/52${config.whatsapp}?text=${encoded}`;

    window.open(whatsappUrl, '_blank');

    // Show success
    showSuccess(timeStr);

    // Clear cart
    cart = [];
    saveCart();
    updateCartBadge();
  }

  /**
   * Show success message
   */
  function showSuccess(time) {
    const body = document.getElementById('cartBody');

    body.innerHTML = `
      <div class="success-message">
        <div class="success-icon">✅</div>
        <h2 class="success-title">¡Pedido enviado!</h2>
        <p class="success-text">Tu pedido estará listo a las ${time}</p>
        <button class="btn btn-primary" onclick="location.reload()">
          Hacer otro pedido
        </button>
      </div>
    `;
  }

  /**
   * Show toast notification
   */
  function showToast(message) {
    // Remove existing toast
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 100px;
      left: 50%;
      transform: translateX(-50%);
      background: var(--dark);
      color: white;
      padding: 12px 24px;
      border-radius: 8px;
      font-size: 14px;
      z-index: 400;
      animation: fadeInUp 0.3s ease;
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'fadeOut 0.3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  }

  // Add toast animations
  const style = document.createElement('style');
  style.textContent = `
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateX(-50%) translateY(20px); }
      to { opacity: 1; transform: translateX(-50%) translateY(0); }
    }
    @keyframes fadeOut {
      from { opacity: 1; }
      to { opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  /**
   * Save cart to localStorage
   */
  function saveCart() {
    const data = {
      cart,
      expires: Date.now() + (12 * 60 * 60 * 1000) // 12 hours
    };
    localStorage.setItem('infinityMenuCart', JSON.stringify(data));
  }

  /**
   * Load cart from localStorage
   */
  function loadCart() {
    try {
      const saved = localStorage.getItem('infinityMenuCart');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.expires > Date.now()) {
          cart = data.cart || [];
          updateCartBadge();
        } else {
          localStorage.removeItem('infinityMenuCart');
        }
      }
    } catch (e) {
      console.warn('Could not load cart:', e);
    }
  }

  // ========================================
  // UTILITY FUNCTIONS
  // ========================================

  /**
   * Format time to 12-hour format
   */
  function formatTime(hour, min) {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour}:${String(min).padStart(2, '0')} ${period}`;
  }

  /**
   * Format schedule
   */
  function formatSchedule() {
    const [openH, openM] = config.openTime.split(':').map(Number);
    const [closeH, closeM] = config.closeTime.split(':').map(Number);

    return `${formatTime(openH, openM)} - ${formatTime(closeH, closeM)}`;
  }

  /**
   * Format price
   */
  function formatPrice(price) {
    return (parseFloat(price) || 0).toFixed(2);
  }

  /**
   * Get emoji for item name
   */
  function getItemEmoji(name) {
    if (!name) return '🍽️';

    const lower = name.toLowerCase();
    const emojiMap = {
      'café': '☕', 'coffee': '☕', 'americano': '☕', 'espresso': '☕',
      'latte': '☕', 'cappuccino': '☕', 'capuccino': '☕',
      'té': '🍵', 'tea': '🍵', 'chai': '🍵',
      'jugo': '🧃', 'juice': '🧃',
      'agua': '💧', 'water': '💧',
      'refresco': '🥤', 'soda': '🥤',
      'croissant': '🥐',
      'pan': '🥖', 'bread': '🥖',
      'pastel': '🍰', 'cake': '🍰', 'tarta': '🍰',
      'ensalada': '🥗', 'salad': '🥗',
      'huevo': '🍳', 'eggs': '🍳', 'huevos': '🍳',
      'chilaquiles': '🍳', 'tostada': '🍳',
      'tacos': '🌮', 'taco': '🌮',
      'burrito': '🌯',
      'hamburguesa': '🍔', 'burger': '🍔',
      'sandwich': '🥪', 'sándwich': '🥪',
      'hot dog': '🌭',
      'pizza': '🍕',
      'pasta': '🍝', 'spaghetti': '🍝',
      'sopa': '🍲', 'soup': '🍲',
      'fruta': '🍓', 'fruit': '🍓',
      'helado': '🍦', 'ice cream': '🍦',
      'chocolate': '🍫',
      'galleta': '🍪', 'cookie': '🍪',
      'dona': '🍩', 'donut': '🍩',
      'smoothie': '🥤', 'batido': '🥤',
      'waffle': '🧇',
      'pancake': '🥞', 'hotcakes': '🥞', 'hot cakes': '🥞'
    };

    for (const [key, emoji] of Object.entries(emojiMap)) {
      if (lower.includes(key)) return emoji;
    }

    return '🍽️';
  }

  /**
   * Escape HTML
   */
  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Capitalize string
   */
  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // Start the app
  init();

})();
