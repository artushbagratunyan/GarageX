import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import Wordmark from "../../components/wordmark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-art">
        <Image src="/images/graphite.webp" alt="" fill unoptimized loading="eager" />
        <Wordmark />
        <div className="auth-tagline display" aria-hidden>
          Your car.<br />Your vision.<br /><span>Your garage.</span>
        </div>
      </div>
      <div className="auth-content">
        <Link className="home-link" href="/"><ArrowLeft size={16} aria-hidden />Back to home</Link>
        {children}
      </div>
    </main>
  );
}
