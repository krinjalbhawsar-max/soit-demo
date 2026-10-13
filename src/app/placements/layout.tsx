import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Placements - School of Information Technology, RGPV Bhopal",
  description: "Excellent placement opportunities at School of Information Technology, RGPV. Top companies recruit from our Computer Science and IT programs.",
  keywords: [
    "RGPV placements",
    "SOIT RGPV placement statistics",
    "UIT RGPV placement record",
    "Computer Science placements RGPV",
    "IT placements Bhopal",
    "RGPV recruitment companies",
    "TCS placement RGPV",
    "Infosys recruitment RGPV",
    "Amazon jobs RGPV",
    "Microsoft hiring RGPV",
    "Highest package RGPV",
    "Average salary RGPV",
    "Campus placement RGPV",
    "Engineering jobs Bhopal",
    "RGPV placement cell",
    "Career opportunities RGPV",
    "Industry partnerships RGPV",
    "Job placement assistance",
    "Corporate recruitment RGPV",
    "Placement training RGPV",
    "Interview preparation RGPV",
    "Skill development RGPV",
    "Career guidance RGPV",
    "Employment statistics RGPV",
    "Placement trends RGPV"
  ],
  openGraph: {
     title: "Placements - School of Information Technology, RGPV Bhopal",
  description: "Excellent placement opportunities at School of Information Technology, RGPV. Top companies recruit from our Computer Science and IT programs.",
    url: "https://soitrgpv.ac.in/placements",
    images: [
      {
        url: "/images/placements-hero.jpg",
        width: 1200,
        height: 630,
        alt: "SOIT RGPV Placements - Top Company Recruitments",
      },
    ],
  },
  twitter: {
    title: "Placements - School of Information Technology, RGPV Bhopal",
    description: "Excellent placement opportunities with top companies at School of Information Technology, RGPV Bhopal.",
    images: ["/images/placements-hero.jpg"],
  },
  alternates: {
    canonical: "https://soitrgpv.ac.in/placements",
  },
};

export default function PlacementsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
