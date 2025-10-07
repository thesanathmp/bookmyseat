'use client';

import { usePathname } from 'next/navigation';

export default function ConditionalHeader() {
  const pathname = usePathname();
  
  // Hide header on homepage, /home, and owner dashboard pages
  if (pathname === '/' || pathname === '/home' || pathname.startsWith('/owner')) {
    return null;
  }

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-white/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-24">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="BookMySeat" width={140} height={56} />
          </div>
        </div>
      </div>
    </header>
  );
}
