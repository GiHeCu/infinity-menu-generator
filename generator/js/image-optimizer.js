/**
 * Image Optimizer Module - Image processing and optimization
 * Infinity Menu Generator
 */

const ImageOptimizer = (function() {
  'use strict';

  // Default options
  const defaultOptions = {
    maxWidth: 200,
    maxHeight: 200,
    quality: 0.8,
    format: 'webp'
  };

  /**
   * Optimize an image file
   * @param {File} file - The image file to optimize
   * @param {Object} options - Optimization options
   * @returns {Promise<Object>} - Optimized image data
   */
  async function optimize(file, options = {}) {
    const opts = { ...defaultOptions, ...options };

    return new Promise((resolve, reject) => {
      // Validate file type
      if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
        reject(new Error('Formato de imagen no soportado. Usa JPG, PNG o WebP.'));
        return;
      }

      const reader = new FileReader();

      reader.onload = (e) => {
        const img = new Image();

        img.onload = () => {
          try {
            const result = processImage(img, opts);
            resolve({
              dataUrl: result.dataUrl,
              blob: result.blob,
              size: result.size,
              width: result.width,
              height: result.height,
              originalName: file.name,
              format: opts.format
            });
          } catch (error) {
            reject(error);
          }
        };

        img.onerror = () => {
          reject(new Error('Error al cargar la imagen'));
        };

        img.src = e.target.result;
      };

      reader.onerror = () => {
        reject(new Error('Error al leer el archivo'));
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Process image - resize and convert
   */
  function processImage(img, options) {
    const { maxWidth, maxHeight, quality, format } = options;

    // Calculate new dimensions maintaining aspect ratio
    let { width, height } = calculateDimensions(
      img.naturalWidth,
      img.naturalHeight,
      maxWidth,
      maxHeight
    );

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    // Get context and draw image
    const ctx = canvas.getContext('2d');

    // Enable image smoothing for better quality
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Draw image
    ctx.drawImage(img, 0, 0, width, height);

    // Convert to specified format
    const mimeType = getMimeType(format);
    const dataUrl = canvas.toDataURL(mimeType, quality);

    // Calculate size from base64
    const base64Length = dataUrl.split(',')[1].length;
    const size = Math.round((base64Length * 3) / 4);

    // Create blob for potential upload
    const blob = dataURLtoBlob(dataUrl);

    return {
      dataUrl,
      blob,
      size,
      width,
      height
    };
  }

  /**
   * Calculate new dimensions maintaining aspect ratio
   */
  function calculateDimensions(originalWidth, originalHeight, maxWidth, maxHeight) {
    let width = originalWidth;
    let height = originalHeight;

    // If image is larger than max dimensions, scale down
    if (width > maxWidth || height > maxHeight) {
      const widthRatio = maxWidth / width;
      const heightRatio = maxHeight / height;
      const ratio = Math.min(widthRatio, heightRatio);

      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    return { width, height };
  }

  /**
   * Get MIME type for format
   */
  function getMimeType(format) {
    const mimeTypes = {
      webp: 'image/webp',
      jpeg: 'image/jpeg',
      jpg: 'image/jpeg',
      png: 'image/png'
    };

    return mimeTypes[format] || 'image/webp';
  }

  /**
   * Convert data URL to Blob
   */
  function dataURLtoBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)[1];
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);

    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }

    return new Blob([u8arr], { type: mime });
  }

  /**
   * Batch optimize multiple images
   */
  async function optimizeBatch(files, options = {}) {
    const results = [];

    for (const file of files) {
      try {
        const optimized = await optimize(file, options);
        results.push({
          success: true,
          file: file.name,
          data: optimized
        });
      } catch (error) {
        results.push({
          success: false,
          file: file.name,
          error: error.message
        });
      }
    }

    return results;
  }

  /**
   * Check if browser supports WebP
   */
  function supportsWebP() {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
  }

  /**
   * Get optimization stats
   */
  function getStats(original, optimized) {
    const originalSize = original.size;
    const optimizedSize = optimized.size;
    const savings = originalSize - optimizedSize;
    const percentage = Math.round((savings / originalSize) * 100);

    return {
      originalSize,
      optimizedSize,
      savings,
      percentage,
      dimensions: {
        width: optimized.width,
        height: optimized.height
      }
    };
  }

  /**
   * Create thumbnail from data URL
   */
  function createThumbnail(dataUrl, size = 50) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Calculate crop for square thumbnail
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;

        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

        resolve(canvas.toDataURL('image/webp', 0.8));
      };

      img.onerror = () => reject(new Error('Error creating thumbnail'));
      img.src = dataUrl;
    });
  }

  // Public API
  return {
    optimize,
    optimizeBatch,
    supportsWebP,
    getStats,
    createThumbnail
  };
})();
