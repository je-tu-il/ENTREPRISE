import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "My Personal AI — Ton IA sur mesure",
    description:
        "Crée ton IA compagnon personnalisée en quelques clics. Voix temps réel, mémoire continue, et intelligence adaptative.",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="fr">
            <body>{children}</body>
        </html>
    );
}
