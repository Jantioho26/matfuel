import { useState } from "react";
import { supabase } from "../lib/supabase";

interface AuthProps {
  onTryDemo: () => void;
}

export default function Auth({ onTryDemo }: AuthProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      if (isSignUp) {
        const inviteToken = new URLSearchParams(window.location.search).get(
          "invite",
        );

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: inviteToken
              ? `${window.location.origin}/?invite=${encodeURIComponent(inviteToken)}`
              : window.location.origin,
          },
        });

        if (error) throw error;

        setMessage(
          data.session
            ? "Account created successfully!"
            : "Account created! Please check your email to confirm your account, then sign in.",
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#355580] via-[#1B3157] to-[#101B35] px-5 text-[#F0E8D7]">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101B35]/80 p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold tracking-wide">
            Mat<span className="text-[#D6AD55]">Fuel</span>
          </h1>
          <p className="mt-2 text-xs tracking-widest text-white/50">
            ATHLETE TRACKER
          </p>
          <h2 className="mt-8 text-2xl font-semibold">
            {isSignUp ? "Create Your Account" : "Welcome Back"}
          </h2>
          <p className="mt-2 text-sm text-white/50">
            {isSignUp
              ? "Create an account to join your family workspace."
              : "Sign in to access your family workspace."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-white/70">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1B3157] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-white/70">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1B3157] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
              placeholder="At least 6 characters"
            />
          </div>

          {message && (
            <p className="rounded-xl bg-white/5 p-3 text-sm text-[#D6AD55]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#D6AD55] py-3 font-semibold text-[#101B35] transition hover:brightness-110 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isSignUp
                ? "Create Account"
                : "Sign In"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={onTryDemo}
            className="w-full rounded-xl border border-[#D6AD55]/60 py-3 font-semibold text-[#D6AD55] transition hover:bg-[#D6AD55]/10"
          >
            Try Demo
          </button>
          <p className="mt-2 text-xs text-white/40">
            Explore MatFuel without creating an account.
          </p>
        </div>
        <p className="mt-6 text-center text-sm text-white/60">
          {isSignUp ? "Already have an account?" : "New to MatFuel?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setMessage("");
            }}
            className="font-semibold text-[#D6AD55] hover:underline"
          >
            {isSignUp ? "Sign In" : "Create Account"}
          </button>
        </p>
      </div>
    </div>
  );
}
