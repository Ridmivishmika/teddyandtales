'use client';

import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function Toast({ toasts }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type || ''}`}>
          {toast.type === 'success' ? (
            <CheckCircle2 size={18} color="#48bb78" />
          ) : (
            <AlertCircle size={18} color="#f56565" />
          )}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
