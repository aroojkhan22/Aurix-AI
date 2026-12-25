import "./globals.css";
export const metadata = {
  title: "Aurix — AI Business OS",
  description:
    "Run your store, customer conversations and sales workflows together.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
