import Workspace from "./workspace";
import { GeistSans } from "geist/font/sans";
import "./style.css";
export const metadata = { title: "ReportPilot | Monthly client reports" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={GeistSans.className}>
        {children}
        <Workspace />
      </body>
    </html>
  );
}
