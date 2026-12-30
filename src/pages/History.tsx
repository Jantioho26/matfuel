import { useState } from "react";
import type { FoodEntry } from "../types/food";
import type { WaterEntry } from "./Hydration";
import { Droplets } from "lucide-react";
import type { DailyEntry } from "./DailyLog";

interface HistoryPageProps {
  foodEntries: FoodEntry[];
  waterEntries: WaterEntry[];
  dailyEntries: DailyEntry[];
}
function HistoryPage({
  foodEntries,
  waterEntries,
  dailyEntries,
}: HistoryPageProps) {
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const selectedFoodEntries = foodEntries.filter(
    (entry) =>
      entry.date === new Date(`${selectedDate}T12:00:00`).toLocaleDateString(),
  );

  const selectedCalories = selectedFoodEntries.reduce(
    (total, entry) => total + (entry.calories ?? 0),
    0,
  );
  const hasUnknownCalories = selectedFoodEntries.some(
    (entry) => entry.calories == null,
  );
  const selectedWaterEntries = waterEntries.filter(
    (entry) =>
      entry.date === new Date(`${selectedDate}T12:00:00`).toLocaleDateString(),
  );

  const selectedWater = selectedWaterEntries.reduce(
    (total, entry) => total + entry.amount,
    0,
  );
  const selectedDailyEntries = dailyEntries.filter(
    (entry) => entry.date === selectedDate,
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium tracking-wider text-[#D6AD55]">
          YOUR RECORDS
        </p>
        <h1 className="mt-2 text-3xl font-bold">History</h1>
        <p className="mt-2 text-sm text-white/50">
          Review past food, hydration, and daily check-ins.
        </p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-5">
        <label className="mb-2 block text-sm text-white/70">
          Select a Date
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
        />
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Food History</h2>
          <span className="text-sm text-[#D6AD55]">
            {selectedCalories.toLocaleString()} calories
          </span>
        </div>
        {hasUnknownCalories && (
          <p className="mb-4 text-xs text-[#D6AD55]">
            Total excludes foods with unknown calories.
          </p>
        )}

        {selectedFoodEntries.length === 0 ? (
          <p className="py-6 text-center text-sm text-white/40">
            No food entries recorded for this date.
          </p>
        ) : (
          <div className="space-y-3">
            {selectedFoodEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-white/10 bg-[#101B35]/70 p-4"
              >
                <p className="font-semibold">{entry.foodName}</p>
                <p className="mt-1 text-sm text-white/50">
                  {entry.meal} · {entry.time}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm text-white/70">
                    {entry.amount} {entry.unit}
                  </span>
                  <span className="text-sm text-[#D6AD55]">
                    {entry.calories == null
                      ? "Calories unknown"
                      : `${entry.calories} calories`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#355580]/80 to-[#1B3157]/80 p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold tracking-wider text-[#D6AD55]">
            TOTAL WATER INTAKE
          </p>
          <Droplets className="text-[#D6AD55]" size={26} />
        </div>

        <h2 className="mt-4 text-4xl font-bold">
          {selectedWater.toLocaleString()} oz
        </h2>

        <p className="mt-2 text-sm text-white/60">Water logged</p>

        <p className="mt-4 text-xs text-white/40">
          {selectedWaterEntries.length} water entries
        </p>
      </div>

      {/* Daily Check-ins */}
      <div className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold tracking-wider text-[#D6AD55]">
            DAILY CHECK-INS
          </p>
        </div>

        {selectedDailyEntries.length === 0 ? (
          <p className="mt-4 text-sm text-white/50">
            No daily check-ins recorded for this date.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {selectedDailyEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-white/10 bg-[#101B35]/70 p-4"
              >
                <p className="text-sm text-[#D6AD55]">{entry.checkInTime}</p>

                {entry.weight && (
                  <p className="mt-2 text-sm">Weight: {entry.weight} lbs</p>
                )}

                <p className="mt-2 text-sm">Energy: {entry.energy}</p>

                <p className="mt-1 text-sm">Sleep: {entry.sleep}</p>

                {entry.notes && (
                  <p className="mt-2 text-sm text-white/60">
                    Notes: {entry.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default HistoryPage;
