import { useState, useEffect } from "react";
import { Plus, Utensils, Trash2, X, Pencil } from "lucide-react";
import type { FoodEntry, SavedFood, FoodUnit, MealType } from "../types/food";
import { supabase } from "../lib/supabase";
const initialSavedFoods: SavedFood[] = [
  { id: "1", name: "Granola Bar", defaultAmount: 1, defaultUnit: "serving" },
  { id: "2", name: "Banana", defaultAmount: 1, defaultUnit: "serving" },
  { id: "3", name: "Chicken", defaultAmount: 4, defaultUnit: "oz" },
  { id: "4", name: "Rice", defaultAmount: 6, defaultUnit: "oz" },
];
interface FoodLogProps {
  familyId: string;
  isDemo: boolean;
  demoEntries: FoodEntry[];
  setDemoEntries: React.Dispatch<React.SetStateAction<FoodEntry[]>>;
}
function FoodLog({
  familyId,
  isDemo,
  setDemoEntries,
}: FoodLogProps) {
  const [savedFoods, setSavedFoods] = useState<SavedFood[]>(() => {
    const saved = localStorage.getItem("matfuel-saved-foods");

    return saved ? JSON.parse(saved) : initialSavedFoods;
  });

  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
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
    const loadSavedFoods = async () => {
      setDataLoading(true);
      setDataError("");

      const { data, error } = await supabase
        .from("saved_foods")
        .select("*")
        .eq("family_id", familyId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Error loading saved foods:", error);
        setDataError("Couldn't load shared saved foods.");
        setDataLoading(false);
        return;
      }

      if (data) {
        const sharedFoods: SavedFood[] = data.map((food) => ({
          id: food.id,
          name: food.name,
          defaultAmount: Number(food.default_amount),
          defaultUnit: food.default_unit as FoodUnit,
          calories: Number(food.calories ?? 0),
        }));

        setSavedFoods(sharedFoods);
      }

      setDataLoading(false);
    };

    loadSavedFoods();
  }, [familyId]);

  useEffect(() => {
  const loadFoodEntries = async () => {
    const { data, error } = await supabase
      .from("food_entries")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading food entries:", error);
      setDataError("Couldn't load shared food entries.");
      return;
    }

    const sharedEntries: FoodEntry[] = (data ?? []).map((entry) => ({
      id: entry.id,
      foodName: entry.food_name,
      amount: Number(entry.amount),
      unit: entry.unit as FoodUnit,
      meal: entry.meal as MealType,
      date: new Date(`${entry.entry_date}T12:00:00`).toLocaleDateString(),
      time: entry.entry_time,
      notes: entry.notes ?? "",
      calories: Number(entry.calories ?? 0),
      createdBy: entry.created_by_label || "Family",
    }));

    setEntries(sharedEntries);
  };

    if (isDemo) return;

  loadFoodEntries();
}, [familyId, isDemo]);

  const handleSelectFood = (food: SavedFood) => {
    setFoodName(food.name);
    setAmount(String(food.defaultAmount));
    setUnit(food.defaultUnit);
    setFoodCalories(String(food.calories ?? ""));
    setSelectedFood(food.id);
  };
  
  const handleAddSavedFood = async () => {
  if (!newFoodName.trim() || Number(newFoodAmount) <= 0) return;

  if (isDemo) {
    const newFood: SavedFood = {
      id: Date.now().toString(),
      name: newFoodName.trim(),
      defaultAmount: Number(newFoodAmount),
      defaultUnit: newFoodUnit,
      calories: Number(newFoodCalories) || 0,
    };

    setSavedFoods((current) => [...current, newFood]);
    setDataError("");
    setNewFoodName("");
    setNewFoodAmount("1");
    setNewFoodUnit("oz");
    setNewFoodCalories("");
    return;
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    setDataError("Please sign in again to save this food.");
    return;
  }

  const { data, error } = await supabase
    .from("saved_foods")
    .insert({
      created_by: user.id,
      family_id: familyId,
      name: newFoodName.trim(),
      default_amount: Number(newFoodAmount),
      default_unit: newFoodUnit,
      calories: Number(newFoodCalories) || 0,
    })
    .select()
    .single();

  if (error || !data) {
    console.error("Error saving food:", error);
    setDataError("Couldn't save this food. Please try again.");
    return;
  }

  const newFood: SavedFood = {
    id: data.id,
    name: data.name,
    defaultAmount: Number(data.default_amount),
    defaultUnit: data.default_unit as FoodUnit,
    calories: Number(data.calories ?? 0),
  };

  setSavedFoods((current) => [...current, newFood]);
  setDataError("");
  setNewFoodName("");
  setNewFoodAmount("1");
  setNewFoodUnit("oz");
  setNewFoodCalories("");
};

 const handleAddFood = async (event: React.FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  if (!foodName.trim() || Number(amount) <= 0) return;

  const now = new Date();

  const entryTime = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

if (isDemo) {
  const demoEntry: FoodEntry = {
    id: editingEntryId || Date.now().toString(),
    foodName: foodName.trim(),
    amount: Number(amount),
    unit,
    meal,
    date: new Date(`${foodDate}T12:00:00`).toLocaleDateString(),
    time: entryTime,
    calories: Number(foodCalories) || 0,
    createdBy: "Demo",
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
  setFoodName("");
  setAmount("1");
  setUnit("oz");
  setSelectedFood("");
  setFoodCalories("");
  setFoodDate(new Date().toISOString().split("T")[0]);
  setEditingEntryId(null);
  return;
}

  const { data: { user }, error: userError } = await supabase.auth.getUser();

if (userError || !user) {
  setDataError("Please sign in again to save this food entry.");
  return;
}
  const entryData = {
    family_id: familyId,
    created_by: user.id,
    food_name: foodName.trim(),
    amount: Number(amount),
    unit,
    meal,
    entry_date: foodDate,
    entry_time: entryTime,
    calories: Number(foodCalories) || 0,
    created_by_label: "Family",
  };

  let data;
  let error;

  if (editingEntryId) {
    const result = await supabase
      .from("food_entries")
      .update(entryData)
      .eq("id", editingEntryId)
      .eq("family_id", familyId)
      .select()
      .single();

    data = result.data;
    error = result.error;
  } else {
    const result = await supabase
      .from("food_entries")
      .insert(entryData)
      .select()
      .single();

    data = result.data;
    error = result.error;
  }

  if (error || !data) {
    console.error("Error saving food entry:", error);
    setDataError("Couldn't save your food entry. Please try again.");
    return;
  }

  const savedEntry: FoodEntry = {
  id: data.id,
  foodName: data.food_name,
  amount: Number(data.amount),
  unit: data.unit as FoodUnit,
  meal: data.meal as MealType,
  date: new Date(`${data.entry_date}T12:00:00`).toLocaleDateString(),
  time: data.entry_time,
  notes: data.notes ?? "",
  calories: Number(data.calories ?? 0),
  createdBy: data.created_by_label || "Family",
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
  const handleDeleteFood = async (id: string) => {
     if (isDemo) {
  setDemoEntries((current) => current.filter((entry) => entry.id !== id));
  setEntries((current) => current.filter((entry) => entry.id !== id));
  setDataError("");
  return;
}
  const { error } = await supabase
    .from("food_entries")
    .delete()
    .eq("id", id)
    .eq("family_id", familyId);

  if (error) {
    console.error("Error deleting food entry:", error);
    setDataError("Couldn't delete this food entry. Please try again.");
    return;
  }

  setEntries((current) => current.filter((entry) => entry.id !== id));
  setDataError("");
};

const today = new Date().toLocaleDateString();

const todayEntries = entries.filter(
  (entry) => entry.date === today,
);

const totalCalories = todayEntries.reduce(
  (total, entry) => total + (entry.calories ?? 0),
  0,
);
  return (
    <div className="space-y-8">
        {dataLoading && (
  <p className="mb-4 text-center text-sm text-white/50">
    Loading your family's food data...
  </p>
)}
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
          {dataError && (
            <p className="mt-2 text-sm text-red-400">{dataError}</p>
          )}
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
                onClick={async () => {
                  const { error } = await supabase
                    .from("saved_foods")
                    .delete()
                    .eq("id", food.id)
                    .eq("family_id", familyId);

                  if (error) {
                    console.error("Error deleting saved food:", error);
                    setDataError(
                      "Couldn't delete this food. Please try again.",
                    );
                    return;
                  }

                  setSavedFoods((current) =>
                    current.filter((item) => item.id !== food.id),
                  );
                  setDataError("");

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
              className="block w-full min-w-0 max-w-full box-border rounded-xl border border-white/10 bg-[#101B35] px-2 py-3 text-white outline-none focus:border-[#D6AD55]"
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
