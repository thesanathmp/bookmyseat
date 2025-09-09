
import './globals.css';
import Image from 'next/image';
export const metadata = {
  title: 'tititai - Stage, Screen & Beyond',
  icons: {
    icon: '/app-icon.png',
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
          {children}
        </div>
      </body>
    </html>
  );
}
