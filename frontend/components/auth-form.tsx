"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { submitAuth } from "../lib/api";
import { Field, NameFields, PasswordPair, Submit, useAccountForm } from "./account-fields";

const copy = {
  login: ["Welcome back", "Log in to your GarageX account.", "Log In"],
  register: ["Create account", "Set up your GarageX profile.", "Sign Up"],
  "forgot-password": ["Forgot password?", "Enter your account email to request a reset link.", "Send reset link"],
  "reset-password": ["New password", "Choose a new password for your account.", "Reset password"],
};

type Props = {
  mode: keyof typeof copy;
  reset?: { uid: string; token: string };
  expired?: boolean;
};

export default function AuthForm({ mode, reset, expired }: Props) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { errors, submit, busy, success, feedback, clear } = useAccountForm();
  const register = mode === "register";
  const login = mode === "login";
  const recover = mode === "forgot-password";
  const [title, description, button] = copy[mode];
  const invalid = mode === "reset-password" && (!reset?.uid || !reset.token || errors.token || errors.uid);

  if (invalid || (success && !register && !login)) {
    return (
      <section className="account-box" aria-live="polite">
        {!invalid && <CircleCheck size={32} className="text-accent mb-5" aria-hidden />}
        <h1 className="display">{invalid ? "Link unavailable" : recover ? "Check your email" : "Password reset"}</h1>
        <p>{invalid ? "This link is incomplete, expired or already used. Request a new link to try again." : success}</p>
        <Link className="account-submit" href={invalid ? "/forgot-password" : "/login"}>
          {invalid ? "Request another link" : "Back to login"}
        </Link>
      </section>
    );
  }

  return (
    <motion.section className="account-box" initial={reduced ? false : { y: 8 }}
      animate={{ y: 0 }} transition={{ duration: 0.3 }}>
      <h1 className="display"><span className="stripes" aria-hidden />{title}</h1>
      <p>{expired ? "Your session ended. Log in again to continue." : description}</p>
      <form method="post" noValidate onInput={clear} onSubmit={submit(async (values) => {
        const result = await submitAuth<{detail?: string}>(mode, { ...values, ...reset });
        if (register || login) {
          router.replace(register ? "/garage" : "/profile");
          return register ? "Account created." : "Logged in.";
        }
        return result.detail ?? "";
      })}>
        {register && (
          <>
            <NameFields errors={errors} />
            <Field name="username" autoComplete="username" label="Username" errors={errors} />
          </>
        )}
        {(register || recover) && <Field name="email" autoComplete="email" label="Email" errors={errors} />}
        {login && (
          <>
            <Field name="identifier" autoComplete="username" label="Email or username" errors={errors} />
            <Field name="password" autoComplete="current-password" label="Password" errors={errors} />
            <Link className="forgot-link" href="/forgot-password">Forgot password?</Link>
          </>
        )}
        {(register || reset) && <PasswordPair register={register} errors={errors} />}
        {feedback}
        <Submit busy={busy || !!success} label={button} />
      </form>
      <div className="account-switch">
        {login ? <>New to GarageX? <Link href="/register">Sign Up</Link></> :
          <>{register && "Already have an account? "}<Link href="/login">{register ? "Log In" : "Back to login"}</Link></>}
      </div>
    </motion.section>
  );
}
