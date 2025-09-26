
import './globals.css';
import Image from 'next/image';
export const metadata = {
  title: 'tititai - Stage, Screen & Beyond',
  description: 'BookMySeat - Event Management Platform',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/app-icon.png', sizes: '32x32', type: 'image/png' },
      { url: '/app-icon.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [
      { url: '/app-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  }
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900">
        <div className="max-w-6xl mx-auto p-4">
          <header className="flex justify-between items-center py-4">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="tititai" width="164" height="30" />
            </div>
            
          </header>
          {/* Global auth-expired modal listener */}
          {typeof window !== 'undefined' ? require('@/components/AuthExpiredModal').default() : null}
          {children}
        </div>
      </body>
    </html>
  );
}
