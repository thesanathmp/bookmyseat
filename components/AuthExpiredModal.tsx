'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export default function AuthExpiredModal() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    function handleAuthExpired() {
      setOpen(true);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('auth:expired', handleAuthExpired as EventListener);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('auth:expired', handleAuthExpired as EventListener);
      }
    };
  }, []);

  const goToLogin = () => {
    setOpen(false); // Close the modal first
    if (pathname.startsWith('/owner')) {
      router.push('/login');
    } else if (pathname.startsWith('/organiser')) {
      router.push('/login');
    } else if (pathname.startsWith('/gatekeeper')) {
      router.push('/gatekeeper/login');
    } else {
      router.push('/login');
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl max-w-sm w-full p-6">
        <h2 className="text-lg font-semibold mb-2">Session expired</h2>
        <p className="text-sm text-gray-600 mb-6">Your session has expired. Please sign in again to continue.</p>
        <div className="flex justify-end gap-2">
          <button
            className="px-3 py-2 text-sm rounded border border-gray-300"
            onClick={() => setOpen(false)}
          >
            Dismiss
          </button>
          <button
            className="px-3 py-2 text-sm rounded bg-blue-600 text-white"
            onClick={goToLogin}
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}


