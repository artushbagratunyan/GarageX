"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, LockKeyhole, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Field, NameFields, PasswordPair, Submit, useAccountForm } from "../../components/account-fields";
import { Initials, LogoutButton, useSession } from "../../components/session";
import Wordmark from "../../components/wordmark";
import { submitAuth, type Profile } from "../../lib/api";

function EditNames({ user, onSave }: { user: Profile; onSave: (profile: Profile) => void }) {
  const { errors, busy, clear, submit, feedback } = useAccountForm();
  return (
    <form className="profile-panel" method="post" noValidate onInput={clear}
      onSubmit={submit(async (values) => {
        onSave(await submitAuth<Profile>("me", values));
        return "Profile saved.";
      })}>
      <h2><UserRound size={20} aria-hidden />Personal details</h2>
      <NameFields errors={errors} user={user} />
      {feedback}
      <Submit busy={busy} label="Save changes" />
    </form>
  );
}

function ChangePassword() {
  const { errors, busy, clear, submit, feedback } = useAccountForm();
  const [version, setVersion] = useState(0);
  return (
    <form className="profile-panel" method="post" noValidate onInput={clear}
      onSubmit={submit(async (values) => {
        const response = await submitAuth<{ detail: string }>("change-password", values);
        setVersion((current) => current + 1);
        return response.detail;
      })}>
      <h2><LockKeyhole size={20} aria-hidden />Change password</h2>
      <div className="password-fields" key={version}>
        <Field name="current_password" autoComplete="current-password" label="Current password" errors={errors} />
        <PasswordPair errors={errors} />
      </div>
      {feedback}
      <Submit busy={busy} label="Update password" />
    </form>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser, failed } = useSession();
  const wasSignedIn = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (user) wasSignedIn.current = true;
    if (user === null) router.replace(wasSignedIn.current ? "/login?expired=1" : "/login");
  }, [router, user]);

  return (
    <div className="profile-page">
      <header className="site-header">
        <div className="wrap flex h-full items-center justify-between">
          <Wordmark />
          <div className="flex items-center gap-5">
            <Link href="/" className="home-link"><ArrowLeft size={16} aria-hidden />Home</Link>
            {user && <LogoutButton />}
          </div>
        </div>
      </header>
      {failed ? (
        <main className="wrap py-20 text-center">
          <p role="alert">Couldn’t verify your session.</p>
          <button type="button" className="account-submit" onClick={() => window.location.reload()}>Try again</button>
        </main>
      ) : !user ? (
        <main className="wrap py-20 text-center" role="status">Checking your session…</main>
      ) : (
        <motion.main className="profile-main wrap" key={user.username}
          initial={reduced ? false : { y: 8 }} animate={{ y: 0 }} transition={{ duration: 0.3 }}>
          <h1 className="display"><span className="stripes" aria-hidden />My profile</h1>
          <div className="profile-grid">
            <div className="profile-info">
              <section className="profile-panel">
                <Initials user={user} />
                <h2>{[user.first_name, user.last_name].join(" ").trim() || user.username}</h2>
                <dl>
                  <dt>Username</dt><dd>{user.username}</dd>
                  <dt>Email</dt><dd>{user.email || "No email on file"}</dd>
                  <dt>Member since</dt><dd><time dateTime={user.date_joined}>
                    {new Date(user.date_joined).toLocaleDateString("en-US", { dateStyle: "long" })}
                  </time></dd>
                </dl>
              </section>
              <Link href="/garage" className="garage-preview">
                <Image src="/images/garage.webp" alt="" fill unoptimized className="object-cover" />
                <div><span className="coming-soon">Open garage ↗</span><h2 className="display">My Garage</h2></div>
              </Link>
            </div>
            <div className="profile-forms">
              <EditNames user={user} onSave={setUser} />
              <ChangePassword />
            </div>
          </div>
        </motion.main>
      )}
    </div>
  );
}
