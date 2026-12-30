import { useEffect, useState } from "react";
import { Droplets, Plus, Trash2, Pencil } from "lucide-react";
import { supabase } from "../lib/supabase";

export interface WaterEntry {
  id: string;
  amount: number;
  time: string;
  date: string;
}

interface HydrationProps {
  familyId: string;
  isDemo: boolean;
  setDemoEntries: React.Dispatch<React.SetStateAction<WaterEntry[]>>;
}

function Hydration({ familyId, isDemo, setDemoEntries }: HydrationProps) {
  const [amount, setAmount] = useState("8");
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
const [dataError, setDataError] = useState("");

  const [entries, setEntries] = useState<WaterEntry[]>(() => {
    const saved = localStorage.getItem("matfuel-water-entries");
    return saved ? JSON.parse(saved) : [];
  });
  const [waterDate, setWaterDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  
  const handleAddWater = async () => {
  if (Number(amount) <= 0) return;

  const now = new Date();

  const entryTime = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

 if (isDemo) {
  const demoEntry: WaterEntry = {
    id: editingEntryId || Date.now().toString(),
    amount: Number(amount),
    date: new Date(`${waterDate}T12:00:00`).toLocaleDateString(),
    time: entryTime,
  };

  if (editingEntryId) {
    setDemoEntries((current) =>
      current.map((entry) =>
        entry.id === editingEntryId ? demoEntry : entry,
      ),
    );
    setEntries((current) =>
      current.map((entry) =>
        entry.id === editingEntryId ? demoEntry : entry,
      ),
    );
  } else {
    setDemoEntries((current) => [demoEntry, ...current]);
    setEntries((current) => [demoEntry, ...current]);
  }

  setDataError("");
  setAmount("8");
  setWaterDate(new Date().toISOString().split("T")[0]);
  setEditingEntryId(null);
  return;
}

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    setDataError("Please sign in again to save this water entry.");
    return;
  }

  const entryData = {
    family_id: familyId,
    created_by: user.id,
    amount: Number(amount),
    entry_date: waterDate,
    entry_time: entryTime,
  };

  let data;
  let error;

  if (editingEntryId) {
    const result = await supabase
      .from("water_entries")
      .update(entryData)
      .eq("id", editingEntryId)
      .eq("family_id", familyId)
      .select()
      .single();

    data = result.data;
    error = result.error;
  } else {
    const result = await supabase
      .from("water_entries")
      .insert(entryData)
      .select()
      .single();

    data = result.data;
    error = result.error;
  }

  if (error || !data) {
    console.error("Error saving water entry:", error);
    setDataError("Couldn't save this water entry. Please try again.");
    return;
  }

  const savedEntry: WaterEntry = {
    id: data.id,
    amount: Number(data.amount),
    date: new Date(`${data.entry_date}T12:00:00`).toLocaleDateString(),
    time: data.entry_time,
  };

  if (editingEntryId) {
    setEntries((current) =>
      current.map((entry) =>
        entry.id === editingEntryId ? savedEntry : entry,
      ),
    );
  } else {
    setEntries((current) => [savedEntry, ...current]);
  }

  setDataError("");
  setAmount("8");
  setWaterDate(new Date().toISOString().split("T")[0]);
  setEditingEntryId(null);
};
  const handleEditWater = (entry: WaterEntry) => {
    setEditingEntryId(entry.id);
    setAmount(String(entry.amount));
    setWaterDate(new Date(entry.date).toISOString().split("T")[0]);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleDeleteWater = async (id: string) => {
      if (isDemo) {
    setEntries((current) => current.filter((entry) => entry.id !== id));
    setDataError("");
    return;
  }
  const { error } = await supabase
    .from("water_entries")
    .delete()
    .eq("id", id)
    .eq("family_id", familyId);

  if (error) {
    console.error("Error deleting water entry:", error);
    setDataError("Couldn't delete this water entry. Please try again.");
    return;
  }

  setEntries((current) =>
    current.filter((entry) => entry.id !== id),
  );

  setDataError("");
};
  const today = new Date().toLocaleDateString();

  const todayEntries = entries.filter((entry) => entry.date === today);

  const totalWater = todayEntries.reduce(
    (total, entry) => total + entry.amount,
    0,
  );
  useEffect(() => {
  const loadWaterEntries = async () => {
    setDataLoading(true);
    setDataError("");

    const { data, error } = await supabase
      .from("water_entries")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading water entries:", error);
      setDataError("Couldn't load your family's water entries.");
      setDataLoading(false);
      return;
    }

    const sharedEntries: WaterEntry[] = (data ?? []).map((entry) => ({
      id: entry.id,
      amount: Number(entry.amount),
      date: new Date(`${entry.entry_date}T12:00:00`).toLocaleDateString(),
      time: entry.entry_time,
    }));

    setEntries(sharedEntries);
    setDataLoading(false);
  };
  if (isDemo) return;

  loadWaterEntries();
}, [familyId, isDemo]);

  return (
    <div className="space-y-8">
        {dataLoading && (
  <p className="text-center text-sm text-white/50">
    Loading your family's hydration data...
  </p>
)}
{dataError && (
  <p className="text-center text-sm text-red-400">
    {dataError}
  </p>
)}
      <div>
        <p className="text-sm font-medium tracking-wider text-[#D6AD55]">
          DAILY JOURNAL
        </p>
        <h1 className="mt-2 text-3xl font-bold">Hydration</h1>
        <p className="mt-2 text-sm text-white/60">
          Keep track of water intake throughout the day.
        </p>
      </div>

      {/* Daily Summary */}
      <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#355580]/80 to-[#1B3157]/80 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white/60">WATER LOGGED TODAY</p>
            <h2 className="mt-2 text-3xl font-bold">
              {totalWater}{" "}
              <span className="text-base font-medium text-white/50">oz</span>
            </h2>
            <p className="mt-1 text-sm text-white/50">
              {todayEntries.length}{" "}
              {todayEntries.length === 1 ? "entry" : "entries"} recorded
            </p>
          </div>
          <Droplets className="text-[#D6AD55]" size={34} />
        </div>
      </section>

      {/* Add Water */}
      <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6">
        <div className="mb-5 flex items-center gap-3">
          <Droplets className="text-[#D6AD55]" size={22} />
          <h2 className="text-lg font-semibold">Log Water Intake</h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddWater();
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="flex-1">
            <label className="mb-2 block text-sm text-white/70">
              Amount (ounces)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
              required
            />
          </div>
          <div>
            <label className="mb-2 block text-sm text-white/70">
              Entry Date
            </label>
            <input
              type="date"
              value={waterDate}
              onChange={(e) => setWaterDate(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
            />
          </div>
          {editingEntryId && (
            <button
              type="button"
              onClick={() => {
                setEditingEntryId(null);
                setAmount("8");
                setWaterDate(new Date().toISOString().split("T")[0]);
              }}
             className="rounded-xl border border-white/10 px-5 py-3 font-semibold text-white/70 transition hover:bg-white/5 sm:self-end"            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-[#D6AD55] px-5 py-3 font-semibold text-[#101B35] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            {editingEntryId ? <Pencil size={18} /> : <Plus size={18} />}
            {editingEntryId ? "Save Changes" : "Add Water"}
          </button>
        </form>
      </section>

      {/* Today's Water Entries */}
      <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6">
        <h2 className="mb-5 text-lg font-semibold">Today's Water Entries</h2>

        {todayEntries.length === 0 ? (
          <p className="text-sm text-white/50">No water logged yet today.</p>
        ) : (
          <div className="space-y-3">
            {todayEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#101B35]/70 p-4"
              >
                <div>
                  <p className="font-semibold">{entry.amount} oz</p>
                  <p className="mt-1 text-sm text-white/50">
                    {entry.date} · {entry.time}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEditWater(entry)}
                    className="rounded-lg p-2 text-white/40 transition hover:bg-[#D6AD55]/10 hover:text-[#D6AD55]"
                    aria-label="Edit water entry"
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteWater(entry.id)}
                    className="rounded-lg p-2 text-white/40 transition hover:bg-red-500/10 hover:text-red-400"
                    aria-label="Delete water entry"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Hydration;
