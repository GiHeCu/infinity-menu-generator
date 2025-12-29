/**
 * Auth Module - Token validation and authentication
 * Infinity Menu Generator
 */

const Auth = (function() {
  'use strict';

  // Token storage path (in production, this would be a backend API)
  const TOKENS_PATH = '../data/tokens.json';

  // DOM Elements
  const loadingState = document.getElementById('loadingState');
  const accessDenied = document.getElementById('accessDenied');
  const accessDeniedMessage = document.getElementById('accessDeniedMessage');
  const app = document.getElementById('app');

  // Current session
  let currentToken = null;
  let currentUser = null;

  /**
   * Initialize authentication
   */
  async function init() {
    const token = getTokenFromURL();

    if (!token) {
      showAccessDenied('Necesitas un token válido para acceder al generador.');
      return false;
    }

    try {
      const validation = await validateToken(token);

      if (validation.valid) {
        currentToken = token;
        currentUser = validation.user;
        showApp();
        return true;
      } else {
        showAccessDenied(validation.message);
        return false;
      }
    } catch (error) {
      console.error('Error validating token:', error);
      // For development: allow access with demo token
      if (token === 'DEMO-ACCESS-2024') {
        currentToken = token;
        currentUser = { name: 'Demo User', type: 'demo' };
        showApp();
        return true;
      }
      showAccessDenied('Error al validar el token. Intenta de nuevo.');
      return false;
    }
  }

  /**
   * Get token from URL query parameter
   */
  function getTokenFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('token');
  }

  /**
   * Validate token against stored tokens
   */
  async function validateToken(token) {
    // Try to fetch tokens.json
    try {
      const response = await fetch(TOKENS_PATH);

      if (!response.ok) {
        // If tokens file doesn't exist, use fallback validation
        return fallbackValidation(token);
      }

      const tokens = await response.json();

      // Check master tokens
      const masterToken = tokens.master?.find(t => t.token === token);
      if (masterToken) {
        return {
          valid: true,
          user: {
            name: masterToken.owner,
            type: 'master',
            description: masterToken.description
          }
        };
      }

      // Check client tokens
      const clientToken = tokens.clients?.find(t => t.token === token);
      if (clientToken) {
        // Check expiration
        if (clientToken.expires) {
          const expiresDate = new Date(clientToken.expires);
          if (expiresDate < new Date()) {
            return {
              valid: false,
              message: 'Token expirado. Contacta al administrador para obtener uno nuevo.'
            };
          }
        }

        return {
          valid: true,
          user: {
            name: clientToken.client,
            type: 'client',
            description: clientToken.description
          }
        };
      }

      return {
        valid: false,
        message: 'Token no válido. Verifica que esté escrito correctamente.'
      };

    } catch (error) {
      console.warn('Could not fetch tokens.json, using fallback validation');
      return fallbackValidation(token);
    }
  }

  /**
   * Fallback validation when tokens.json is not available
   * Useful for development and initial setup
   */
  function fallbackValidation(token) {
    // Development/Demo tokens
    const devTokens = {
      'DEMO-ACCESS-2024': { name: 'Demo User', type: 'demo' },
      'MASTER-INFINITY-2024': { name: 'Admin', type: 'master' },
      'DEV-LOCAL-TEST': { name: 'Developer', type: 'dev' }
    };

    // Check if token matches pattern for master tokens
    if (token.startsWith('MASTER-')) {
      if (devTokens[token]) {
        return { valid: true, user: devTokens[token] };
      }
      // Accept any MASTER- token in dev mode
      return {
        valid: true,
        user: { name: 'Master User', type: 'master' }
      };
    }

    // Check if token matches pattern for client tokens
    if (token.startsWith('CLIENT-')) {
      return {
        valid: true,
        user: { name: 'Client', type: 'client' }
      };
    }

    // Check dev tokens
    if (devTokens[token]) {
      return { valid: true, user: devTokens[token] };
    }

    return {
      valid: false,
      message: 'Token no válido.'
    };
  }

  /**
   * Show access denied screen
   */
  function showAccessDenied(message) {
    loadingState.classList.add('hidden');
    accessDenied.classList.remove('hidden');
    accessDeniedMessage.textContent = message;
    app.classList.add('hidden');
  }

  /**
   * Show main application
   */
  function showApp() {
    loadingState.classList.add('hidden');
    accessDenied.classList.add('hidden');
    app.classList.remove('hidden');

    // Dispatch custom event for other modules
    document.dispatchEvent(new CustomEvent('authSuccess', {
      detail: { token: currentToken, user: currentUser }
    }));
  }

  /**
   * Get current authenticated user
   */
  function getCurrentUser() {
    return currentUser;
  }

  /**
   * Get current token
   */
  function getToken() {
    return currentToken;
  }

  /**
   * Check if current user is master
   */
  function isMaster() {
    return currentUser?.type === 'master';
  }

  /**
   * Logout - clear session and redirect
   */
  function logout() {
    currentToken = null;
    currentUser = null;
    window.location.href = window.location.pathname;
  }

  // Public API
  return {
    init,
    getCurrentUser,
    getToken,
    isMaster,
    logout
  };
})();

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  Auth.init();
});
