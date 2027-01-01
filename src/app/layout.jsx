import "../styles.css";
import PublicShell from "../components/PublicShell";

export const metadata = {
  title: "Brandknew — Stories Worth Sharing",
  description:
    "Brandknew — stories, ideas, culture and perspectives worth sharing."
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f8f7f2"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}
