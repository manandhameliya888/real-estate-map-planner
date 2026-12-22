import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-display' });

export const metadata: Metadata = {
  title: 'PlotPlanner — instant site plans for any plot',
  description:
    'Outline any parcel on a free satellite map and get a true-scale site plan with units, parking and open space — editable in 2D and 3D, with live yield and zoning checks.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${grotesk.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
