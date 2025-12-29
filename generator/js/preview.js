/**
 * Preview Module - Real-time menu preview
 * Infinity Menu Generator
 */

const Preview = (function() {
  'use strict';

  let previewContainer;
  let currentData = null;

  /**
   * Initialize preview module
   */
  function init() {
    previewContainer = document.getElementById('previewContent');
    if (!previewContainer) return;

    // Initial render
    render({});
  }

  /**
   * Update preview with new data
   */
  function update(data) {
    currentData = data;
    render(data);
  }

  /**
   * Render preview
   */
  function render(data) {
    if (!previewContainer) return;

    const primaryColor = data.primaryColor || '#D2691E';
    const secondaryColor = data.secondaryColor || '#FFD700';
    const restaurantName = data.restaurantName || 'Nombre del Restaurante';

    // Count items per category
    const mainDishesCount = data.mainDishes?.filter(d => d.name?.trim()).length || 0;
    const croissantsCount = data.croissants?.filter(d => d.name?.trim()).length || 0;
    const dessertsCount = data.desserts?.filter(d => d.name?.trim()).length || 0;
    const hotDrinksCount = data.hotDrinks?.filter(d => d.name?.trim()).length || 0;
    const coldDrinksCount = data.coldDrinks?.filter(d => d.name?.trim()).length || 0;
    const sidesCount = data.sides?.filter(d => d.name?.trim()).length || 0;

    previewContainer.innerHTML = `
      <style>
        .preview-menu {
          --primary: ${primaryColor};
          --secondary: ${secondaryColor};
          font-family: 'Segoe UI', system-ui, sans-serif;
          background: #f5f5f5;
          min-height: 100%;
        }

        .preview-header {
          background: linear-gradient(135deg, var(--primary) 0%, ${adjustColor(primaryColor, -20)} 100%);
          color: white;
          padding: 20px;
          text-align: center;
        }

        .preview-logo {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: white;
          margin: 0 auto 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          overflow: hidden;
        }

        .preview-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .preview-title {
          font-size: 18px;
          font-weight: 700;
          margin-bottom: 4px;
        }

        .preview-schedule {
          font-size: 12px;
          opacity: 0.9;
        }

        .preview-categories {
          padding: 16px;
        }

        .preview-category {
          background: white;
          border-radius: 12px;
          margin-bottom: 12px;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }

        .preview-category-header {
          padding: 14px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          border-bottom: 1px solid #eee;
        }

        .preview-category-header:hover {
          background: #fafafa;
        }

        .preview-category-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 14px;
        }

        .preview-category-count {
          background: var(--primary);
          color: white;
          font-size: 11px;
          padding: 2px 8px;
          border-radius: 10px;
        }

        .preview-category-arrow {
          color: #999;
          transition: transform 0.2s;
        }

        .preview-category.expanded .preview-category-arrow {
          transform: rotate(180deg);
        }

        .preview-category-items {
          display: none;
          padding: 8px;
        }

        .preview-category.expanded .preview-category-items {
          display: block;
        }

        .preview-item {
          display: flex;
          align-items: center;
          padding: 10px;
          border-radius: 8px;
          margin-bottom: 6px;
          background: #f9f9f9;
        }

        .preview-item:last-child {
          margin-bottom: 0;
        }

        .preview-item-image {
          width: 50px;
          height: 50px;
          border-radius: 8px;
          background: #ddd;
          margin-right: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          flex-shrink: 0;
          overflow: hidden;
        }

        .preview-item-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .preview-item-info {
          flex: 1;
        }

        .preview-item-name {
          font-weight: 500;
          font-size: 13px;
          margin-bottom: 2px;
        }

        .preview-item-price {
          color: var(--primary);
          font-weight: 700;
          font-size: 14px;
        }

        .preview-item-add {
          width: 32px;
          height: 32px;
          background: var(--secondary);
          border: none;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          cursor: pointer;
        }

        .preview-cart {
          position: fixed;
          bottom: 70px;
          right: 16px;
          width: 56px;
          height: 56px;
          background: var(--primary);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 24px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        .preview-cart-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          background: var(--secondary);
          color: #333;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          font-size: 11px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .preview-suggestions {
          padding: 0 16px 80px;
        }

        .preview-suggestions-title {
          font-size: 12px;
          color: #666;
          margin-bottom: 8px;
        }

        .preview-suggestions-btns {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .preview-suggestion-btn {
          background: white;
          border: 1px solid #ddd;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          cursor: pointer;
        }

        .preview-empty {
          text-align: center;
          padding: 20px;
          color: #999;
          font-size: 13px;
        }
      </style>

      <div class="preview-menu">
        <div class="preview-header">
          <div class="preview-logo">
            ${data.logo ? `<img src="${data.logo.dataUrl}" alt="Logo">` : '🍽️'}
          </div>
          <div class="preview-title">${escapeHtml(restaurantName)}</div>
          <div class="preview-schedule">
            ${formatSchedule(data.openTime, data.closeTime)}
          </div>
        </div>

        <div class="preview-categories">
          ${renderCategory('🍳', 'Platillos Principales', data.mainDishes, true)}
          ${croissantsCount > 0 ? renderCategory('🥐', 'Croissants', data.croissants) : ''}
          ${dessertsCount > 0 ? renderCategory('🍰', 'Postres', data.desserts) : ''}
          ${hotDrinksCount > 0 ? renderCategory('☕', 'Bebidas Calientes', data.hotDrinks) : ''}
          ${coldDrinksCount > 0 ? renderCategory('🧊', 'Bebidas Frías', data.coldDrinks) : ''}
          ${sidesCount > 0 ? renderCategory('🥗', 'Secundarios', data.sides) : ''}
        </div>

        ${renderSuggestions(data.suggestions)}

        <div class="preview-cart">
          🛒
          <span class="preview-cart-badge">0</span>
        </div>
      </div>
    `;

    // Setup accordion behavior
    setupAccordion();
  }

  /**
   * Render category section
   */
  function renderCategory(icon, title, items, expanded = false) {
    const validItems = items?.filter(item => item.name?.trim()) || [];
    const count = validItems.length;

    if (count === 0 && title !== 'Platillos Principales') {
      return '';
    }

    return `
      <div class="preview-category ${expanded ? 'expanded' : ''}">
        <div class="preview-category-header" data-toggle-category>
          <div class="preview-category-title">
            <span>${icon}</span>
            <span>${title}</span>
            <span class="preview-category-count">${count}</span>
          </div>
          <span class="preview-category-arrow">▼</span>
        </div>
        <div class="preview-category-items">
          ${count === 0 ? '<div class="preview-empty">Agrega items desde el formulario</div>' : ''}
          ${validItems.map(item => renderItem(item)).join('')}
        </div>
      </div>
    `;
  }

  /**
   * Render single item
   */
  function renderItem(item) {
    const defaultEmoji = getDefaultEmoji(item.name);

    return `
      <div class="preview-item">
        <div class="preview-item-image">
          ${item.image ? `<img src="${item.image.dataUrl}" alt="${escapeHtml(item.name)}">` : defaultEmoji}
        </div>
        <div class="preview-item-info">
          <div class="preview-item-name">${escapeHtml(item.name)}</div>
          <div class="preview-item-price">$${formatPrice(item.price)}</div>
        </div>
        <button class="preview-item-add">+</button>
      </div>
    `;
  }

  /**
   * Render suggestions section
   */
  function renderSuggestions(suggestions) {
    if (!suggestions || suggestions.length === 0) {
      return '';
    }

    const emojis = {
      tacos: '🌮',
      hamburguesas: '🍔',
      pizza: '🍕',
      sushi: '🍣'
    };

    return `
      <div class="preview-suggestions">
        <div class="preview-suggestions-title">¿Qué te gustaría ver en el menú?</div>
        <div class="preview-suggestions-btns">
          ${suggestions.map(s => `
            <button class="preview-suggestion-btn">
              ${emojis[s] || '✨'} ${capitalize(s)}
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  /**
   * Setup accordion toggle behavior
   */
  function setupAccordion() {
    previewContainer.querySelectorAll('[data-toggle-category]').forEach(header => {
      header.addEventListener('click', () => {
        const category = header.closest('.preview-category');
        category.classList.toggle('expanded');
      });
    });
  }

  /**
   * Format schedule
   */
  function formatSchedule(open, close) {
    if (!open || !close) return 'Horario no definido';

    const formatTime = (time) => {
      const [hours, minutes] = time.split(':').map(Number);
      const period = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
      return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
    };

    return `${formatTime(open)} - ${formatTime(close)}`;
  }

  /**
   * Format price
   */
  function formatPrice(price) {
    const num = parseFloat(price) || 0;
    return num.toFixed(2);
  }

  /**
   * Get default emoji based on item name
   */
  function getDefaultEmoji(name) {
    if (!name) return '🍽️';

    const lowerName = name.toLowerCase();

    const emojiMap = {
      'café': '☕', 'coffee': '☕', 'americano': '☕', 'espresso': '☕',
      'latte': '☕', 'capuccino': '☕', 'cappuccino': '☕',
      'té': '🍵', 'tea': '🍵', 'chai': '🍵',
      'jugo': '🧃', 'juice': '🧃',
      'agua': '💧', 'water': '💧',
      'refresco': '🥤', 'soda': '🥤',
      'croissant': '🥐',
      'pan': '🥖', 'bread': '🥖',
      'pastel': '🍰', 'cake': '🍰', 'tarta': '🍰',
      'ensalada': '🥗', 'salad': '🥗',
      'huevo': '🍳', 'eggs': '🍳', 'huevos': '🍳',
      'chilaquiles': '🍳',
      'tacos': '🌮', 'taco': '🌮',
      'burrito': '🌯',
      'hamburguesa': '🍔', 'burger': '🍔',
      'sandwich': '🥪', 'sándwich': '🥪',
      'hot dog': '🌭',
      'pizza': '🍕',
      'pasta': '🍝',
      'sopa': '🍲', 'soup': '🍲',
      'fruta': '🍓', 'fruit': '🍓',
      'helado': '🍦', 'ice cream': '🍦',
      'chocolate': '🍫',
      'galleta': '🍪', 'cookie': '🍪',
      'dona': '🍩', 'donut': '🍩',
      'smoothie': '🥤', 'batido': '🥤',
      'waffle': '🧇',
      'pancake': '🥞', 'hotcakes': '🥞'
    };

    for (const [key, emoji] of Object.entries(emojiMap)) {
      if (lowerName.includes(key)) {
        return emoji;
      }
    }

    return '🍽️';
  }

  /**
   * Adjust color brightness
   */
  function adjustColor(hex, amount) {
    hex = hex.replace('#', '');

    let r = parseInt(hex.substr(0, 2), 16);
    let g = parseInt(hex.substr(2, 2), 16);
    let b = parseInt(hex.substr(4, 2), 16);

    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));

    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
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

  // Public API
  return {
    init,
    update
  };
})();

// Initialize on auth success
document.addEventListener('authSuccess', () => {
  Preview.init();
});
