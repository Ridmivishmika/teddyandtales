/**
 * TeddyandTales - Cloudinary Upload Utility
 * Supports direct client-side upload to Cloudinary using Unsigned Upload Presets.
 */

export const DEFAULT_CLOUDINARY_KEY = 'teddy_cloudinary_config';

/**
 * Get current Cloudinary configuration from LocalStorage or environment variables
 */
export function getCloudinaryConfig() {
  if (typeof window === 'undefined') {
    return {
      cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
      uploadPreset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
    };
  }

  const stored = localStorage.getItem(DEFAULT_CLOUDINARY_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed.cloudName && parsed.uploadPreset) {
        return parsed;
      }
    } catch (e) {
      // Fallback
    }
  }

  return {
    cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
    uploadPreset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
  };
}

/**
 * Save Cloudinary configuration to LocalStorage
 */
export function saveCloudinaryConfig(cloudName, uploadPreset) {
  if (typeof window === 'undefined') return;
  const config = {
    cloudName: (cloudName || '').trim(),
    uploadPreset: (uploadPreset || '').trim(),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(DEFAULT_CLOUDINARY_KEY, JSON.stringify(config));
  return config;
}

/**
 * Upload an image file (File/Blob) directly to Cloudinary
 * @param {File|Blob} file The image file from device drag-and-drop or file picker
 * @param {Object} options Optional override for cloudName and uploadPreset
 * @returns {Promise<{ url: string, publicId: string, secureUrl: string }>}
 */
export async function uploadImageToCloudinary(file, options = {}) {
  if (!file) {
    throw new Error('No file provided for upload.');
  }

  // File size check (15MB maximum)
  const maxSize = 15 * 1024 * 1024;
  if (file.size && file.size > maxSize) {
    throw new Error('Image file is too large. Maximum supported size is 15 MB.');
  }

  // 1. Try server-side signed upload first (uses CLOUDINARY_API_KEY & CLOUDINARY_API_SECRET)
  try {
    const serverFormData = new FormData();
    serverFormData.append('file', file);

    const serverRes = await fetch('/api/upload', {
      method: 'POST',
      body: serverFormData,
    });

    if (serverRes.ok) {
      const serverData = await serverRes.json();
      if (serverData.url) {
        return serverData;
      }
    }
  } catch (e) {
    // Fall back to client-side upload
  }

  // 2. Fall back to Unsigned Upload Preset if configured
  const config = {
    ...getCloudinaryConfig(),
    ...options,
  };

  if (!config.cloudName || !config.uploadPreset) {
    throw new Error(
      'Cloudinary is not configured. Please set your CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET (or NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET) in frontend/.env.local.'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', config.uploadPreset);
  formData.append('folder', 'teddyandtales_products');

  const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`;

  const res = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();

  if (!res.ok) {
    const errorMsg = data?.error?.message || 'Failed to upload image to Cloudinary.';
    throw new Error(errorMsg);
  }

  return {
    url: data.secure_url || data.url,
    secureUrl: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height,
    format: data.format,
  };
}
