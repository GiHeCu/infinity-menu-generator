/**
 * Storage Module - CSV and backup management
 * Infinity Menu Generator
 */

const Storage = (function() {
  'use strict';

  // CSV file path
  const CSV_PATH = '../data/configuraciones.csv';

  // CSV Headers
  const CSV_HEADERS = [
    'timestamp',
    'cliente_id',
    'cliente_nombre',
    'restaurante_nombre',
    'whatsapp',
    'empresas',
    'horario_inicio',
    'horario_fin',
    'tiempo_prep_min',
    'platillos_count',
    'croissants_count',
    'postres_count',
    'bebidas_calientes_count',
    'bebidas_frias_count',
    'secundarios_count',
    'limite_platillos_principales',
    'limite_secundarios',
    'color_primario',
    'color_secundario',
    'ga4_id',
    'url_menu',
    'github_repo',
    'github_branch',
    'token_usado',
    'generado_por'
  ];

  /**
   * Save configuration to CSV
   * Note: In a browser environment, we'll use localStorage as a fallback
   * and provide a download option for the CSV
   */
  async function saveConfiguration(formData) {
    const row = createCSVRow(formData);

    // Try to save via API if available
    try {
      // In a real implementation, this would be a backend API call
      // For now, we'll use localStorage
      saveToLocalStorage(row);

      // Also create downloadable backup
      createBackup(formData);

      return { success: true };
    } catch (error) {
      console.error('Error saving configuration:', error);
      throw error;
    }
  }

  /**
   * Create CSV row from form data
   */
  function createCSVRow(data) {
    const user = Auth?.getCurrentUser?.() || { name: 'Unknown' };
    const token = Auth?.getToken?.() || 'N/A';

    const clientId = generateClientId(data.restaurantName);
    const repoName = GitHubAPI?.generateRepoName?.(data.restaurantName) || clientId;

    return {
      timestamp: new Date().toISOString(),
      cliente_id: clientId,
      cliente_nombre: data.restaurantName || '',
      restaurante_nombre: data.restaurantName || '',
      whatsapp: data.whatsapp || '',
      empresas: (data.companies || []).join('|'),
      horario_inicio: data.openTime || '',
      horario_fin: data.closeTime || '',
      tiempo_prep_min: data.prepTime || 20,
      platillos_count: data.mainDishes?.filter(d => d.name?.trim()).length || 0,
      croissants_count: data.croissants?.filter(d => d.name?.trim()).length || 0,
      postres_count: data.desserts?.filter(d => d.name?.trim()).length || 0,
      bebidas_calientes_count: data.hotDrinks?.filter(d => d.name?.trim()).length || 0,
      bebidas_frias_count: data.coldDrinks?.filter(d => d.name?.trim()).length || 0,
      secundarios_count: data.sides?.filter(d => d.name?.trim()).length || 0,
      limite_platillos_principales: data.mainDishLimit || 3,
      limite_secundarios: data.sidesLimit || 5,
      color_primario: data.primaryColor || '#D2691E',
      color_secundario: data.secondaryColor || '#FFD700',
      ga4_id: data.ga4Id || '',
      url_menu: `https://augedigital.github.io/${repoName}`,
      github_repo: repoName,
      github_branch: 'main',
      token_usado: token,
      generado_por: user.name || 'Unknown'
    };
  }

  /**
   * Generate client ID from restaurant name
   */
  function generateClientId(name) {
    if (!name) return 'cliente-' + Date.now();

    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 20);

    return slug + '-' + Date.now().toString(36).slice(-4);
  }

  /**
   * Save to localStorage
   */
  function saveToLocalStorage(row) {
    const key = 'infinityMenu_configurations';

    let configurations = [];
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        configurations = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Could not load existing configurations:', e);
    }

    configurations.push(row);

    // Keep only last 100 entries
    if (configurations.length > 100) {
      configurations = configurations.slice(-100);
    }

    localStorage.setItem(key, JSON.stringify(configurations));
  }

  /**
   * Create backup of full configuration
   */
  function createBackup(data) {
    const key = 'infinityMenu_backup_' + generateClientId(data.restaurantName);

    const backup = {
      timestamp: new Date().toISOString(),
      data: data
    };

    localStorage.setItem(key, JSON.stringify(backup));
  }

  /**
   * Get all configurations from localStorage
   */
  function getConfigurations() {
    try {
      const saved = localStorage.getItem('infinityMenu_configurations');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.warn('Could not load configurations:', e);
      return [];
    }
  }

  /**
   * Export configurations as CSV file
   */
  function exportCSV() {
    const configurations = getConfigurations();

    if (configurations.length === 0) {
      alert('No hay configuraciones para exportar');
      return;
    }

    // Create CSV content
    let csvContent = CSV_HEADERS.join(',') + '\n';

    configurations.forEach(row => {
      const values = CSV_HEADERS.map(header => {
        const value = row[header] || '';
        // Escape quotes and wrap in quotes if contains comma
        const escaped = String(value).replace(/"/g, '""');
        return escaped.includes(',') || escaped.includes('\n') ? `"${escaped}"` : escaped;
      });
      csvContent += values.join(',') + '\n';
    });

    // Download file
    downloadFile(csvContent, 'configuraciones.csv', 'text/csv');
  }

  /**
   * Export configurations as JSON
   */
  function exportJSON() {
    const configurations = getConfigurations();

    if (configurations.length === 0) {
      alert('No hay configuraciones para exportar');
      return;
    }

    const jsonContent = JSON.stringify(configurations, null, 2);
    downloadFile(jsonContent, 'configuraciones.json', 'application/json');
  }

  /**
   * Download file
   */
  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  /**
   * Get backup by client ID
   */
  function getBackup(clientId) {
    try {
      const key = 'infinityMenu_backup_' + clientId;
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.warn('Could not load backup:', e);
      return null;
    }
  }

  /**
   * List all backups
   */
  function listBackups() {
    const backups = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith('infinityMenu_backup_')) {
        try {
          const backup = JSON.parse(localStorage.getItem(key));
          backups.push({
            id: key.replace('infinityMenu_backup_', ''),
            timestamp: backup.timestamp,
            restaurantName: backup.data?.restaurantName
          });
        } catch (e) {
          console.warn('Could not parse backup:', key);
        }
      }
    }

    return backups.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  /**
   * Delete backup
   */
  function deleteBackup(clientId) {
    const key = 'infinityMenu_backup_' + clientId;
    localStorage.removeItem(key);
  }

  /**
   * Clear all data
   */
  function clearAll() {
    const keys = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith('infinityMenu_')) {
        keys.push(key);
      }
    }

    keys.forEach(key => localStorage.removeItem(key));
  }

  // Public API
  return {
    saveConfiguration,
    getConfigurations,
    exportCSV,
    exportJSON,
    getBackup,
    listBackups,
    deleteBackup,
    clearAll
  };
})();
