import type { Metadata, Viewport } from 'next'
import './globals.css'
export const metadata: Metadata = {
  title: 'Happy Land Sulaymaniyah',
  description: 'A cafe, a gym, a gymnastics hall and a kids’ playground, all in one building in Sulaymaniyah. Step inside and explore every floor in 3D.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#232a3a' }
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>
}
