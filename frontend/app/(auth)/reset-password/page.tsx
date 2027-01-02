"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import AuthForm from "../../../components/auth-form";

function ResetPage() {
  const [reset] = useState(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    return { uid: params.get("uid") ?? "", token: params.get("token") ?? "" };
  });

  useEffect(() => {
    // Keep the reset secret in this component only, out of subsequent navigation.
    window.history.replaceState(null, "", "/reset-password");
  }, []);

  return <AuthForm mode="reset-password" reset={reset} />;
}

export default dynamic(() => Promise.resolve(ResetPage), {
  ssr: false,
  loading: () => <p role="status">Opening reset link…</p>,
});
