
import './globals.css';
export const metadata = { title: 'BookMySeat' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900">
        <div className="max-w-6xl mx-auto p-4">
          <header className="flex justify-between items-center py-4">
            <h1 className="text-lg font-semibold">BookMySeat</h1>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
