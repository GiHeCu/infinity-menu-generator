/**
 * GitHub API Module - Repository management and file uploads
 * Infinity Menu Generator
 */

const GitHubAPI = (function() {
  'use strict';

  // Configuration - Will be set from admin panel or config
  let config = {
    token: null,
    owner: 'AugeDigital',
    baseRepo: 'infinity-menu',
    branch: 'main'
  };

  /**
   * Initialize GitHub API with token
   */
  function init(token, options = {}) {
    config.token = token;
    if (options.owner) config.owner = options.owner;
    if (options.branch) config.branch = options.branch;
  }

  /**
   * Set configuration
   */
  function setConfig(newConfig) {
    config = { ...config, ...newConfig };
  }

  /**
   * Make authenticated API request
   */
  async function apiRequest(endpoint, options = {}) {
    if (!config.token) {
      throw new Error('GitHub token no configurado');
    }

    const url = `https://api.github.com${endpoint}`;

    const headers = {
      'Authorization': `Bearer ${config.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      ...options.headers
    };

    const response = await fetch(url, {
      ...options,
      headers
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `GitHub API error: ${response.status}`);
    }

    return response.json();
  }

  /**
   * Push menu files to repository
   */
  async function pushToRepo(menuData, files) {
    const repoName = generateRepoName(menuData.restaurantName);
    const commitMessage = generateCommitMessage(menuData);

    try {
      // Check if repo exists, create if not
      let repoExists = await checkRepoExists(repoName);

      if (!repoExists) {
        await createRepo(repoName, menuData.restaurantName);
      }

      // Generate all menu files from templates
      const allFiles = await generateAllFiles(menuData);

      // Push files to repo
      await pushFiles(repoName, allFiles, commitMessage);

      return {
        success: true,
        repoUrl: `https://github.com/${config.owner}/${repoName}`,
        pagesUrl: `https://${config.owner}.github.io/${repoName}`
      };

    } catch (error) {
      console.error('GitHub push error:', error);
      throw error;
    }
  }

  /**
   * Check if repository exists
   */
  async function checkRepoExists(repoName) {
    try {
      await apiRequest(`/repos/${config.owner}/${repoName}`);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Create new repository
   */
  async function createRepo(repoName, description) {
    const endpoint = config.owner.includes('/') ?
      `/orgs/${config.owner}/repos` :
      '/user/repos';

    return apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify({
        name: repoName,
        description: `Menú digital - ${description}`,
        private: false,
        auto_init: true,
        has_pages: true
      })
    });
  }

  /**
   * Push files to repository
   */
  async function pushFiles(repoName, files, message) {
    // Get current commit SHA
    const ref = await apiRequest(`/repos/${config.owner}/${repoName}/git/ref/heads/${config.branch}`);
    const currentCommitSha = ref.object.sha;

    // Get current tree
    const currentCommit = await apiRequest(`/repos/${config.owner}/${repoName}/git/commits/${currentCommitSha}`);
    const currentTreeSha = currentCommit.tree.sha;

    // Create blobs for each file
    const blobs = await Promise.all(
      Object.entries(files).map(async ([path, content]) => {
        const isBase64 = content.startsWith('data:');

        const blob = await apiRequest(`/repos/${config.owner}/${repoName}/git/blobs`, {
          method: 'POST',
          body: JSON.stringify({
            content: isBase64 ? content.split(',')[1] : content,
            encoding: isBase64 ? 'base64' : 'utf-8'
          })
        });

        return {
          path,
          mode: '100644',
          type: 'blob',
          sha: blob.sha
        };
      })
    );

    // Create new tree
    const newTree = await apiRequest(`/repos/${config.owner}/${repoName}/git/trees`, {
      method: 'POST',
      body: JSON.stringify({
        base_tree: currentTreeSha,
        tree: blobs
      })
    });

    // Create new commit
    const newCommit = await apiRequest(`/repos/${config.owner}/${repoName}/git/commits`, {
      method: 'POST',
      body: JSON.stringify({
        message,
        tree: newTree.sha,
        parents: [currentCommitSha]
      })
    });

    // Update reference
    await apiRequest(`/repos/${config.owner}/${repoName}/git/refs/heads/${config.branch}`, {
      method: 'PATCH',
      body: JSON.stringify({
        sha: newCommit.sha
      })
    });

    return newCommit;
  }

  /**
   * Generate all menu files from templates and data
   */
  async function generateAllFiles(menuData) {
    const files = {};

    // Generate index.html
    files['index.html'] = generateIndexHTML(menuData);

    // Generate CSS
    files['css/styles.css'] = generateCSS(menuData);

    // Generate JavaScript
    files['js/menu.js'] = generateMenuJS(menuData);

    // Generate menu data JSON
    files['data/menu-data.json'] = JSON.stringify(menuData, null, 2);

    // Add images
    if (menuData.logo?.dataUrl) {
      files['images/logo.webp'] = menuData.logo.dataUrl;
    }

    // Add item images
    const categories = ['mainDishes', 'croissants', 'desserts', 'hotDrinks', 'coldDrinks', 'sides'];

    categories.forEach(category => {
      menuData[category]?.forEach((item, index) => {
        if (item.image?.dataUrl) {
          files[`images/${category}-${index}.webp`] = item.image.dataUrl;
        }
      });
    });

    return files;
  }

  /**
   * Generate index.html from template
   */
  function generateIndexHTML(data) {
    const ga4Script = data.ga4Id ? `
    <!-- Google Analytics -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=${data.ga4Id}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${data.ga4Id}');
    </script>` : '';

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <meta name="theme-color" content="${data.primaryColor}">
  <title>${escapeHtml(data.restaurantName)} - Menú Digital</title>
  <meta name="description" content="Menú digital de ${escapeHtml(data.restaurantName)}. Haz tu pedido fácilmente.">
  <link rel="stylesheet" href="css/styles.css">
  ${ga4Script}
</head>
<body>
  <div id="app"></div>
  <script>
    window.MENU_CONFIG = {
      restaurant: "${escapeHtml(data.restaurantName)}",
      whatsapp: "${data.whatsapp?.replace(/\D/g, '')}",
      openTime: "${data.openTime}",
      closeTime: "${data.closeTime}",
      prepTime: ${data.prepTime || 20},
      mainDishLimit: ${data.mainDishLimit || 3},
      sidesLimit: ${data.sidesLimit || 5},
      primaryColor: "${data.primaryColor}",
      secondaryColor: "${data.secondaryColor}",
      companies: ${JSON.stringify(data.companies || [])}
    };
  </script>
  <script src="js/menu.js"></script>
</body>
</html>`;
  }

  /**
   * Generate CSS with custom colors
   */
  function generateCSS(data) {
    return `/* Infinity Menu - ${data.restaurantName} */
:root {
  --primary: ${data.primaryColor};
  --primary-dark: ${adjustColor(data.primaryColor, -20)};
  --secondary: ${data.secondaryColor};
  --dark: #2C3E50;
  --gray: #7F8C8D;
  --light: #ECF0F1;
  --white: #FFFFFF;
  --success: #27AE60;
  --error: #E74C3C;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Segoe UI', system-ui, sans-serif;
  background: var(--light);
  color: var(--dark);
  line-height: 1.5;
  min-height: 100vh;
}

/* Header */
.menu-header {
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  color: var(--white);
  padding: 24px 16px;
  text-align: center;
}

.menu-logo {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: var(--white);
  margin: 0 auto 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
}

.menu-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.menu-title {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 4px;
}

.menu-schedule {
  font-size: 14px;
  opacity: 0.9;
}

/* Categories */
.menu-categories {
  padding: 16px;
}

.category {
  background: var(--white);
  border-radius: 12px;
  margin-bottom: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}

.category-header {
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: background 0.2s;
}

.category-header:hover {
  background: var(--light);
}

.category-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  font-size: 16px;
}

.category-count {
  background: var(--primary);
  color: var(--white);
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 12px;
}

.category-arrow {
  color: var(--gray);
  transition: transform 0.3s;
}

.category.open .category-arrow {
  transform: rotate(180deg);
}

.category-items {
  display: none;
  padding: 8px 16px 16px;
}

.category.open .category-items {
  display: block;
}

/* Items */
.menu-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: var(--light);
  border-radius: 10px;
  margin-bottom: 8px;
}

.menu-item:last-child {
  margin-bottom: 0;
}

.item-image {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  background: #ddd;
  margin-right: 12px;
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.item-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.item-info {
  flex: 1;
}

.item-name {
  font-weight: 500;
  font-size: 15px;
  margin-bottom: 2px;
}

.item-price {
  color: var(--primary);
  font-weight: 700;
  font-size: 16px;
}

.item-add {
  width: 40px;
  height: 40px;
  background: var(--secondary);
  border: none;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s;
}

.item-add:active {
  transform: scale(0.95);
}

/* Cart */
.cart-fab {
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 64px;
  height: 64px;
  background: var(--primary);
  border: none;
  border-radius: 50%;
  color: var(--white);
  font-size: 28px;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(0,0,0,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.cart-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  background: var(--secondary);
  color: var(--dark);
  width: 26px;
  height: 26px;
  border-radius: 50%;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 200;
  display: none;
  align-items: flex-end;
}

.modal-overlay.open {
  display: flex;
}

.modal-content {
  background: var(--white);
  width: 100%;
  max-height: 90vh;
  border-radius: 20px 20px 0 0;
  overflow: hidden;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.modal-header {
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--light);
}

.modal-title {
  font-size: 20px;
  font-weight: 700;
}

.modal-close {
  width: 36px;
  height: 36px;
  background: var(--light);
  border: none;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  max-height: 60vh;
}

/* Form */
.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-weight: 500;
  margin-bottom: 6px;
  font-size: 14px;
}

.form-input, .form-select, .form-textarea {
  width: 100%;
  padding: 12px 14px;
  border: 2px solid var(--light);
  border-radius: 10px;
  font-size: 16px;
  transition: border-color 0.2s;
}

.form-input:focus, .form-select:focus, .form-textarea:focus {
  outline: none;
  border-color: var(--primary);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 24px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-primary {
  background: var(--primary);
  color: var(--white);
  width: 100%;
}

.btn-primary:hover {
  background: var(--primary-dark);
}

.btn-whatsapp {
  background: #25D366;
  color: var(--white);
  width: 100%;
  font-size: 18px;
  padding: 16px;
}

/* Cart Items */
.cart-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: var(--light);
  border-radius: 10px;
  margin-bottom: 8px;
}

.cart-item-info {
  flex: 1;
}

.cart-item-name {
  font-weight: 500;
}

.cart-item-price {
  color: var(--primary);
  font-weight: 700;
}

.cart-item-qty {
  display: flex;
  align-items: center;
  gap: 8px;
}

.qty-btn {
  width: 32px;
  height: 32px;
  background: var(--white);
  border: 2px solid var(--light);
  border-radius: 50%;
  font-size: 16px;
  cursor: pointer;
}

.qty-value {
  font-weight: 600;
  min-width: 24px;
  text-align: center;
}

/* Success message */
.success-message {
  text-align: center;
  padding: 40px 20px;
}

.success-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.success-title {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
}

.success-text {
  color: var(--gray);
  margin-bottom: 24px;
}

/* Closed state */
.closed-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 300;
  padding: 24px;
}

.closed-message {
  background: var(--white);
  padding: 32px;
  border-radius: 16px;
  text-align: center;
  max-width: 320px;
}

.closed-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.closed-title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 8px;
}

.closed-text {
  color: var(--gray);
}

/* Responsive */
@media (min-width: 768px) {
  .menu-categories {
    max-width: 600px;
    margin: 0 auto;
  }
}`;
  }

  /**
   * Generate menu.js
   */
  function generateMenuJS(data) {
    return `// Infinity Menu - ${data.restaurantName}
// Generated: ${new Date().toISOString()}

(function() {
  'use strict';

  const config = window.MENU_CONFIG;
  let cart = [];
  let menuData = null;

  // Initialize
  async function init() {
    // Check if restaurant is open
    if (!isOpen()) {
      showClosedMessage();
      return;
    }

    // Load menu data
    try {
      const response = await fetch('data/menu-data.json');
      menuData = await response.json();
      renderApp();
      loadCart();
      setupEventListeners();
    } catch (error) {
      console.error('Error loading menu:', error);
    }
  }

  // Check if restaurant is currently open
  function isOpen() {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const [openH, openM] = config.openTime.split(':').map(Number);
    const [closeH, closeM] = config.closeTime.split(':').map(Number);

    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    return currentTime >= openMinutes && currentTime < closeMinutes;
  }

  // Show closed message
  function showClosedMessage() {
    const [openH, openM] = config.openTime.split(':').map(Number);
    const period = openH >= 12 ? 'PM' : 'AM';
    const displayHour = openH > 12 ? openH - 12 : openH;
    const timeStr = displayHour + ':' + String(openM).padStart(2, '0') + ' ' + period;

    document.getElementById('app').innerHTML = \`
      <div class="closed-overlay">
        <div class="closed-message">
          <div class="closed-icon">🕐</div>
          <h2 class="closed-title">Horario Cerrado</h2>
          <p class="closed-text">Abrimos mañana a las \${timeStr}</p>
        </div>
      </div>
    \`;
  }

  // Render main app
  function renderApp() {
    const categories = [
      { key: 'mainDishes', icon: '🍳', title: 'Platillos Principales', open: true },
      { key: 'croissants', icon: '🥐', title: 'Croissants' },
      { key: 'desserts', icon: '🍰', title: 'Postres' },
      { key: 'hotDrinks', icon: '☕', title: 'Bebidas Calientes' },
      { key: 'coldDrinks', icon: '🧊', title: 'Bebidas Frías' },
      { key: 'sides', icon: '🥗', title: 'Secundarios' }
    ];

    const logoHtml = menuData.logo ?
      '<img src="images/logo.webp" alt="Logo">' :
      '🍽️';

    document.getElementById('app').innerHTML = \`
      <header class="menu-header">
        <div class="menu-logo">\${logoHtml}</div>
        <h1 class="menu-title">\${config.restaurant}</h1>
        <p class="menu-schedule">\${formatSchedule()}</p>
      </header>

      <div class="menu-categories">
        \${categories.map(cat => renderCategory(cat)).join('')}
      </div>

      <button class="cart-fab" id="cartBtn">
        🛒
        <span class="cart-badge" id="cartBadge">0</span>
      </button>

      <div class="modal-overlay" id="cartModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title">Tu Pedido</h2>
            <button class="modal-close" id="closeCart">✕</button>
          </div>
          <div class="modal-body" id="cartBody">
            <!-- Cart content -->
          </div>
        </div>
      </div>
    \`;
  }

  // Render category
  function renderCategory(cat) {
    const items = menuData[cat.key]?.filter(i => i.name?.trim()) || [];
    if (items.length === 0) return '';

    return \`
      <div class="category \${cat.open ? 'open' : ''}" data-category="\${cat.key}">
        <div class="category-header">
          <span class="category-title">
            <span>\${cat.icon}</span>
            <span>\${cat.title}</span>
            <span class="category-count">\${items.length}</span>
          </span>
          <span class="category-arrow">▼</span>
        </div>
        <div class="category-items">
          \${items.map((item, idx) => renderItem(item, cat.key, idx)).join('')}
        </div>
      </div>
    \`;
  }

  // Render item
  function renderItem(item, category, index) {
    const imgSrc = item.image ? \`images/\${category}-\${index}.webp\` : null;
    const emoji = getEmoji(item.name);

    return \`
      <div class="menu-item" data-id="\${item.id}" data-category="\${category}">
        <div class="item-image">
          \${imgSrc ? '<img src="' + imgSrc + '" alt="' + escapeHtml(item.name) + '">' : emoji}
        </div>
        <div class="item-info">
          <div class="item-name">\${escapeHtml(item.name)}</div>
          <div class="item-price">$\${item.price.toFixed(2)}</div>
        </div>
        <button class="item-add" data-add="\${item.id}">+</button>
      </div>
    \`;
  }

  // Get emoji for item
  function getEmoji(name) {
    if (!name) return '🍽️';
    const lower = name.toLowerCase();

    const map = {
      'café': '☕', 'coffee': '☕', 'americano': '☕',
      'latte': '☕', 'cappuccino': '☕',
      'té': '🍵', 'tea': '🍵',
      'jugo': '🧃', 'croissant': '🥐',
      'pastel': '🍰', 'cake': '🍰',
      'ensalada': '🥗', 'huevo': '🍳',
      'chilaquiles': '🍳', 'taco': '🌮',
      'hamburguesa': '🍔', 'sandwich': '🥪',
      'pizza': '🍕', 'pasta': '🍝'
    };

    for (const [key, emoji] of Object.entries(map)) {
      if (lower.includes(key)) return emoji;
    }

    return '🍽️';
  }

  // Format schedule
  function formatSchedule() {
    const format = (time) => {
      const [h, m] = time.split(':').map(Number);
      const period = h >= 12 ? 'PM' : 'AM';
      const hour = h > 12 ? h - 12 : h;
      return hour + ':' + String(m).padStart(2, '0') + ' ' + period;
    };

    return format(config.openTime) + ' - ' + format(config.closeTime);
  }

  // Setup event listeners
  function setupEventListeners() {
    // Category toggles
    document.querySelectorAll('.category-header').forEach(header => {
      header.addEventListener('click', () => {
        header.closest('.category').classList.toggle('open');
      });
    });

    // Add to cart buttons
    document.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        addToCart(btn.dataset.add);
      });
    });

    // Cart button
    document.getElementById('cartBtn').addEventListener('click', openCart);
    document.getElementById('closeCart').addEventListener('click', closeCart);
    document.getElementById('cartModal').addEventListener('click', (e) => {
      if (e.target.id === 'cartModal') closeCart();
    });
  }

  // Add item to cart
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
    if (category === 'mainDishes') {
      const mainCount = cart.filter(c => c.category === 'mainDishes').reduce((sum, c) => sum + c.qty, 0);
      if (mainCount >= config.mainDishLimit) {
        alert('Máximo ' + config.mainDishLimit + ' platillos principales por pedido');
        return;
      }
    }

    if (category === 'sides') {
      const sidesCount = cart.filter(c => c.category === 'sides').reduce((sum, c) => sum + c.qty, 0);
      if (sidesCount >= config.sidesLimit) {
        alert('Máximo ' + config.sidesLimit + ' secundarios por pedido');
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
  }

  // Update cart badge
  function updateCartBadge() {
    const total = cart.reduce((sum, c) => sum + c.qty, 0);
    document.getElementById('cartBadge').textContent = total;
  }

  // Open cart modal
  function openCart() {
    renderCart();
    document.getElementById('cartModal').classList.add('open');
  }

  // Close cart modal
  function closeCart() {
    document.getElementById('cartModal').classList.remove('open');
  }

  // Render cart content
  function renderCart() {
    const body = document.getElementById('cartBody');

    if (cart.length === 0) {
      body.innerHTML = \`
        <div style="text-align: center; padding: 40px 20px; color: #7F8C8D;">
          <p style="font-size: 48px; margin-bottom: 16px;">🛒</p>
          <p>Tu carrito está vacío</p>
        </div>
      \`;
      return;
    }

    const hasMainDish = cart.some(c => c.category === 'mainDishes' || c.category === 'croissants');

    const total = cart.reduce((sum, c) => sum + (c.price * c.qty), 0);

    body.innerHTML = \`
      <div id="cartItems">
        \${cart.map(item => \`
          <div class="cart-item">
            <div class="cart-item-info">
              <div class="cart-item-name">\${escapeHtml(item.name)}</div>
              <div class="cart-item-price">$\${(item.price * item.qty).toFixed(2)}</div>
            </div>
            <div class="cart-item-qty">
              <button class="qty-btn" data-qty-minus="\${item.id}">−</button>
              <span class="qty-value">\${item.qty}</span>
              <button class="qty-btn" data-qty-plus="\${item.id}">+</button>
            </div>
          </div>
        \`).join('')}
      </div>

      <div style="margin-top: 20px; padding-top: 16px; border-top: 2px solid var(--light);">
        <div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: 700; margin-bottom: 20px;">
          <span>Total</span>
          <span style="color: var(--primary);">$\${total.toFixed(2)}</span>
        </div>

        \${!hasMainDish ? '<p style="color: var(--error); font-size: 14px; margin-bottom: 16px;">⚠️ Agrega al menos 1 platillo principal</p>' : ''}

        <button class="btn btn-primary" id="checkoutBtn" \${!hasMainDish ? 'disabled style="opacity: 0.5"' : ''}>
          Continuar con el pedido
        </button>
      </div>
    \`;

    // Quantity buttons
    body.querySelectorAll('[data-qty-minus]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.qtyMinus;
        const item = cart.find(c => c.id === id);
        if (item) {
          item.qty--;
          if (item.qty <= 0) {
            cart = cart.filter(c => c.id !== id);
          }
          saveCart();
          updateCartBadge();
          renderCart();
        }
      });
    });

    body.querySelectorAll('[data-qty-plus]').forEach(btn => {
      btn.addEventListener('click', () => addToCart(btn.dataset.qtyPlus));
    });

    // Checkout button
    document.getElementById('checkoutBtn')?.addEventListener('click', showCheckoutForm);
  }

  // Show checkout form
  function showCheckoutForm() {
    const body = document.getElementById('cartBody');
    const pickupTimes = generatePickupTimes();

    body.innerHTML = \`
      <form id="orderForm">
        <div class="form-group">
          <label class="form-label">Nombre del empleado *</label>
          <input type="text" class="form-input" name="name" required placeholder="Tu nombre">
        </div>

        <div class="form-group">
          <label class="form-label">Empresa *</label>
          <select class="form-select" name="company" required>
            <option value="">Selecciona tu empresa</option>
            \${config.companies.map(c => '<option value="' + c + '">' + c + '</option>').join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Teléfono *</label>
          <input type="tel" class="form-input" name="phone" required placeholder="(81) 1234-5678" maxlength="14">
        </div>

        <div class="form-group">
          <label class="form-label">Hora de recogida *</label>
          <select class="form-select" name="pickupTime" required>
            <option value="">Selecciona una hora</option>
            \${pickupTimes.map(t => '<option value="' + t.value + '">' + t.label + '</option>').join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Comentarios</label>
          <textarea class="form-textarea" name="comments" rows="3" placeholder="Indicaciones especiales..."></textarea>
        </div>

        <button type="submit" class="btn btn-whatsapp">
          📱 Enviar por WhatsApp
        </button>
      </form>
    \`;

    // Phone mask
    const phoneInput = body.querySelector('[name="phone"]');
    phoneInput.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\\D/g, '');
      if (value.length > 10) value = value.slice(0, 10);

      if (value.length > 6) {
        value = '(' + value.slice(0, 2) + ') ' + value.slice(2, 6) + '-' + value.slice(6);
      } else if (value.length > 2) {
        value = '(' + value.slice(0, 2) + ') ' + value.slice(2);
      } else if (value.length > 0) {
        value = '(' + value;
      }

      e.target.value = value;
    });

    // Form submit
    document.getElementById('orderForm').addEventListener('submit', sendOrder);
  }

  // Generate pickup time options
  function generatePickupTimes() {
    const times = [];
    const now = new Date();
    const minTime = new Date(now.getTime() + config.prepTime * 60000);

    const [closeH, closeM] = config.closeTime.split(':').map(Number);
    const closeMinutes = closeH * 60 + closeM;

    // Start from next 30 min block
    let startHour = minTime.getHours();
    let startMin = minTime.getMinutes() < 30 ? 30 : 0;
    if (minTime.getMinutes() >= 30) startHour++;

    for (let h = startHour; h <= 23; h++) {
      for (let m = (h === startHour ? startMin : 0); m < 60; m += 30) {
        const totalMin = h * 60 + m;
        if (totalMin >= closeMinutes) break;

        const period = h >= 12 ? 'PM' : 'AM';
        const displayH = h > 12 ? h - 12 : h;
        const label = displayH + ':' + String(m).padStart(2, '0') + ' ' + period;
        const value = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');

        times.push({ value, label });
      }
    }

    return times;
  }

  // Send order via WhatsApp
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
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h > 12 ? h - 12 : h;
    const timeStr = displayH + ':' + String(m).padStart(2, '0') + ' ' + period;

    // Build message
    let message = '🍽️ PEDIDO EMPLEADO - ' + config.restaurant + '\\n\\n';
    message += 'Nombre: ' + data.name + '\\n';
    message += 'Empresa: ' + data.company + '\\n';
    message += 'Tel: ' + data.phone + '\\n';
    message += 'Hora de recogida: ' + timeStr + '\\n';
    message += '\\n━━━━━━━━━━━━━━━━━━\\n';
    message += 'ORDEN:\\n';
    message += '━━━━━━━━━━━━━━━━━━\\n\\n';

    // Group by category
    const categories = {
      mainDishes: 'PLATILLOS PRINCIPALES',
      croissants: 'CROISSANTS',
      desserts: 'POSTRES',
      hotDrinks: 'BEBIDAS CALIENTES',
      coldDrinks: 'BEBIDAS FRÍAS',
      sides: 'SECUNDARIOS'
    };

    for (const [key, title] of Object.entries(categories)) {
      const items = cart.filter(c => c.category === key);
      if (items.length > 0) {
        message += title + ':\\n';
        items.forEach(item => {
          message += '- ' + item.qty + 'x ' + item.name + '\\n';
        });
        message += '\\n';
      }
    }

    if (data.comments) {
      message += '━━━━━━━━━━━━━━━━━━\\n';
      message += '💬 NOTAS:\\n' + data.comments + '\\n';
      message += '━━━━━━━━━━━━━━━━━━\\n';
    }

    // Open WhatsApp
    const encoded = encodeURIComponent(message);
    const whatsappUrl = 'https://wa.me/52' + config.whatsapp + '?text=' + encoded;

    window.open(whatsappUrl, '_blank');

    // Show success and clear cart
    showSuccess(timeStr);
    cart = [];
    saveCart();
    updateCartBadge();
  }

  // Show success message
  function showSuccess(time) {
    const body = document.getElementById('cartBody');

    body.innerHTML = \`
      <div class="success-message">
        <div class="success-icon">✅</div>
        <h2 class="success-title">¡Pedido enviado!</h2>
        <p class="success-text">Tu pedido estará listo a las \${time}</p>
        <button class="btn btn-primary" onclick="location.reload()">
          Hacer otro pedido
        </button>
      </div>
    \`;
  }

  // Save cart to localStorage
  function saveCart() {
    const data = {
      cart,
      expires: Date.now() + (12 * 60 * 60 * 1000) // 12 hours
    };
    localStorage.setItem('infinityMenuCart', JSON.stringify(data));
  }

  // Load cart from localStorage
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

  // Escape HTML
  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Start app
  init();
})();`;
  }

  /**
   * Generate repo name from restaurant name
   */
  function generateRepoName(restaurantName) {
    if (!restaurantName) return 'infinity-menu-default';

    return 'infinity-menu-' + restaurantName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
  }

  /**
   * Generate commit message
   */
  function generateCommitMessage(data) {
    return \`feat: Update menu for \${data.restaurantName}

- Updated menu items and prices
- Modified schedule: \${data.openTime} - \${data.closeTime}
- Applied theme colors

Generated by Infinity Menu Generator\`;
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

    return '#' + r.toString(16).padStart(2, '0') + g.toString(16).padStart(2, '0') + b.toString(16).padStart(2, '0');
  }

  /**
   * Escape HTML for safety
   */
  function escapeHtml(text) {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Public API
  return {
    init,
    setConfig,
    pushToRepo,
    checkRepoExists,
    generateRepoName
  };
})();
