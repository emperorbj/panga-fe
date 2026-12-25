import type { Metadata } from "next"
import { Funnel_Display, Geist, Geist_Mono } from "next/font/google"

import "./globals.css"
import { Providers } from "@/components/providers"
import { cn } from "@/lib/utils"

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" })
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})
const funnel = Funnel_Display({ subsets: ["latin"], variable: "--font-funnel" })

export const metadata: Metadata = {
  title: { default: "Panga: API security scans", template: "%s · Panga" },
  description:
    "Panga checks your APIs for common security mistakes, and tells you when it finds one.",
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        geist.variable,
        geistMono.variable,
        funnel.variable
      )}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
