import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { NotFoundPage } from '../pages/NotFoundPage';

// ==========================================================
// Hidden admin entry.
// The admin URL is NOT written anywhere in the website code —
// only its SHA-256 hash is. Every unknown URL is hashed and
// compared; anything else shows a normal 404 page.
// To change the secret URL set VITE_ADMIN_PATH_HASH to the
// SHA-256 (hex) of the new path, e.g. "/my-new-secret".
// ==========================================================

const ADMIN_PATH_HASH = (
  import.meta.env.VITE_ADMIN_PATH_HASH ||
  '9b6b052ab125cf7e9a44d803553b5fb13a2d49647065bfbe485682331a2a51cf'
).toLowerCase();

export const ADMIN_PATH_STORAGE_KEY = 'ssc_owner_panel_path';

// Admin code is split into its own file and only downloaded on the secret URL
const OwnerControlPage = lazy(() =>
  import('../pages/OwnerControlPage').then(m => ({ default: m.OwnerControlPage }))
);

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Path of the admin panel, known only on a device that has opened it before. */
export function getRememberedAdminPath(): string | null {
  try {
    return localStorage.getItem(ADMIN_PATH_STORAGE_KEY);
  } catch {
    return null;
  }
}

export const HiddenAdminGate: React.FC = () => {
  const { pathname } = useLocation();
  const [state, setState] = useState<'checking' | 'admin' | 'notfound'>('checking');

  useEffect(() => {
    let alive = true;
    const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
    sha256Hex(path)
      .then(hash => {
        if (!alive) return;
        if (hash === ADMIN_PATH_HASH) {
          try {
            localStorage.setItem(ADMIN_PATH_STORAGE_KEY, path);
          } catch {
            // ignore
          }
          setState('admin');
        } else {
          setState('notfound');
        }
      })
      .catch(() => alive && setState('notfound'));
    return () => {
      alive = false;
    };
  }, [pathname]);

  if (state === 'checking') return <div className="min-h-[70vh]" />;
  if (state === 'notfound') return <NotFoundPage />;
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <OwnerControlPage />
    </Suspense>
  );
};
