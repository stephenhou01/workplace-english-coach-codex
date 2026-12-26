import "./globals.css";
export const metadata = {
  title: "职场英语口语教练",
  description: "练习真实职场对话，获得即时口语纠错和地道表达。",
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
