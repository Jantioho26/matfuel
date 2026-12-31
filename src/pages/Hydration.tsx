import { useEffect, useState, useRef } from "react";
import {
  Droplets,
  Plus,
  Trash2,
  Pencil,
  Undo2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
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
const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function Hydration({ familyId, isDemo, setDemoEntries }: HydrationProps) {
  const [amount, setAmount] = useState("8");
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
 const [dataLoading, setDataLoading] = useState(!isDemo);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);
  const [lastAddedEntryId, setLastAddedEntryId] = useState<string | null>(null);
  const [showEntries, setShowEntries] = useState(false);
  const [dataError, setDataError] = useState("");

  const [entries, setEntries] = useState<WaterEntry[]>(() => {
    const saved = localStorage.getItem("matfuel-water-entries");
    return saved ? JSON.parse(saved) : [];
  });
  const [waterDate, setWaterDate] = useState(
  () => getLocalDateString(),
);

  const handleAddWater = async (quickAmount?: number) => {
    if (savingRef.current) return;

    const waterAmount = quickAmount ?? Number(amount);

    if (!Number.isFinite(waterAmount) || waterAmount <= 0) return;

    const isQuickAdd = quickAmount !== undefined;

    if (isQuickAdd && editingEntryId) {
      setDataError("Please finish or cancel editing before adding more water.");
      return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setDataError("");

    try {
      const now = new Date();
const localToday = getLocalDateString(now);

      const entryDate = isQuickAdd ? localToday : waterDate;

      const entryTime = now.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });

      if (isDemo) {
        const demoEntry: WaterEntry = {
          id: editingEntryId || crypto.randomUUID(),
          amount: waterAmount,
          date: new Date(`${entryDate}T12:00:00`).toLocaleDateString(),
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
          setLastAddedEntryId(demoEntry.id);
        }

        setDataError("");
        setAmount("8");
        setWaterDate(localToday);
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
        amount: waterAmount,
        entry_date: entryDate,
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
        setLastAddedEntryId(savedEntry.id);
      }

      setDataError("");
      setAmount("8");
      setWaterDate(localToday);
      setEditingEntryId(null);
    } catch (error) {
      console.error("Unexpected error saving water:", error);
      setDataError("Couldn't save this water entry. Please try again.");
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };
  const handleEditWater = (entry: WaterEntry) => {
    setEditingEntryId(entry.id);
    setAmount(String(entry.amount));
    setWaterDate(getLocalDateString(new Date(entry.date)));

    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleDeleteWater = async (id: string) => {
    if (savingRef.current) return;

    savingRef.current = true;
    setIsSaving(true);
    setDataError("");

    try {
      if (isDemo) {
        setDemoEntries((current) => current.filter((entry) => entry.id !== id));
      } else {
        const { error } = await supabase
          .from("water_entries")
          .delete()
          .eq("id", id)
          .eq("family_id", familyId)
          .select("id")
          .single();

        if (error) {
          console.error("Error deleting water entry:", error);
          setDataError("Couldn't delete this water entry. Please try again.");
          return;
        }
      }

      setEntries((current) => current.filter((entry) => entry.id !== id));

      setLastAddedEntryId((current) => (current === id ? null : current));

      if (editingEntryId === id) {
        setEditingEntryId(null);
        setAmount("8");
      }

      setDataError("");
    } catch (error) {
      console.error("Unexpected error deleting water:", error);
      setDataError("Couldn't delete this water entry. Please try again.");
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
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
   {dataLoading && !isDemo && (
        <p className="text-center text-sm text-white/50">
          Loading your family's hydration data...
        </p>
      )}
      {dataError && (
        <p className="text-center text-sm text-red-400">{dataError}</p>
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
      <section className="rounded-2xl border border-[#D6AD55]/30 bg-gradient-to-br from-[#355580]/80 to-[#1B3157]/80 p-6 text-center">
        <p className="text-sm font-medium tracking-wider text-[#D6AD55]">
          TODAY'S WATER INTAKE
        </p>

        <h2 className="mt-3 text-5xl font-bold text-[#F0E8D7]">
          {totalWater.toLocaleString()}{" "}
          <span className="text-xl font-medium text-white/60">oz</span>
        </h2>

        <button
          type="button"
          onClick={() => handleAddWater(8)}
          disabled={isSaving || !!editingEntryId || (dataLoading && !isDemo)}
          aria-label="Add 8 ounces of water"
          className="mx-auto mt-6 flex h-40 w-40 flex-col items-center justify-center rounded-full border-2 border-[#D6AD55]/60 bg-[#101B35]/80 shadow-lg transition hover:scale-105 hover:border-[#D6AD55] hover:bg-[#1B3157] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Droplets size={64} className="text-[#8FC5F4]" />

          <span className="mt-2 text-xl font-bold text-[#D6AD55]">+8 oz</span>
        </button>

        <p role="status" className="mt-4 font-medium text-[#F0E8D7]">
          {isSaving ? "Saving water entry..." : "Tap to log water"}
        </p>

        <p className="mt-1 text-sm text-white/50">Quickly add 8 ounces</p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          {[8, 16, 24].map((ounces) => (
            <button
              key={ounces}
              type="button"
              onClick={() => handleAddWater(ounces)}
              disabled={
                isSaving || !!editingEntryId || (dataLoading && !isDemo)
              }
              className="rounded-xl border border-[#D6AD55]/50 bg-[#101B35]/60 px-3 py-3 font-semibold text-[#D6AD55] transition hover:bg-[#D6AD55]/10 hover:border-[#D6AD55] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              +{ounces} oz
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            if (lastAddedEntryId) {
              handleDeleteWater(lastAddedEntryId);
            }
          }}
          disabled={
            !lastAddedEntryId ||
            isSaving ||
            !!editingEntryId ||
            (dataLoading && !isDemo)
          }
          className="mx-auto mt-5 flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-[#D6AD55] transition hover:bg-white/5 hover:text-[#F0E8D7] disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Undo2 size={16} />
          Undo Last Entry
        </button>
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
              disabled={isSaving}
              onClick={() => {
                setEditingEntryId(null);
                setAmount("8");
                setWaterDate(getLocalDateString());
              }}
              className="rounded-xl border border-white/10 px-5 py-3 font-semibold text-white/70 transition hover:bg-white/5 sm:self-end disabled:cursor-not-allowed disabled:opacity-40"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            disabled={isSaving || (dataLoading && !isDemo)}
            className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-[#D6AD55] px-5 py-3 font-semibold text-[#101B35] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            {editingEntryId ? <Pencil size={18} /> : <Plus size={18} />}
            {editingEntryId ? "Save Changes" : "Add Water"}
          </button>
        </form>
      </section>

      {/* Today's Water Entries */}
      <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6">
        <button
          type="button"
          onClick={() => setShowEntries((current) => !current)}
          aria-expanded={showEntries}
          className="flex w-full items-center justify-between gap-3 text-left transition hover:text-[#D6AD55]"
        >
          <div>
            <h2 className="text-lg font-semibold">
              {showEntries ? "Hide Today's Entries" : "View Today's Entries"}
            </h2>

            <p className="mt-1 text-sm font-normal text-white/50">
              {todayEntries.length}{" "}
              {todayEntries.length === 1 ? "entry" : "entries"}
              {" · "}
              {totalWater.toLocaleString()} oz
            </p>
          </div>

          {showEntries ? (
            <ChevronUp size={22} className="text-[#D6AD55]" />
          ) : (
            <ChevronDown size={22} className="text-[#D6AD55]" />
          )}
        </button>

       {showEntries && (
  <div className="mt-5">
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
                    disabled={isSaving || (dataLoading && !isDemo)}
                    className="rounded-lg p-2 text-white/40 transition hover:bg-[#D6AD55]/10 hover:text-[#D6AD55] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Edit water entry"
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteWater(entry.id)}
                    disabled={isSaving || (dataLoading && !isDemo)}
                    className="rounded-lg p-2 text-white/40 transition hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Delete water entry"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
                   </div>
        )}
      </div>
    )}
  </section>
</div>
  );
}

export default Hydration;
