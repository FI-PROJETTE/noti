import { Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";
import Chrome from "./chrome";

const zenMaru = Zen_Maru_Gothic({
  weight: ["400", "500", "700", "900"],
  subsets: ["latin"],
  variable: "--font-zen",
});

export const metadata = {
  title: "noti",
  description: "意外な気づきをはっけんしてみた。",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja" className={zenMaru.variable}>
      <body>
        <Chrome>{children}</Chrome>
      </body>
    </html>
  );
}