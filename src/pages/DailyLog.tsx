import { useEffect, useState } from "react";
import { ChevronDown, Trash2, Pencil } from "lucide-react";
import { supabase } from "../lib/supabase";

export interface DailyEntry {
  id: string;
  date: string;
  checkInTime: string;
  weight?: string;
  energy: string;
  sleep: string;
  notes: string;
}
interface DailyLogProps {
  familyId: string;
  isDemo: boolean;
  setDemoEntries: React.Dispatch<React.SetStateAction<DailyEntry[]>>;
}

function DailyLog({ familyId, isDemo, setDemoEntries }: DailyLogProps) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
const [dataError, setDataError] = useState("");

  const [checkInTime, setCheckInTime] = useState("Morning");
  const [weight, setWeight] = useState("");
  const [energy, setEnergy] = useState("Good");
  const [sleep, setSleep] = useState("Good");
  const [notes, setNotes] = useState("");
  const [entries, setEntries] = useState<DailyEntry[]>(() => {
    const saved = localStorage.getItem("matfuel-daily-entries");
    return saved ? JSON.parse(saved) : [];
  });
  useEffect(() => {
  const loadDailyEntries = async () => {
    setDataLoading(true);
    setDataError("");

    const { data, error } = await supabase
      .from("daily_entries")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading daily entries:", error);
      setDataError("Couldn't load your family's daily entries.");
      setDataLoading(false);
      return;
    }

    const sharedEntries: DailyEntry[] = (data ?? []).map((entry) => ({
      id: entry.id,
      date: entry.entry_date,
      checkInTime: entry.check_in_time,
      weight: entry.weight ?? "",
      energy: entry.energy,
      sleep: entry.sleep,
      notes: entry.notes ?? "",
    }));

    setEntries(sharedEntries);
    setDataLoading(false);
  };

   if (isDemo) return;

  loadDailyEntries();
}, [familyId, isDemo]);
  const handleSaveCheckIn = async () => {

    if (isDemo) {
  const demoEntry: DailyEntry = {
    id: editingEntryId || Date.now().toString(),
    date,
    checkInTime,
    weight,
    energy,
    sleep,
    notes,
  };
    if (editingEntryId) {
    setDemoEntries((current) =>
      current.map((entry) =>
        entry.id === editingEntryId ? demoEntry : entry,
      ),
    );
  } else {
    setDemoEntries((current) => [demoEntry, ...current]);
  }

  if (editingEntryId) {
    setEntries((current) =>
      current.map((entry) =>
        entry.id === editingEntryId ? demoEntry : entry,
      ),
    );
  } else {
    setEntries((current) => [demoEntry, ...current]);
  }

  setDataError("");
  setNotes("");
  setWeight("");
  setEditingEntryId(null);
  return;
}
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    setDataError("Please sign in again to save your check-in.");
    return;
  }

  const entryData = {
    family_id: familyId,
    created_by: user.id,
    entry_date: date,
    check_in_time: checkInTime,
    weight: weight || null,
    energy,
    sleep,
    notes,
  };

  let data;
  let error;

  if (editingEntryId) {
    const result = await supabase
      .from("daily_entries")
      .update(entryData)
      .eq("id", editingEntryId)
      .eq("family_id", familyId)
      .select()
      .single();

    data = result.data;
    error = result.error;
  } else {
    const result = await supabase
      .from("daily_entries")
      .insert(entryData)
      .select()
      .single();

    data = result.data;
    error = result.error;
  }

  if (error || !data) {
    console.error("Error saving daily check-in:", error);
    setDataError("Couldn't save your check-in. Please try again.");
    return;
  }

  const savedEntry: DailyEntry = {
    id: data.id,
  date: data.entry_date,  
    checkInTime: data.check_in_time,
    weight: data.weight ?? "",
    energy: data.energy,
    sleep: data.sleep,
    notes: data.notes ?? "",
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
  setNotes("");
  setWeight("");
  setEditingEntryId(null);
};
const handleDeleteCheckIn = async (id: string) => {
   if (isDemo) {
  setDemoEntries((current) => current.filter((entry) => entry.id !== id));
  setEntries((current) => current.filter((entry) => entry.id !== id));
  setDataError("");
  return;
}
  const { error } = await supabase
    .from("daily_entries")
    .delete()
    .eq("id", id)
    .eq("family_id", familyId);

  if (error) {
    console.error("Error deleting daily check-in:", error);
    setDataError("Couldn't delete this check-in. Please try again.");
    return;
  }

  setEntries((current) =>
    current.filter((entry) => entry.id !== id),
  );

  setDataError("");
};

const handleEditCheckIn = (entry: DailyEntry) => {
  setEditingEntryId(entry.id);
  setDate(entry.date);
  setCheckInTime(entry.checkInTime);
  setWeight(entry.weight ?? "");
  setEnergy(entry.energy);
  setSleep(entry.sleep);
  setNotes(entry.notes);

  window.scrollTo({ top: 0, behavior: "smooth" });
};

  return (
    <div className="space-y-8">
        {dataLoading && (
      <p className="text-center text-sm text-white/50">
        Loading your family's daily log...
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
        <h1 className="mt-2 text-3xl font-bold">Daily Log</h1>
        <p className="mt-2 text-sm text-white/60">
          Record daily check-ins and track progress over time.
        </p>
      </div>

      {/* Check-In Details */}
      <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6 space-y-5">
        <h2 className="text-lg font-semibold">Check-In Details</h2>

        <div>
          <label className="mb-2 block text-sm text-white/70">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
          />
        </div>

        <div className="relative">
          <label className="mb-2 block text-sm text-white/70">
            Check-In Time
          </label>
          <select
            value={checkInTime}
            onChange={(e) => setCheckInTime(e.target.value)}
            className="w-full appearance-none pr-12 rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
          >
            <option>Morning</option>
            <option>Before Practice</option>
            <option>After Practice</option>
            <option>Evening</option>
          </select>
          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#D6AD55]"
          />
        </div>
        <div>
  <label className="mb-2 block text-sm text-white/70">
    Weight 
  </label>
  <input
    type="number"
    min="0"
    step="0.1"
    value={weight}
    onChange={(e) => setWeight(e.target.value)}
    placeholder="Enter weight in lbs"
    className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-[#D6AD55]"
  />
</div>
        <div className="relative">
          <label className="mb-2 block text-sm text-white/70">
            Energy Level
          </label>
          <select
            value={energy}
            onChange={(e) => setEnergy(e.target.value)}
            className="w-full appearance-none pr-12 rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
          >
            <option>Low</option>
            <option>Okay</option>
            <option>Good</option>
            <option>Great</option>
          </select>
          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#D6AD55]"
          />
        </div>
        <div className="relative">
          <label className="mb-2 block text-sm text-white/70">
            Sleep Quality
          </label>
          <select
            value={sleep}
            onChange={(e) => setSleep(e.target.value)}
            className="w-full appearance-none pr-12 rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
          >
            <option>Poor</option>
            <option>Fair</option>
            <option>Good</option>
            <option>Excellent</option>
          </select>
          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#D6AD55]"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm text-white/70">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How are you feeling today? Anything worth noting?"
            rows={3}
            className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-[#D6AD55]"
          />
        </div>
        {editingEntryId && (
  <button
    type="button"
    onClick={() => {
      setEditingEntryId(null);
      setDate(new Date().toISOString().split("T")[0]);
      setCheckInTime("Morning");
      setWeight("");
      setEnergy("Good");
      setSleep("Good");
      setNotes("");
    }}
    className="w-full rounded-xl border border-white/10 px-5 py-3 font-semibold text-white/70 transition hover:bg-white/5 sm:w-auto"
  >
    Cancel Edit
  </button>
)}

<button
  type="button"
  onClick={handleSaveCheckIn}
  className="flex w-full items-center justify-center rounded-xl bg-[#D6AD55] px-5 py-3 font-semibold text-[#101B35] transition hover:-translate-y-0.5 hover:brightness-110 sm:w-auto"
>
  {editingEntryId ? (
    <>
      <Pencil size={18} className="mr-2" />
      Save Changes
    </>
  ) : (
    "Save Check-In"
  )}
</button>
      </section>

      {/* Saved Check-Ins */}
<section className="space-y-4">
  <h2 className="text-xl font-semibold">Saved Check-Ins</h2>

  {entries.length === 0 ? (
    <div className="rounded-2xl border border-white/10 bg-[#1B3157]/40 p-6 text-center">
      <p className="text-sm text-white/50">
        No check-ins yet. Your saved entries will appear here.
      </p>
    </div>
  ) : (
    <div className="space-y-3">
      {entries.map((entry) => (
        <div
          key={entry.id}
          className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">
                {new Date(entry.date + "T12:00:00").toLocaleDateString()}
              </p>
              <p className="mt-1 text-sm text-[#D6AD55]">
                {entry.checkInTime}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-sm text-white/70">
                {entry.weight && (
                  <p className="mb-1 font-semibold text-[#D6AD55]">
                    {entry.weight} lbs
                  </p>
                )}
                <p>Energy: {entry.energy} · Sleep: {entry.sleep}</p>
              </div>

             <div className="flex items-center gap-1">
  <button
    type="button"
    onClick={() => handleEditCheckIn(entry)}
    className="rounded-lg p-2 text-white/40 transition hover:bg-[#D6AD55]/10 hover:text-[#D6AD55]"
    aria-label="Edit check-in"
  >
    <Pencil size={18} />
  </button>

  <button
    type="button"
    onClick={() => handleDeleteCheckIn(entry.id)}
    className="rounded-lg p-2 text-white/40 transition hover:bg-red-500/10 hover:text-red-400"
    aria-label="Delete check-in"
  >
    <Trash2 size={18} />
  </button>
</div>
            </div>
          </div>

          {entry.notes && (
            <p className="mt-3 border-t border-white/10 pt-3 text-sm text-white/60">
              {entry.notes}
            </p>
          )}
        </div>
      ))}
    </div>
  )}
</section>
    </div>
  );
}

export default DailyLog;
