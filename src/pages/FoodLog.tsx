import { useState, useEffect } from "react";
import { Plus, Utensils, Trash2, X, Pencil } from "lucide-react";
import type { FoodEntry, SavedFood, FoodUnit, MealType } from "../types/food";

const initialSavedFoods: SavedFood[] = [
  { id: "1", name: "Granola Bar", defaultAmount: 1, defaultUnit: "serving" },
  { id: "2", name: "Banana", defaultAmount: 1, defaultUnit: "serving" },
  { id: "3", name: "Chicken", defaultAmount: 4, defaultUnit: "oz" },
  { id: "4", name: "Rice", defaultAmount: 6, defaultUnit: "oz" },
];
function FoodLog() {
  const [savedFoods, setSavedFoods] = useState<SavedFood[]>(() => {
    const saved = localStorage.getItem("matfuel-saved-foods");

    return saved ? JSON.parse(saved) : initialSavedFoods;
  });
  const [newFoodName, setNewFoodName] = useState("");
  const [newFoodAmount, setNewFoodAmount] = useState("1");
  const [newFoodUnit, setNewFoodUnit] = useState<FoodUnit>("oz");
  const [newFoodCalories, setNewFoodCalories] = useState("");
  const [foodName, setFoodName] = useState("");
  const [amount, setAmount] = useState("1");
  const [unit, setUnit] = useState<FoodUnit>("oz");
  const [foodCalories, setFoodCalories] = useState("");
  const [meal, setMeal] = useState<MealType>("Breakfast");
  const [entries, setEntries] = useState<FoodEntry[]>(() => {
    const saved = localStorage.getItem("matfuel-food-entries");

    return saved ? JSON.parse(saved) : [];
  });
  const [foodDate, setFoodDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [selectedFood, setSelectedFood] = useState("");
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  useEffect(() => {
    localStorage.setItem("matfuel-saved-foods", JSON.stringify(savedFoods));
  }, [savedFoods]);
  useEffect(() => {
    localStorage.setItem("matfuel-food-entries", JSON.stringify(entries));
  }, [entries]);

  const handleSelectFood = (food: SavedFood) => {
    setFoodName(food.name);
    setAmount(String(food.defaultAmount));
    setUnit(food.defaultUnit);
    setFoodCalories(String(food.calories ?? ""));
    setSelectedFood(food.id);
  };
  const handleAddSavedFood = () => {
    if (!newFoodName.trim() || Number(newFoodAmount) <= 0) return;

    const newFood: SavedFood = {
      id: crypto.randomUUID(),
      name: newFoodName.trim(),
      defaultAmount: Number(newFoodAmount),
      defaultUnit: newFoodUnit,
      calories: Number(newFoodCalories) || 0,
    };

    setSavedFoods((current) => [...current, newFood]);
    setNewFoodName("");
    setNewFoodAmount("1");
    setNewFoodUnit("oz");
    setNewFoodCalories("");
  };

  const handleAddFood = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!foodName.trim() || Number(amount) <= 0) return;

    const now = new Date();

    const newEntry: FoodEntry = {
      id: crypto.randomUUID(),
      foodName: foodName.trim(),
      amount: Number(amount),
      unit,
      meal,
      date: new Date(`${foodDate}T12:00:00`).toLocaleDateString(),
      time: now.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
      calories: Number(foodCalories) || 0,
      createdBy: "Family",
    };

    if (editingEntryId) {
      setEntries((current) =>
        current.map((entry) =>
          entry.id === editingEntryId
            ? {
                ...newEntry,
                id: editingEntryId,
                time: entry.time,
                createdBy: entry.createdBy,
              }
            : entry,
        ),
      );
      setEditingEntryId(null);
    } else {
      setEntries((current) => [newEntry, ...current]);
    }
    setFoodName("");
    setAmount("1");
    setUnit("oz");
    setSelectedFood("");
    setFoodCalories("");
    setFoodDate(new Date().toISOString().split("T")[0]);
    setEditingEntryId(null);
  };
  const handleEditFood = (entry: FoodEntry) => {
    setEditingEntryId(entry.id);
    setFoodName(entry.foodName);
    setAmount(String(entry.amount));
    setUnit(entry.unit);
    setFoodCalories(String(entry.calories ?? ""));
    setMeal(entry.meal);
    setFoodDate(new Date(entry.date).toISOString().split("T")[0]);
    setSelectedFood("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleDeleteFood = (id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  };
  const today = new Date().toLocaleDateString();

  const todayEntries = entries.filter((entry) => entry.date === today);

  const totalCalories = todayEntries.reduce(
    (total, entry) => total + (entry.calories ?? 0),
    0,
  );

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div>
        <p className="text-sm font-medium tracking-wider text-[#D6AD55]">
          DAILY JOURNAL
        </p>
        <h1 className="mt-2 mb-3 text-3xl font-bold">Food Log</h1>
        <div className="rounded-2xl border border-[#D6AD55]/30 bg-gradient-to-r from-[#1B3157] to-[#355580] p-6">
          <p className="text-sm font-medium text-[#D6AD55]">TODAY'S CALORIES</p>

          <p className="mt-2 text-4xl font-bold text-[#F0E8D7]">
            {totalCalories.toLocaleString()}
          </p>

          <p className="mt-1 text-sm text-[#F0E8D7]/70">
            Calories logged today
          </p>
        </div>
        <p className="mt-2 text-sm text-white/60">
          Record meals and keep track of food entries.
        </p>
      </div>

      {/* Saved Foods */}
      <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-4 md:p-6">
        <div className="mb-5 flex items-center gap-3">
          <Utensils className="text-[#D6AD55]" size={22} />
          <h2 className="text-lg font-semibold">Frequently Used Foods</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {savedFoods.map((food) => (
            <div key={food.id} className="relative">
              <button
                type="button"
                onClick={() => handleSelectFood(food)}
                className={`w-full rounded-xl border px-3 py-2 pr-9 text-left text-sm transition ${
                  selectedFood === food.id
                    ? "border-[#D6AD55] bg-[#D6AD55] text-[#101B35] font-semibold shadow-lg shadow-[#D6AD55]/20"
                    : "border-white/10 bg-[#355580]/40 text-white/80 hover:border-[#D6AD55]/50 hover:bg-[#355580]"
                }`}
              >
                <span className="flex flex-col items-start">
                  <span className="font-medium">{food.name}</span>
                  <span className="mt-1 text-xs opacity-70">
                    {food.defaultAmount} {food.defaultUnit}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSavedFoods((current) =>
                    current.filter((item) => item.id !== food.id),
                  );

                  if (selectedFood === food.id) {
                    setSelectedFood("");
                    setFoodName("");
                    setAmount("1");
                    setUnit("oz");
                  }
                }}
                className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-red-400/30 bg-[#101B35] text-red-400 transition hover:bg-red-500 hover:text-white"
                aria-label={`Delete ${food.name}`}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>{" "}
        <div className="mt-6 border-t border-white/10 pt-5">
          <h3 className="mb-4 text-sm font-semibold text-white/80">
            Add a Frequently Used Food
          </h3>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddSavedFood();
            }}
            className="grid gap-3 sm:grid-cols-4"
          >
            <input
              type="text"
              value={newFoodName}
              onChange={(e) => setNewFoodName(e.target.value)}
              placeholder="Food name"
              className="rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-sm text-white outline-none focus:border-[#D6AD55] sm:col-span-2"
              required
            />

            <input
              type="number"
              min="0.01"
              step="any"
              value={newFoodAmount}
              onChange={(e) => setNewFoodAmount(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-sm text-white outline-none focus:border-[#D6AD55]"
              required
            />

            <select
              value={newFoodUnit}
              onChange={(e) => setNewFoodUnit(e.target.value as FoodUnit)}
              className="rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-sm text-white outline-none focus:border-[#D6AD55]"
            >
              <option value="oz">Ounces</option>
              <option value="lb">Pounds</option>
              <option value="g">Grams</option>
              <option value="serving">Serving</option>
            </select>
            <div>
              <label className="mb-2 block text-sm font-medium text-[#F0E8D7]">
                Calories
              </label>
              <input
                type="number"
                min="0"
                value={newFoodCalories}
                onChange={(e) => setNewFoodCalories(e.target.value)}
                placeholder="e.g. 150"
                className="w-full rounded-xl border border-[#355580] bg-[#101B35] px-4 py-3 text-[#F0E8D7] outline-none focus:border-[#D6AD55]"
              />
            </div>

            <button
              type="submit"
              className="flex w-fit items-center justify-center gap-2 rounded-xl bg-[#D6AD55] px-5 py-3 text-sm font-semibold text-[#101B35] transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <Plus size={16} />
              Save Frequently Used Food
            </button>
          </form>
        </div>
      </section>

      {/* Add Food Form */}
      <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6">
        <div className="mb-6 flex items-center gap-3">
          <Plus className="text-[#D6AD55]" size={22} />
          <h2 className="text-lg font-semibold">Add Food Entry</h2>
        </div>

        <form onSubmit={handleAddFood} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-white/70">
              Food Name
            </label>
            <input
              type="text"
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="Enter food name..."
              className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none transition focus:border-[#D6AD55]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm text-white/70">Amount</label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-white/70">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as FoodUnit)}
                className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
              >
                <option value="oz">Ounces</option>
                <option value="lb">Pounds</option>
                <option value="g">Grams</option>
                <option value="serving">Serving</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-[#F0E8D7]">
                Calories
              </label>
              <input
                type="number"
                min="0"
                value={foodCalories}
                onChange={(e) => setFoodCalories(e.target.value)}
                placeholder="Enter calories"
                className="w-full rounded-xl border border-[#355580] bg-[#101B35] px-4 py-3 text-[#F0E8D7] outline-none focus:border-[#D6AD55]"
              />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm text-white/70">
              Entry Date
            </label>
            <input
              type="date"
              value={foodDate}
              onChange={(e) => setFoodDate(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm text-white/70">Meal</label>
            <select
              value={meal}
              onChange={(e) => setMeal(e.target.value as MealType)}
              className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
            >
              <option>Breakfast</option>
              <option>Lunch</option>
              <option>Dinner</option>
              <option>Snack</option>
            </select>
          </div>
          {editingEntryId && (
            <button
              type="button"
              onClick={() => {
                setEditingEntryId(null);
                setFoodName("");
                setAmount("1");
                setUnit("oz");
                setFoodCalories("");
                setMeal("Breakfast");
                setFoodDate(new Date().toISOString().split("T")[0]);
                setSelectedFood("");
              }}
              className="w-full rounded-xl border border-white/10 px-5 py-3 font-semibold text-white/70 transition hover:bg-white/5"
            >
              Cancel Edit
            </button>
          )}
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D6AD55] px-5 py-3 font-semibold text-[#101B35] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            {editingEntryId ? <Pencil size={18} /> : <Plus size={18} />}
            {editingEntryId ? "Save Changes" : "Add Food"}
          </button>
        </form>
      </section>

      {/* Food Entries */}
      <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-6">
        <h2 className="mb-5 text-lg font-semibold">Today's Food Entries</h2>

        {entries.length === 0 ? (
          <p className="py-8 text-center text-sm text-white/40">
            No food entries yet. Add your first entry above!
          </p>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101B35]/60 p-4"
              >
                <div>
                  <p className="font-medium">{entry.foodName}</p>
                  <p className="mt-1 text-xs text-white/50">
                    <p className="mt-1 text-xs text-white/50">
                      {entry.date} · {entry.meal} · {entry.time}
                    </p>
                  </p>
                  <p className="mt-1 text-sm text-[#D6AD55]">
                    {entry.amount} {entry.unit}
                  </p>
                  <p className="mt-1 text-sm text-white/60">
                    {entry.calories ?? 0} calories
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEditFood(entry)}
                    className="rounded-lg p-2 text-white/40 transition hover:bg-[#D6AD55]/10 hover:text-[#D6AD55]"
                    aria-label={`Edit ${entry.foodName}`}
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteFood(entry.id)}
                    className="rounded-lg p-2 text-white/40 transition hover:bg-red-500/10 hover:text-red-400"
                    aria-label={`Delete ${entry.foodName}`}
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

export default FoodLog;
