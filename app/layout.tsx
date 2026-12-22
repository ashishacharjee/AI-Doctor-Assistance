import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, Source_Serif_4 } from "next/font/google"
import "./globals.css"
import { BackgroundManager } from "@/components/background-manager"
import { Providers } from "@/components/providers"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sohne",
  weight: ["200", "400", "500", "600", "700"],
  display: "swap",
})

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-signifier",
  weight: ["400", "600"],
  style: ["normal", "italic"],
  display: "swap",
})

export const metadata: Metadata = {
  title: "AI Doctor Assistance - Healthcare AI Platform",
  description:
    "AI-powered healthcare platform for symptom checking, medicine OCR lookup, doctor booking, and health risk assessment in India",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#17191c",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${sourceSerif.variable}`} suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=document.documentElement;if(t==='dark'){d.classList.add('dark');d.setAttribute('data-theme','dark');d.style.colorScheme='dark';}else{d.classList.remove('dark');d.setAttribute('data-theme','light');d.style.colorScheme='light';}if(sessionStorage.getItem('ai-doc-entered')==='1'){d.setAttribute('data-entered','1');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className={`${inter.className} antialiased min-h-screen bg-background text-foreground relative`}>
        <Providers>
          <BackgroundManager />
          <div className="flex min-h-dvh flex-col">{children}</div>
        </Providers>
      </body>
    </html>
  )
}
