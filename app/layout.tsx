import "./style.css";
import "./welcome.css";
export const metadata = {
  authors: [{ name: "Rohit Maheshwari" }],
  creator: "Rohit Maheshwari",
  title: "ConflictLens AI | Requirement review",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
