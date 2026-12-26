"use client";
import { createClient } from "@supabase/supabase-js";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const useCode = process.env.NEXT_PUBLIC_EMAIL_MODE === "code";
const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_ENABLED === "true";
export const client =
  typeof window !== "undefined" && url && key
    ? createClient(url, key, { auth: { flowType: "pkce" } })
    : null;
export async function authHeaders(): Promise<Record<string, string>> {
  const session = (await client?.auth.getSession())?.data.session;
  return session ? { Authorization: "Bearer " + session.access_token } : {};
}
export function onIdentityChange(owner:string){
 if(!client)return
 const {data}=client.auth.onAuthStateChange((event,session)=>{
   if(event==="SIGNED_OUT" || (session && session.user.id!==owner)) location.replace("/")
 })
 return ()=>data.subscription.unsubscribe()
}
export function Login({ open }: { open: () => void }) {
  const [visible, set] = useState(false),
    [sent, S] = useState(false),
    [busy, B] = useState(false),
    [email, E] = useState(""),
    [token, T] = useState(""),
    [error, M] = useState(""),
    [wait, W] = useState(0);
  useEffect(() => {
    if (wait) {
      const t = setTimeout(() => W(wait - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [wait]);
  async function act(mode: string) {
    if (!client || busy) return;
    B(true);
    M("");
    try {
      const auth = client.auth;
      if (mode === "google") {
        const { error } = await auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: location.origin + "/?signedin=1" },
        });
        if (error) throw error;
      } else if (mode === "send") {
        const { error } = await auth.signInWithOtp({ email: email.trim(), options:{emailRedirectTo:location.origin+"/?signedin=1"} });
        if (error) throw error;
        S(true);
        T("");
        W(60);
      } else {
        const { data, error } = await auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: "email",
        });
        if (error || !data.session)
          throw error || Error("Please request a fresh code.");
        location.replace("/?signedin=1");
      }
    } catch (e) {
      set(true);
      M(e instanceof Error ? e.message : "Sign-in failed. Please retry.");
    } finally {
      B(false);
    }
  }
  return (
    <>
      <style>{`
        .landing header {flex-wrap:wrap;gap:12px;height:auto;min-height:86px}
        .aurix-login {display:flex;gap:8px;align-items:center}
        .aurix-google {background:white;color:#342233;border-radius:50px;white-space:nowrap}
        @media(max-width:960px){.landing header nav {display:none}}
        @media(max-width:540px){
          .landing header{padding-block:14px}
          .aurix-login{width:100%;flex-wrap:wrap}
          .aurix-login button{flex:1 0 auto;font-size:13px;padding:11px 12px}
        }
      `}</style>
      <div className="aurix-login">
      {googleEnabled && <button className="aurix-google" type="button" disabled={busy}
        onClick={()=>{if(!client){set(true);return} S(false);void act("google")}}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" strokeWidth="4">
          <path d="M5 8A8 8 0 0 1 17.5 6" stroke="#ea4335"/>
          <path d="M5 8A8 8 0 0 0 5 16" stroke="#fbbc05"/>
          <path d="M5 16A8 8 0 0 0 17.5 18" stroke="#34a853"/>
          <path d="M17.5 18Q20 16 20 12H12" stroke="#4285f4"/>
        </svg>
        Continue with Google
      </button>}
      <button
        className="solid"
        onClick={async () => {
          if ((await authHeaders()).Authorization) open();
          else set(true);
        }}
      >
        Sign in
      </button>
      </div>
      {visible &&
        createPortal(
          <div
            className="signinOverlay"
            onKeyDown={(e) => {
              if (e.key === "Escape") set(false);
            }}
          >
            <form
              role="dialog"
              aria-modal="true"
              aria-label="Sign in"
              onSubmit={(e) => {
                e.preventDefault();
                if(!sent || useCode) act(sent ? "verify" : "send");
              }}
            >
              <button
                type="button"
                style={{ justifySelf: "end" }}
                onClick={() => set(false)}
              >
                Close ×
              </button>
              <h2>{sent ? "Check your inbox" : "Sign in to Aurix"}</h2>
              {!client ? (
                <p>
                  Sign-in needs Supabase setup. See README.md or explore a
                  temporary workspace.
                </p>
              ) : sent ? (
                <>
                  {!useCode ? <div role="status">
                  <p>Open the newest sign-in link sent to <strong>{email}</strong> in this same browser on this computer. Keep Aurix running.</p>
                  <p>Check spam if the message is missing. Requesting a new link replaces the previous one.</p>
                  </div> : <><p>Enter the code sent to {email}</p>
                  <input
                    aria-label="Email code"
                    autoFocus
                    inputMode="numeric"
                    required
                    autoComplete="one-time-code"
                    pattern="[0-9]{6,10}"
                    value={token}
                    onChange={(e) => T(e.target.value.replace(/[^0-9]/g,"").slice(0,10))}
                  />
                  <button className="solid" disabled={busy}>
                    {busy?"Checking…":"Verify code"}
                  </button></>}
                  <button
                    type="button"
                    disabled={busy || wait > 0}
                    onClick={() => act("send")}
                  >
                    {useCode?"Resend code":"Resend link"} {wait>0? "in "+wait+"s":""}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      S(false);
                      M("");
                    }}
                  >
                    Change email
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy || !googleEnabled}
                    onClick={() => act("google")}
                  >
                    {googleEnabled?"Continue with Google":"Google sign-in · setup pending"}
                  </button>
                  {!useCode && <small>Private pilot · use your Supabase team email. Open the email on this computer.</small>}
                  <label>
                    Email address
                    <input
                      autoFocus
                      required
                      type="email"
                      placeholder="you@company.com"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => E(e.target.value)}
                    />
                  </label>
                  <button className="solid" disabled={busy}>
                    {busy?"Please wait…":useCode?"Send email code":"Send sign-in link"}
                  </button>
                </>
              )}
              {error && <p role="alert">{error}</p>}
              <button type="button" onClick={()=>open()}>
                Explore temporary demo
              </button>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}
export function Exit({ close }: { close: () => void }) {
  const [has, H] = useState(false);
  useEffect(() => {
    authHeaders().then((x) => H(!!x.Authorization));
  }, []);
  return (
    <>
      <button onClick={close}>Home</button>
      {has && (
        <button
          onClick={async () => {
            const res = await client?.auth.signOut({ scope: "local" });
            if (res?.error) alert(res.error.message);
            else location.replace("/");
          }}
        >
          Sign out
        </button>
      )}
    </>
  );
}
