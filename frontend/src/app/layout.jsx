import '@/styles/globals.css'
import '@/styles/site.css'

export const metadata = {
  title: {
    default: 'Yamurai OmniContact | AI-Powered Customer Experience & BPO',
    template: '%s | Yamurai OmniContact',
  },
  description:
    'Transform customer experience and scale operations with Yamurai OmniContact. AI-powered CX, BPO, marketing and data services with a human touch.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: [{ url: '/icon.png', sizes: '165x165', type: 'image/png' }],
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Copy edited in the CMS: fetch it straight away and keep the page hidden
            until it has been applied (at most 1.5 s), so visitors never see the
            old text flash first. The CMS itself (/admin) is left alone. */}
        <style>{'html.copy-pending body{visibility:hidden}'}</style>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;if(location.pathname.indexOf('/admin')===0)return;d.classList.add('copy-pending');window.__copyReveal=function(){d.classList.remove('copy-pending')};setTimeout(window.__copyReveal,1500);try{window.__copyRequest=fetch('/api/v1/public/copy',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).catch(function(){return null})}catch(e){window.__copyReveal()}})();`,
          }}
        />
        {/* Google tag (gtag.js): Analytics (G-) and Google Ads (AW-), the same
            IDs as the previous site so tracking continues. */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-79ZY9E2BQN"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());

              gtag('config', 'G-79ZY9E2BQN');
              gtag('config', 'AW-11165704673');
            `,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;700;800;900&family=Inter:wght@400;500;600;700;800;900&family=Poppins:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
