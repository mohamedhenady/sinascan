import type { Metadata } from "next";
import { MessageCircle } from 'lucide-react';
import { Toaster } from 'sonner';
import "./globals.css";

export const metadata: Metadata = {
  title: "SinaScan | سينا سكان لتحليل الفواتير",
  description: "استخرج بيانات فواتيرك بدقة متناهية وحلل تكاليفك في ثوانٍ معدودة باستخدام الذكاء الاصطناعي",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <div className="background-aurora">
          <div className="aurora-light light-1"></div>
          <div className="aurora-light light-2"></div>
          <div className="aurora-light light-3"></div>
        </div>
        <Toaster position="top-center" richColors theme="dark" />
        {children}
        <a href="https://wa.me/201025272689" target="_blank" className="developer-contact-btn" title="تواصل مع المطور">
          <div className="btn-animation"></div>
          <MessageCircle size={28} />
          <span className="tooltip">تواصل مع المطور 💬</span>
        </a>
      </body>
    </html>
  );
}
