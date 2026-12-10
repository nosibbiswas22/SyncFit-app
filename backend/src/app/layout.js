import "./globals.css";

export const metadata = {
  title: "SyncFit | Find work that fits your life",
  description: "Explore opportunities and manage your job search with SyncFit.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
