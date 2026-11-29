'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  RefreshCw,
} from 'lucide-react';

export default function ImageDropzone({ value, onChange, label = 'Product Image' }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  const handleFileProcess = async (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP, GIF, SVG).');
      return;
    }

    // 15MB file limit
    if (file.size > 15 * 1024 * 1024) {
      setError('Image file is too large. Maximum supported size is 15MB.');
      return;
    }

    setError('');
    setUploading(true);
    setUploadProgress(`Uploading ${file.name}...`);

    try {
      // 1. Try Next.js server-side Cloudinary upload
      try {
        const serverFormData = new FormData();
        serverFormData.append('file', file);

        const serverRes = await fetch('/api/upload', {
          method: 'POST',
          body: serverFormData,
        });

        if (serverRes.ok) {
          const serverData = await serverRes.json();
          if (serverData.url || serverData.secureUrl) {
            onChange(serverData.secureUrl || serverData.url);
            setUploadProgress('Image uploaded successfully!');
            setTimeout(() => setUploadProgress(''), 3000);
            return;
          }
        }
      } catch (e) {
        console.warn('Cloudinary server upload error, falling back to backend upload...', e);
      }

      // 2. Try Backend API direct file upload (/api/products/upload-image)
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('teddy_admin_token') : null;
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const backendFormData = new FormData();
        backendFormData.append('file', file);

        const headers = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const backendRes = await fetch(`${apiUrl}/products/upload-image`, {
          method: 'POST',
          headers,
          body: backendFormData,
        });

        if (backendRes.ok) {
          const backendData = await backendRes.json();
          const baseDomain = apiUrl.replace(/\/api\/?$/, '');
          const fullUrl = backendData.imageUrl?.startsWith('http')
            ? backendData.imageUrl
            : `${baseDomain}${backendData.imageUrl}`;

          onChange(fullUrl);
          setUploadProgress('Image uploaded successfully!');
          setTimeout(() => setUploadProgress(''), 3000);
          return;
        }
      } catch (e) {
        console.warn('Backend API image upload error, using local file reader fallback...', e);
      }

      // 3. Fallback: Local Base64 preview
      const reader = new FileReader();
      reader.onload = (e) => {
        onChange(e.target.result);
      };
      reader.readAsDataURL(file);
      setUploadProgress('Image loaded from device!');
      setTimeout(() => setUploadProgress(''), 3000);
    } catch (err) {
      console.error('File process error:', err);
      const reader = new FileReader();
      reader.onload = (e) => {
        onChange(e.target.result);
      };
      reader.readAsDataURL(file);
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleFileProcess(file);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target?.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      handleFileProcess(file);
    }
  };

  return (
    <div className="image-dropzone-wrapper" style={{ marginBottom: '16px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '8px',
        }}
      >
        <label className="form-label" style={{ marginBottom: 0, fontWeight: '700' }}>
          {label}
        </label>
      </div>

      {/* ERROR NOTICE */}
      {error && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fca5a5',
            color: '#dc2626',
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '0.82rem',
            marginBottom: '10px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            lineHeight: '1.4',
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span style={{ flex: 1 }}>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* PROGRESS / SUCCESS NOTICE */}
      {uploadProgress && (
        <div
          style={{
            background: '#f0fdf4',
            border: '1px solid #86efac',
            color: '#15803d',
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '0.82rem',
            marginBottom: '10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {uploading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <CheckCircle2 size={16} />
          )}
          <span>{uploadProgress}</span>
        </div>
      )}

      {/* HIDDEN FILE INPUT FOR BROWSING */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/png, image/jpeg, image/jpg, image/webp, image/gif, image/svg+xml"
        style={{ display: 'none' }}
      />

      {value ? (
        /* PREVIEW OF UPLOADED PRODUCT IMAGE */
        <div
          style={{
            border: '1.5px solid #e2e8f0',
            borderRadius: '12px',
            padding: '12px 14px',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '74px',
              height: '74px',
              borderRadius: '10px',
              overflow: 'hidden',
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              flexShrink: 0,
            }}
          >
            <img
              src={value}
              alt="Product preview"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn-pill btn-secondary"
              style={{
                padding: '6px 14px',
                fontSize: '0.82rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <RefreshCw size={13} />
              <span>Replace Image</span>
            </button>

            <button
              type="button"
              onClick={() => onChange('')}
              style={{
                background: '#fee2e2',
                border: '1px solid #fca5a5',
                color: '#dc2626',
                borderRadius: '9999px',
                padding: '6px 14px',
                fontSize: '0.82rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <X size={14} />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        /* DRAG & DROP ZONE / DEVICE UPLOADER */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${isDragging ? 'var(--primary)' : '#cbd5e1'}`,
            borderRadius: '14px',
            padding: '28px 16px',
            textAlign: 'center',
            background: isDragging ? 'var(--primary-light)' : '#f8fafc',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: isDragging ? '#ffffff' : '#e0e7ff',
              color: isDragging ? 'var(--primary)' : '#4338ca',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '10px',
              boxShadow: '0 4px 10px rgba(0, 0, 0, 0.05)',
            }}
          >
            {uploading ? (
              <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <UploadCloud size={24} />
            )}
          </div>

          <div style={{ fontWeight: '700', fontSize: '0.95rem', color: '#1e293b', marginBottom: '4px' }}>
            {uploading
              ? 'Uploading image...'
              : isDragging
              ? 'Drop image here now!'
              : 'Drag & drop image here'}
          </div>

          <p style={{ color: '#64748b', fontSize: '0.82rem', margin: '0 0 12px 0' }}>
            Supports PNG, JPG, JPEG, WEBP, GIF, SVG up to 15MB
          </p>

          <button
            type="button"
            className="btn-pill btn-secondary"
            style={{ padding: '7px 18px', fontSize: '0.82rem', pointerEvents: 'auto' }}
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            <ImageIcon size={14} />
            <span>Upload From Device</span>
          </button>
        </div>
      )}
    </div>
  );
}
