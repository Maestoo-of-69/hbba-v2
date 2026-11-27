import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Источники",
  description: "Организации и страницы, на которые опираются правила триажа HBBA: MedlinePlus, MSD Manuals, NICE, WHO, PubMed.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
