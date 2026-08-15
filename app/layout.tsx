import './styles.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Higgsfield Better AI', description: 'Real AI image and video generation studio' };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
