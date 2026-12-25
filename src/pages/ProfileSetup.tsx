
import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function ProfileSetup() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!name.trim()) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({
      data: { full_name: name.trim() },
    });

    if (error) {
      setMessage(error.message);
    }

    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#355580] via-[#1B3157] to-[#101B35] px-5 text-[#F0E8D7]">
      <form
        onSubmit={handleSave}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101B35]/80 p-8 shadow-2xl"
      >
        <h1 className="text-3xl font-bold">
          Welcome to Mat<span className="text-[#D6AD55]">Fuel</span>
        </h1>

        <p className="mt-4 text-white/60">
          What should we call you?
        </p>

        <input
          type="text"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Enter your name"
          className="mt-5 w-full rounded-xl border border-white/10 bg-[#1B3157] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
        />

        {message && (
          <p className="mt-3 text-sm text-red-300">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="mt-5 w-full rounded-xl bg-[#D6AD55] py-3 font-semibold text-[#101B35] transition hover:brightness-110 disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save My Name"}
        </button>
      </form>
    </div>
  );
}
