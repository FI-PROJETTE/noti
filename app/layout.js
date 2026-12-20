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
  description: "7日間だけの、小さな展示場所。",
  manifest: "/manifest.json",
  themeColor: "#729A9F",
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