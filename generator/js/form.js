/**
 * Form Module - Form logic and validation
 * Infinity Menu Generator
 */

const Form = (function() {
  'use strict';

  // Form data structure
  let formData = {
    restaurantName: '',
    whatsapp: '',
    ga4Id: '',
    companies: [],
    openTime: '08:00',
    closeTime: '18:00',
    prepTime: 20,
    mainDishes: [],
    croissants: [],
    desserts: [],
    hotDrinks: [],
    coldDrinks: [],
    sides: [],
    mainDishLimit: 3,
    sidesLimit: 5,
    suggestions: [],
    customSuggestion: '',
    primaryColor: '#D2691E',
    secondaryColor: '#FFD700',
    logo: null
  };

  // Item counters
  const itemCounters = {
    mainDishes: 0,
    croissants: 0,
    desserts: 0,
    hotDrinks: 0,
    coldDrinks: 0,
    sides: 0
  };

  // DOM Elements
  let form;

  /**
   * Initialize form module
   */
  function init() {
    form = document.getElementById('menuForm');

    if (!form) return;

    setupTimeDropdowns();
    setupEventListeners();
    setupWhatsAppMask();
    setupColorPickers();
    loadDraft();

    // Add initial items
    addItem('mainDishes');
    addItem('hotDrinks');
  }

  /**
   * Setup time dropdown options
   */
  function setupTimeDropdowns() {
    const openTimeSelect = document.getElementById('openTime');
    const closeTimeSelect = document.getElementById('closeTime');

    const times = generateTimeOptions();

    times.forEach(time => {
      openTimeSelect.appendChild(createOption(time.value, time.label));
      closeTimeSelect.appendChild(createOption(time.value, time.label));
    });

    // Set defaults
    openTimeSelect.value = '08:00';
    closeTimeSelect.value = '18:00';
  }

  /**
   * Generate time options (8:00 AM - 11:00 PM, 30 min intervals)
   */
  function generateTimeOptions() {
    const options = [];
    for (let hour = 8; hour <= 23; hour++) {
      for (let min = 0; min < 60; min += 30) {
        const value = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
        const label = formatTime(hour, min);
        options.push({ value, label });
      }
    }
    return options;
  }

  /**
   * Format time to 12-hour format
   */
  function formatTime(hour, min) {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour}:${String(min).padStart(2, '0')} ${period}`;
  }

  /**
   * Create option element
   */
  function createOption(value, text) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    return option;
  }

  /**
   * Setup event listeners
   */
  function setupEventListeners() {
    // Form submission
    form.addEventListener('submit', handleSubmit);

    // Add item buttons
    document.querySelectorAll('[data-add-item]').forEach(btn => {
      btn.addEventListener('click', () => {
        const category = btn.dataset.addItem;
        addItem(category);
      });
    });

    // Add company button
    document.getElementById('addCompanyBtn')?.addEventListener('click', addCompany);

    // Save draft button
    document.getElementById('saveBtn')?.addEventListener('click', saveDraft);

    // Input changes - update preview
    form.addEventListener('input', debounce(handleInputChange, 300));
    form.addEventListener('change', handleInputChange);

    // File uploads
    setupFileUploads();

    // Mobile preview toggle
    document.getElementById('mobilePreviewBtn')?.addEventListener('click', toggleMobilePreview);
    document.getElementById('closePreviewModal')?.addEventListener('click', closeMobilePreview);
  }

  /**
   * Setup WhatsApp input mask
   */
  function setupWhatsAppMask() {
    const whatsappInput = document.getElementById('whatsapp');

    whatsappInput?.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\D/g, '');

      if (value.length > 10) {
        value = value.slice(0, 10);
      }

      // Format: (81) 1234-5678
      if (value.length > 6) {
        value = `(${value.slice(0, 2)}) ${value.slice(2, 6)}-${value.slice(6)}`;
      } else if (value.length > 2) {
        value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
      } else if (value.length > 0) {
        value = `(${value}`;
      }

      e.target.value = value;
      formData.whatsapp = value;
      updatePreview();
    });
  }

  /**
   * Setup color pickers
   */
  function setupColorPickers() {
    const primaryColorInput = document.getElementById('primaryColor');
    const secondaryColorInput = document.getElementById('secondaryColor');
    const primaryValue = document.getElementById('primaryColorValue');
    const secondaryValue = document.getElementById('secondaryColorValue');

    primaryColorInput?.addEventListener('input', (e) => {
      formData.primaryColor = e.target.value;
      primaryValue.textContent = e.target.value.toUpperCase();
      updatePreview();
    });

    secondaryColorInput?.addEventListener('input', (e) => {
      formData.secondaryColor = e.target.value;
      secondaryValue.textContent = e.target.value.toUpperCase();
      updatePreview();
    });
  }

  /**
   * Setup file upload handlers
   */
  function setupFileUploads() {
    // Logo upload
    const logoUpload = document.querySelector('[data-upload="logo"]');
    const logoInput = document.getElementById('logoUpload');
    const logoPreview = document.getElementById('logoPreview');

    if (logoUpload && logoInput) {
      logoUpload.addEventListener('click', () => logoInput.click());

      logoUpload.addEventListener('dragover', (e) => {
        e.preventDefault();
        logoUpload.classList.add('file-upload--active');
      });

      logoUpload.addEventListener('dragleave', () => {
        logoUpload.classList.remove('file-upload--active');
      });

      logoUpload.addEventListener('drop', (e) => {
        e.preventDefault();
        logoUpload.classList.remove('file-upload--active');
        const file = e.dataTransfer.files[0];
        if (file) handleLogoUpload(file);
      });

      logoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) handleLogoUpload(file);
      });

      // Remove logo
      document.querySelector('[data-remove="logo"]')?.addEventListener('click', () => {
        formData.logo = null;
        logoPreview.classList.add('hidden');
        logoInput.value = '';
        updatePreview();
      });
    }
  }

  /**
   * Handle logo upload
   */
  async function handleLogoUpload(file) {
    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      showToast('Formato no válido. Usa JPG, PNG o WebP.', 'error');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast('El archivo es muy grande. Máximo 2MB.', 'error');
      return;
    }

    try {
      // Optimize image
      const optimized = await ImageOptimizer.optimize(file, {
        maxWidth: 200,
        maxHeight: 200,
        quality: 0.8
      });

      formData.logo = optimized;

      // Show preview
      const logoPreview = document.getElementById('logoPreview');
      const previewImg = logoPreview.querySelector('.file-preview__image');
      const previewName = logoPreview.querySelector('.file-preview__name');
      const previewSize = logoPreview.querySelector('.file-preview__size');

      previewImg.src = optimized.dataUrl;
      previewName.textContent = file.name;
      previewSize.textContent = formatFileSize(optimized.size);
      logoPreview.classList.remove('hidden');

      updatePreview();
      showToast('Logo cargado correctamente', 'success');
    } catch (error) {
      console.error('Error uploading logo:', error);
      showToast('Error al cargar el logo', 'error');
    }
  }

  /**
   * Add new item to category
   */
  function addItem(category) {
    const container = document.getElementById(`${category}Container`);
    if (!container) return;

    itemCounters[category]++;
    const itemId = `${category}-${itemCounters[category]}`;

    const itemCard = document.createElement('div');
    itemCard.className = 'item-card';
    itemCard.dataset.itemId = itemId;

    itemCard.innerHTML = `
      <div class="item-card__header">
        <span class="item-card__number">#${itemCounters[category]}</span>
        <button type="button" class="item-card__remove" data-remove-item="${itemId}">✕</button>
      </div>
      <div class="item-card__fields">
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label form-label--required">Nombre</label>
          <input
            type="text"
            class="form-input"
            placeholder="Nombre del producto"
            data-field="name"
            data-category="${category}"
            data-item-id="${itemId}"
            required
          >
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label form-label--required">Precio (MXN)</label>
          <input
            type="number"
            class="form-input"
            placeholder="0.00"
            min="0"
            step="0.01"
            data-field="price"
            data-category="${category}"
            data-item-id="${itemId}"
            required
          >
        </div>
        <div class="form-group item-card__image-upload" style="margin-bottom: 0;">
          <label class="form-label">Imagen</label>
          <div class="file-upload" data-upload="${itemId}">
            <div class="file-upload__icon">📷</div>
            <p class="file-upload__text"><strong>Subir imagen</strong></p>
            <input type="file" accept="image/jpeg,image/png,image/webp" data-item-image="${itemId}">
          </div>
          <div class="file-preview hidden" data-preview="${itemId}">
            <img src="" alt="Preview" class="file-preview__image">
            <div class="file-preview__info">
              <span class="file-preview__name"></span>
              <span class="file-preview__size"></span>
            </div>
            <button type="button" class="file-preview__remove" data-remove-image="${itemId}">✕</button>
          </div>
        </div>
      </div>
    `;

    container.appendChild(itemCard);

    // Setup item events
    setupItemEvents(itemCard, category, itemId);

    // Initialize in formData
    if (!formData[category]) formData[category] = [];
    formData[category].push({
      id: itemId,
      name: '',
      price: 0,
      image: null
    });

    updatePreview();
  }

  /**
   * Setup events for item card
   */
  function setupItemEvents(itemCard, category, itemId) {
    // Remove item
    itemCard.querySelector('[data-remove-item]').addEventListener('click', () => {
      removeItem(category, itemId);
      itemCard.remove();
    });

    // Input changes
    itemCard.querySelectorAll('input[data-field]').forEach(input => {
      input.addEventListener('input', () => {
        updateItemData(category, itemId, input.dataset.field, input.value);
      });
    });

    // Image upload
    const fileUpload = itemCard.querySelector(`[data-upload="${itemId}"]`);
    const fileInput = itemCard.querySelector(`[data-item-image="${itemId}"]`);
    const preview = itemCard.querySelector(`[data-preview="${itemId}"]`);

    fileUpload.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const optimized = await ImageOptimizer.optimize(file, {
          maxWidth: 200,
          maxHeight: 200,
          quality: 0.8
        });

        updateItemData(category, itemId, 'image', optimized);

        // Show preview
        preview.querySelector('.file-preview__image').src = optimized.dataUrl;
        preview.querySelector('.file-preview__name').textContent = file.name;
        preview.querySelector('.file-preview__size').textContent = formatFileSize(optimized.size);
        preview.classList.remove('hidden');
        fileUpload.classList.add('hidden');

      } catch (error) {
        console.error('Error uploading image:', error);
        showToast('Error al cargar la imagen', 'error');
      }
    });

    // Remove image
    preview.querySelector('[data-remove-image]')?.addEventListener('click', () => {
      updateItemData(category, itemId, 'image', null);
      preview.classList.add('hidden');
      fileUpload.classList.remove('hidden');
      fileInput.value = '';
    });
  }

  /**
   * Update item data
   */
  function updateItemData(category, itemId, field, value) {
    const item = formData[category]?.find(i => i.id === itemId);
    if (item) {
      item[field] = field === 'price' ? parseFloat(value) || 0 : value;
      updatePreview();
    }
  }

  /**
   * Remove item from category
   */
  function removeItem(category, itemId) {
    const index = formData[category]?.findIndex(i => i.id === itemId);
    if (index > -1) {
      formData[category].splice(index, 1);
      updatePreview();
    }
  }

  /**
   * Add new company
   */
  function addCompany() {
    const container = document.getElementById('companiesContainer');
    const count = container.querySelectorAll('.radio-item').length + 1;

    const companyItem = document.createElement('label');
    companyItem.className = 'radio-item';
    companyItem.innerHTML = `
      <input type="radio" name="defaultCompany" value="Empresa ${count}">
      <input type="text" class="form-input" placeholder="Nombre de empresa ${count}" data-company-input>
      <button type="button" class="btn btn--ghost" style="padding: 4px 8px; color: var(--error);" data-remove-company>✕</button>
    `;

    container.appendChild(companyItem);

    // Remove company button
    companyItem.querySelector('[data-remove-company]').addEventListener('click', (e) => {
      e.preventDefault();
      companyItem.remove();
      updateCompanies();
    });

    // Update on input
    companyItem.querySelector('[data-company-input]').addEventListener('input', updateCompanies);
  }

  /**
   * Update companies array
   */
  function updateCompanies() {
    const inputs = document.querySelectorAll('[data-company-input]');
    formData.companies = Array.from(inputs)
      .map(input => input.value.trim())
      .filter(name => name.length > 0);
    updatePreview();
  }

  /**
   * Handle input changes
   */
  function handleInputChange(e) {
    const target = e.target;
    const name = target.name;
    const value = target.type === 'checkbox' ? target.checked : target.value;

    // Handle specific fields
    switch (name) {
      case 'restaurantName':
      case 'ga4Id':
      case 'openTime':
      case 'closeTime':
      case 'customSuggestion':
        formData[name] = value;
        break;
      case 'prepTime':
      case 'mainDishLimit':
      case 'sidesLimit':
        formData[name] = parseInt(value) || 0;
        break;
      case 'suggestions':
        if (target.checked) {
          formData.suggestions.push(target.value);
        } else {
          formData.suggestions = formData.suggestions.filter(s => s !== target.value);
        }
        break;
    }

    // Update companies
    if (target.dataset.companyInput !== undefined) {
      updateCompanies();
    }

    updatePreview();
  }

  /**
   * Handle form submission
   */
  async function handleSubmit(e) {
    e.preventDefault();

    if (!validateForm()) {
      showToast('Por favor completa todos los campos requeridos', 'error');
      return;
    }

    const generateBtn = document.getElementById('generateBtn');
    const statusText = document.getElementById('statusText');

    generateBtn.disabled = true;
    statusText.textContent = 'Generando menú...';

    try {
      // Save to CSV
      await Storage.saveConfiguration(formData);

      // Generate menu files
      const files = generateMenuFiles(formData);

      // Push to GitHub
      await GitHubAPI.pushToRepo(formData, files);

      statusText.textContent = '¡Menú publicado exitosamente!';
      showToast('¡Menú generado y publicado!', 'success');

    } catch (error) {
      console.error('Error generating menu:', error);
      statusText.textContent = 'Error al generar';
      showToast('Error al generar el menú: ' + error.message, 'error');
    } finally {
      generateBtn.disabled = false;
    }
  }

  /**
   * Validate form
   */
  function validateForm() {
    const requiredFields = ['restaurantName', 'whatsapp', 'openTime', 'closeTime'];

    for (const field of requiredFields) {
      if (!formData[field] || formData[field].trim() === '') {
        return false;
      }
    }

    // Validate at least one main dish
    if (!formData.mainDishes.some(d => d.name.trim() !== '')) {
      return false;
    }

    return true;
  }

  /**
   * Generate menu files from formData
   */
  function generateMenuFiles(data) {
    // This will be expanded in github-api.js
    return {
      'menu-data.json': JSON.stringify(data, null, 2),
      // Other files generated from templates
    };
  }

  /**
   * Save draft to localStorage
   */
  function saveDraft() {
    localStorage.setItem('infinityMenu_draft', JSON.stringify(formData));
    showToast('Borrador guardado', 'success');
  }

  /**
   * Load draft from localStorage
   */
  function loadDraft() {
    const draft = localStorage.getItem('infinityMenu_draft');
    if (draft) {
      try {
        const savedData = JSON.parse(draft);
        // Merge with default data
        formData = { ...formData, ...savedData };
        populateFormFromData();
      } catch (error) {
        console.warn('Could not load draft:', error);
      }
    }
  }

  /**
   * Populate form fields from formData
   */
  function populateFormFromData() {
    // Basic fields
    const basicFields = ['restaurantName', 'whatsapp', 'ga4Id', 'openTime', 'closeTime', 'prepTime', 'mainDishLimit', 'sidesLimit', 'customSuggestion'];

    basicFields.forEach(field => {
      const input = document.querySelector(`[name="${field}"]`);
      if (input && formData[field]) {
        input.value = formData[field];
      }
    });

    // Colors
    document.getElementById('primaryColor').value = formData.primaryColor;
    document.getElementById('secondaryColor').value = formData.secondaryColor;
    document.getElementById('primaryColorValue').textContent = formData.primaryColor.toUpperCase();
    document.getElementById('secondaryColorValue').textContent = formData.secondaryColor.toUpperCase();

    // Suggestions checkboxes
    formData.suggestions.forEach(suggestion => {
      const checkbox = document.querySelector(`input[name="suggestions"][value="${suggestion}"]`);
      if (checkbox) checkbox.checked = true;
    });
  }

  /**
   * Update preview
   */
  function updatePreview() {
    if (typeof Preview !== 'undefined' && Preview.update) {
      Preview.update(formData);
    }
  }

  /**
   * Toggle mobile preview
   */
  function toggleMobilePreview() {
    const modal = document.getElementById('previewModal');
    const content = document.getElementById('mobilePreviewContent');
    const previewContent = document.getElementById('previewContent');

    content.innerHTML = previewContent.innerHTML;
    modal.classList.add('preview-modal--active');
  }

  /**
   * Close mobile preview
   */
  function closeMobilePreview() {
    document.getElementById('previewModal').classList.remove('preview-modal--active');
  }

  /**
   * Get current form data
   */
  function getData() {
    return { ...formData };
  }

  /**
   * Utility: Debounce function
   */
  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Utility: Format file size
   */
  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  /**
   * Utility: Show toast notification
   */
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `
      <span class="toast__icon">${icons[type]}</span>
      <span class="toast__message">${message}</span>
      <button class="toast__close">✕</button>
    `;

    container.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
      toast.remove();
    }, 5000);

    // Close button
    toast.querySelector('.toast__close').addEventListener('click', () => {
      toast.remove();
    });
  }

  // Public API
  return {
    init,
    getData,
    addItem,
    saveDraft,
    showToast
  };
})();

// Initialize on auth success
document.addEventListener('authSuccess', () => {
  Form.init();
});
