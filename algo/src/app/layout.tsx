import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Cold-Blooded Financial Algorithm Analyzer",
  description: "Strict quantitative analysis powered by a 4-Phase Algorithm and 3-Step Causal Framework",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  )
}
