import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import {
  getLanguagePreference,
  languagePreferenceKey,
  languages,
  translations,
} from "@/lib/i18n";
import styles from "./layout.module.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const getRequestLanguage = async () => {
  const cookieStore = await cookies();

  return getLanguagePreference(cookieStore.get(languagePreferenceKey)?.value);
};

export async function generateMetadata(): Promise<Metadata> {
  const language = await getRequestLanguage();

  return {
    title: translations[language].metadata.title,
    description: translations[language].metadata.description,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const language = await getRequestLanguage();

  return (
    <html
      lang={languages[language].htmlLang}
      dir={languages[language].direction}
      className={`${geistSans.variable} ${geistMono.variable} ${styles.html}`}
    >
      <body className={styles.body} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
