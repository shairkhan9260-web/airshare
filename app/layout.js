import "./globals.css";

export const metadata = { title: "AirShare", description: "Share text and files between devices" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
