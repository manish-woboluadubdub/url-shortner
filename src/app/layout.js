import "./globals.css";

export const metadata = {
  title: "Trimly | Premium URL Shortener & Click Analytics",
  description: "Shorten URLs, generate QR codes, and track real-time analytics with Trimly.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
