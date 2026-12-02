import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '香港今日著數 · 超市格價與智能購物籃',
  description:
    '每日更新香港超市格價：百佳、惠康、Market Place、AEON 等 9 間超市價格比較，智能購物籃自動計算分開買定一間買最抵，慳得幾多得幾多。',
  keywords: ['香港超市格價', '格價資訊通', '百佳', '惠康', '購物籃', 'HK supermarket price comparison'],
  openGraph: {
    title: '香港今日著數 · 超市格價與智能購物籃',
    description: '9 間超市即日價格比較，智能購物籃自動分配最抵組合。',
    type: 'website',
    locale: 'zh_HK',
    siteName: '香港今日著數',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0E6142',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
