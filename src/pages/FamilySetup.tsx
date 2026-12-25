
import { useState } from "react";
import { supabase } from "../lib/supabase";

interface FamilySetupProps {
  onFamilyCreated: () => void;
}

export default function FamilySetup({
  onFamilyCreated,
}: FamilySetupProps) {
  const [familyName, setFamilyName] = useState("MatFuel Family");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleCreateFamily = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.rpc("create_family", {
      _name: familyName.trim(),
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    onFamilyCreated();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#355580] via-[#1B3157] to-[#101B35] px-5 text-[#F0E8D7]">
      <form
        onSubmit={handleCreateFamily}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101B35]/80 p-8 shadow-2xl"
      >
        <h1 className="text-3xl font-bold">
          Mat<span className="text-[#D6AD55]">Fuel</span>
        </h1>

        <h2 className="mt-8 text-xl font-semibold">
          Create Your Family Workspace
        </h2>

        <p className="mt-3 text-sm text-white/60">
          Your family will share food logs, hydration entries, and daily check-ins.
        </p>

        <label className="mt-6 block text-sm text-white/70">
          Family Workspace Name
        </label>

        <input
          value={familyName}
          onChange={(event) => setFamilyName(event.target.value)}
          required
          className="mt-2 w-full rounded-xl border border-white/10 bg-[#1B3157] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
        />

        {message && (
          <p className="mt-3 text-sm text-red-300">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading || !familyName.trim()}
          className="mt-6 w-full rounded-xl bg-[#D6AD55] py-3 font-semibold text-[#101B35] transition hover:brightness-110 disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create Family Workspace"}
        </button>
      </form>
    </div>
  );
}
