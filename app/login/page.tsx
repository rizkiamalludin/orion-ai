"use client";

import { useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/database/supabase/browser";

type OAuthProvider = "google" | "apple";

export default function LoginPage() {
  const [busy, setBusy] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState("");

  async function continueWith(provider: OAuthProvider) {
    setBusy(provider);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;

      const redirectTo = `${window.location.origin}/auth/callback?next=/`;
      const result = userData.user?.is_anonymous
        ? await supabase.auth.linkIdentity({ provider, options: { redirectTo } })
        : await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });

      if (result.error) throw result.error;
      if (result.data.url) window.location.assign(result.data.url);
      else throw new Error("URL autentikasi tidak diterima dari penyedia.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login gagal. Periksa konfigurasi OAuth.");
      setBusy(null);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <Link href="/" className="login-brand">ORION AI</Link>
        <h1>Masuk ke ORION</h1>
        <p>Login bersifat opsional. Gunakan Google atau Apple untuk menyimpan akses akun dan menyinkronkan percakapan.</p>
        <div className="oauth-actions">
          <button className="oauth-button" type="button" onClick={() => void continueWith("google")} disabled={busy !== null}>
            <span className="oauth-google-mark" aria-hidden="true">G</span>
            {busy === "google" ? "Menghubungkan Google..." : "Lanjutkan dengan Google"}
          </button>
          <button className="oauth-button" type="button" onClick={() => void continueWith("apple")} disabled={busy !== null}>
            <span className="oauth-apple-mark" aria-hidden="true">●</span>
            {busy === "apple" ? "Menghubungkan Apple..." : "Lanjutkan dengan Apple"}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <p className="login-privacy">Kamu tetap bisa menggunakan ORION tanpa login. Login dari mode Guest akan menghubungkan akun agar riwayat percakapan tetap terbawa.</p>
        <Link href="/">Lanjutkan tanpa login</Link>
      </section>
    </main>
  );
}
