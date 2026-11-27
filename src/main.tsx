import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

function ensureWritableFetch() {
  if (typeof window === 'undefined') return;
  try {
    let currentFetch =
      typeof window.fetch === 'function' ? window.fetch.bind(window) : undefined;
    if (!currentFetch) return;
    const descriptor: PropertyDescriptor = {
      configurable: true,
      enumerable: true,
      get() {
        return currentFetch;
      },
      set(fn) {
        if (typeof fn === 'function') {
          currentFetch = fn;
        }
      },
    };
    try {
      Object.defineProperty(window, 'fetch', descriptor);
    } catch {}
    try {
      if (typeof Window !== 'undefined' && Window.prototype) {
        Object.defineProperty(Window.prototype, 'fetch', descriptor);
      }
    } catch {}
  } catch {
    // Ignore if environment locks property descriptor
  }
}

function isAbortReason(reason: unknown): boolean {
  if (!reason) return false;
  if (reason instanceof Error) {
    if (reason.name === 'AbortError') return true;
    const msg = reason.message || '';
    if (msg.includes('signal is aborted') || msg.includes('The user aborted a request')) {
      return true;
    }
  }
  const str = String(reason);
  return str.includes('AbortError') || str.includes('signal is aborted');
}

if (typeof window !== 'undefined') {
  window.addEventListener(
    'unhandledrejection',
    (event) => {
      if (isAbortReason(event.reason)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
  window.addEventListener(
    'error',
    (event) => {
      if (isAbortReason(event.error) || isAbortReason(event.message)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
}

ensureWritableFetch();

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const registration of registrations) {
        registration.unregister().catch(() => {});
      }
    })
    .catch(() => {});
}

