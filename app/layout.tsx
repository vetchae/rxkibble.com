import '@/styles/globals.css'

export const metadata = {
  title: 'RxKibble Food Finder',
  description: 'Therapeutic pet food recommendation helper powered by RxKibble data.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-gray-50 text-gray-900 font-sans">
        {children}
      </body>
    </html>
  )
}
