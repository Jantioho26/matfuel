import { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Sunrise,
  Sun,
  Moon,
  Apple,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import type { FoodEntry, FoodUnit, MealType } from "../types/food";
import { supabase } from "../lib/supabase";
import type { CatalogFood } from "../types/foodCatalog";
import { demoFoodCatalog } from "../data/demoFoodCatalog";

interface FoodLogProps {
  familyId: string;
  isDemo: boolean;
  demoEntries: FoodEntry[];
  setDemoEntries: React.Dispatch<React.SetStateAction<FoodEntry[]>>;
}
function FoodLog({ familyId, isDemo, setDemoEntries }: FoodLogProps) {
  const [dataError, setDataError] = useState("");
  const [dataMessage, setDataMessage] = useState("");
  const [foodName, setFoodName] = useState("");
  const [amount, setAmount] = useState("1");
  const [unit, setUnit] = useState<FoodUnit>("oz");
  const [foodCalories, setFoodCalories] = useState("");
  const [meal, setMeal] = useState<MealType>("Breakfast");
  const [isAddFoodOpen, setIsAddFoodOpen] = useState(false);
  const [saveToFoodDatabase, setSaveToFoodDatabase] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  });
  const [expandedMeals, setExpandedMeals] = useState<Record<MealType, boolean>>(
    {
      Breakfast: false,
      Lunch: false,
      Dinner: false,
      Snack: false,
    },
  );
  const [entries, setEntries] = useState<FoodEntry[]>(() => {
    const saved = localStorage.getItem("matfuel-food-entries");

    return saved ? JSON.parse(saved) : [];
  });
  const [foodDate, setFoodDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [selectedFood, setSelectedFood] = useState("");
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [catalogFoods, setCatalogFoods] = useState<CatalogFood[]>(() => {
  if (!isDemo) return [];

  try {
    const savedCatalog = sessionStorage.getItem("matfuel-demo-catalog");

    if (savedCatalog) {
      const parsedCatalog = JSON.parse(savedCatalog);

      if (Array.isArray(parsedCatalog)) {
        return parsedCatalog as CatalogFood[];
      }
    }
  } catch (error) {
    console.error("Error loading demo catalog:", error);
  }

  return [...demoFoodCatalog].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
});
  const [foodSearch, setFoodSearch] = useState("");
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  useEffect(() => {
  if (!isDemo) return;

  try {
    sessionStorage.setItem(
      "matfuel-demo-catalog",
      JSON.stringify(catalogFoods),
    );
  } catch (error) {
    console.error("Error saving demo catalog:", error);
  }
}, [catalogFoods, isDemo]);

  useEffect(() => {
    if (isDemo) return;

    const loadCatalogFoods = async () => {
      setCatalogLoading(true);
      setCatalogError("");

      const [catalogResult, familyResult] = await Promise.all([
        supabase
          .from("food_catalog")
          .select("*")
          .order("name", { ascending: true }),

        supabase
          .from("family_foods")
          .select("*")
          .eq("family_id", familyId)
          .order("name", { ascending: true }),
      ]);

      if (catalogResult.error || familyResult.error) {
        console.error(
          "Error loading food databases:",
          catalogResult.error,
          familyResult.error,
        );

        setCatalogError("Couldn't load the food database.");
        setCatalogLoading(false);
        return;
      }

      const combinedFoods = [
        ...(catalogResult.data ?? []),
        ...(familyResult.data ?? []),
      ].sort((a, b) => a.name.localeCompare(b.name));

      setCatalogFoods(combinedFoods);
      setCatalogLoading(false);
    };

    loadCatalogFoods();
  }, [isDemo, familyId]);
  const filteredCatalogFoods = catalogFoods.filter((food) => {
    const search = foodSearch.trim().toLowerCase();

    return (
      food.name.toLowerCase().includes(search) ||
      (food.category ?? "").toLowerCase().includes(search) ||
      (food.brand ?? "").toLowerCase().includes(search)
    );
  });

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
        calories: entry.calories == null ? null : Number(entry.calories),
        createdBy: entry.created_by_label || "Family",
      }));

      setEntries(sharedEntries);
    };

    if (isDemo) return;

    loadFoodEntries();
  }, [familyId, isDemo]);

  const calculateCalories = (
    food: CatalogFood,
    newAmount: string,
    newUnit: FoodUnit,
  ) => {
    const quantity = Number(newAmount);

    if (food.calories === null || !Number.isFinite(quantity) || quantity <= 0) {
      return "";
    }

    if (newUnit === "serving") {
      return String(
        Math.round((quantity / (food.serving_amount ?? 1)) * food.calories),
      );
    }

    if (!food.serving_weight_oz) {
      return "";
    }

    let weightInOz = quantity;

    if (newUnit === "lb") {
      weightInOz = quantity * 16;
    }

    if (newUnit === "g") {
      weightInOz = quantity / 28.3495;
    }

    return String(
      Math.round((weightInOz / food.serving_weight_oz) * food.calories),
    );
  };
  const handleSelectCatalogFood = (food: CatalogFood) => {
    setFoodName(food.name);
    setSelectedFood(food.id);

    if (food.serving_weight_oz !== null) {
      setAmount(String(food.serving_weight_oz));
      setUnit("oz");
    } else {
      setAmount(String(food.serving_amount ?? 1));
      setUnit("serving");
    }

    setFoodCalories(food.calories !== null ? String(food.calories) : "");

    setFoodSearch("");
    setDataError("");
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
        calories: foodCalories.trim() === "" ? null : Number(foodCalories),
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

let customFoodMessage = "";

if (saveToFoodDatabase && !selectedFood && !editingEntryId) {
  const alreadyExists = catalogFoods.some(
    (food) =>
      food.name.trim().toLowerCase() ===
      foodName.trim().toLowerCase(),
  );

  if (alreadyExists) {
    customFoodMessage =
      "Your meal was saved! This food is already in your food database.";
  } else {
    const quantity = Number(amount);

    const servingWeightOz =
      unit === "oz"
        ? quantity
        : unit === "lb"
          ? quantity * 16
          : unit === "g"
            ? quantity / 28.3495
            : null;

    const customDemoFood: CatalogFood = {
      id: crypto.randomUUID(),
      name: foodName.trim(),
      category: "Custom",
      brand: null,
      serving_amount: unit === "serving" ? quantity : 1,
      serving_unit: "serving",
      calories:
        foodCalories.trim() === "" ? null : Number(foodCalories),
      serving_weight_oz: servingWeightOz,
      image_url: null,
    };

    setCatalogFoods((current) =>
      [...current, customDemoFood].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    );

    customFoodMessage =
      "Your meal was saved and added to your food database!";
  }
}

setSaveToFoodDatabase(false);
setDataMessage(customFoodMessage);
setDataError("");
setFoodName("");
      setAmount("1");
      setUnit("oz");
      setSelectedFood("");
      setFoodCalories("");
      setFoodDate(new Date().toISOString().split("T")[0]);
      setEditingEntryId(null);
      setFoodSearch("");
      setIsAddFoodOpen(false);
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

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
      calories: foodCalories.trim() === "" ? null : Number(foodCalories),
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
      calories: data.calories == null ? null : Number(data.calories),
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

    let customFoodError = "";
    let customFoodMessage = "";

    if (saveToFoodDatabase && !selectedFood && !editingEntryId) {
      const quantity = Number(amount);

      const servingWeightOz =
        unit === "oz"
          ? quantity
          : unit === "lb"
            ? quantity * 16
            : unit === "g"
              ? quantity / 28.3495
              : null;

      const { data: newCustomFood, error: customFoodSaveError } = await supabase
        .from("family_foods")
        .insert({
          family_id: familyId,
          created_by: user.id,
          name: foodName.trim(),
          category: "Custom",
          serving_amount: unit === "serving" ? quantity : 1,
          serving_unit: "serving",
          serving_weight_oz: servingWeightOz,
          calories: foodCalories.trim() === "" ? null : Number(foodCalories),
        })
        .select()
        .single();

      if (customFoodSaveError) {
        if (customFoodSaveError.code === "23505") {
          customFoodMessage =
            "Your meal was saved! This food is already in your food database.";
        } else {
          console.error("Error saving custom food:", customFoodSaveError);

          customFoodError =
            "Your meal was saved, but the food could not be added to your food database.";
        }
      } else if (newCustomFood) {
        setCatalogFoods((current) =>
          [...current, newCustomFood].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        );
      }
    }

    setSaveToFoodDatabase(false);
    setDataError(customFoodError);
    setDataMessage(customFoodMessage);
    setFoodName("");
    setAmount("1");
    setUnit("oz");
    setSelectedFood("");
    setFoodCalories("");
    setFoodDate(new Date().toISOString().split("T")[0]);
    setEditingEntryId(null);
    setFoodSearch("");
    setIsAddFoodOpen(false);
  };

  const handleEditFood = (entry: FoodEntry) => {
  setEditingEntryId(entry.id);
  setFoodName(entry.foodName);
  setAmount(String(entry.amount));
  setUnit(entry.unit);
  setFoodCalories(String(entry.calories ?? ""));
  setMeal(entry.meal);
  setFoodDate(selectedDate);
  setSelectedFood("");
  setFoodSearch("");
  setSaveToFoodDatabase(false);
  setDataError("");
  setDataMessage("");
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

  const handleChangeDate = (days: number) => {
    const nextDate = new Date(`${selectedDate}T12:00:00`);

    nextDate.setDate(nextDate.getDate() + days);

    const year = nextDate.getFullYear();
    const month = String(nextDate.getMonth() + 1).padStart(2, "0");
    const day = String(nextDate.getDate()).padStart(2, "0");

    const nextDateString = `${year}-${month}-${day}`;

    const now = new Date();
    const todayString = `${now.getFullYear()}-${String(
      now.getMonth() + 1,
    ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    if (nextDateString > todayString) return;

    setSelectedDate(nextDateString);

    setExpandedMeals({
      Breakfast: false,
      Lunch: false,
      Dinner: false,
      Snack: false,
    });
  };
  const today = new Date().toLocaleDateString();

  const selectedDay = new Date(`${selectedDate}T12:00:00`).toLocaleDateString();

  const isToday = selectedDay === today;

  const selectedDayEntries = entries.filter(
    (entry) => entry.date === selectedDay,
  );

  const mealCategories: MealType[] = ["Breakfast", "Lunch", "Dinner", "Snack"];
  const mealIcons = {
    Breakfast: Sunrise,
    Lunch: Sun,
    Dinner: Moon,
    Snack: Apple,
  };
  const totalCalories = selectedDayEntries.reduce(
    (total, entry) => total + (entry.calories ?? 0),
    0,
  );
  const hasUnknownCalories = selectedDayEntries.some(
    (entry) => entry.calories == null,
  );

  return (
    <div className="space-y-8">
      {dataError && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-400"
        >
          {dataError}
        </p>
      )}
      {dataMessage && (
        <p
          role="status"
          className="rounded-xl border border-green-400/20 bg-green-500/10 p-3 text-sm text-green-400"
        >
          {dataMessage}
        </p>
      )}
      {/* Page Heading */}
      {!isAddFoodOpen && (
        <div>
          <p className="text-sm font-medium tracking-wider text-[#D6AD55]">
            DAILY JOURNAL
          </p>
          <h1 className="mt-2 mb-3 text-3xl font-bold">Food Log</h1>
          {/* Date Navigation */}
          <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#1B3157]/60 p-3">
            <button
              type="button"
              onClick={() => handleChangeDate(-1)}
              className="rounded-lg p-2 text-[#D6AD55] transition hover:bg-[#D6AD55]/10"
              aria-label="Previous day"
            >
              <ChevronLeft size={24} />
            </button>

            <div className="flex items-center justify-center gap-3">
              <CalendarDays size={22} className="shrink-0 text-[#D6AD55]" />

              <div className="text-center">
                <p className="font-semibold text-[#F0E8D7]">
                  {isToday
                    ? "Today"
                    : new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
                        "en-US",
                        { weekday: "long" },
                      )}
                </p>

                <p className="mt-1 text-xs text-white/50">
                  {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
                    "en-US",
                    {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    },
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleChangeDate(1)}
              disabled={isToday}
              className="rounded-lg p-2 text-[#D6AD55] transition hover:bg-[#D6AD55]/10 disabled:cursor-not-allowed disabled:opacity-25"
              aria-label="Next day"
            >
              <ChevronRight size={24} />
            </button>
          </div>
          {!isToday && (
            <button
              type="button"
              onClick={() => {
                const now = new Date();

                const year = now.getFullYear();
                const month = String(now.getMonth() + 1).padStart(2, "0");
                const day = String(now.getDate()).padStart(2, "0");

                setSelectedDate(`${year}-${month}-${day}`);

                setExpandedMeals({
                  Breakfast: false,
                  Lunch: false,
                  Dinner: false,
                  Snack: false,
                });
              }}
              className="mb-4 w-full text-center text-sm font-medium text-[#D6AD55] transition hover:brightness-125"
            >
              Return to Today
            </button>
          )}
          <div className="rounded-2xl border border-[#D6AD55]/30 bg-gradient-to-r from-[#1B3157] to-[#355580] p-6">
            <p className="text-sm font-medium text-[#D6AD55]">
              {isToday ? "TODAY'S CALORIES" : "DAILY CALORIES"}
            </p>

            <p className="mt-2 text-4xl font-bold text-[#F0E8D7]">
              {totalCalories.toLocaleString()}
            </p>

            <p className="mt-1 text-sm text-[#F0E8D7]/70">
              {isToday
                ? "Calories logged today"
                : "Calories logged for selected day"}
            </p>
            {hasUnknownCalories && (
              <p className="mt-2 text-xs text-[#D6AD55]">
                Total excludes foods with unknown calories.
              </p>
            )}
          </div>
          <p className="mt-2 text-sm text-white/60">
            Record meals and keep track of food entries.
          </p>
        </div>
      )}

      {isAddFoodOpen && (
        <>
          <button
            type="button"
            onClick={() => {
              setIsAddFoodOpen(false);
              setEditingEntryId(null);
              setFoodName("");
              setAmount("1");
              setUnit("oz");
              setFoodCalories("");
              setSelectedFood("");
              setFoodSearch("");
              setDataError("");
              setFoodDate(new Date().toLocaleDateString("en-CA"));
            }}
            className="flex items-center gap-2 text-sm font-medium text-[#D6AD55] transition hover:brightness-125"
          >
            <ArrowLeft size={20} />
            Back to Food Log
          </button>

          <h2 className="text-xl font-semibold text-[#F0E8D7]">
            {editingEntryId ? "Edit Food" : `Add Food · ${meal}`}
          </h2>
          {/* Food Catalog Search */}
          <section className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-4 md:p-6">
            <h2 className="text-lg font-semibold text-[#F0E8D7]">
              Search Foods
            </h2>

            <p className="mt-1 text-sm text-white/60">
              Find foods and meals in your food database.
            </p>

            <input
              type="search"
              value={foodSearch}
              onChange={(event) => setFoodSearch(event.target.value)}
              placeholder="Search chicken, rice, snacks..."
              className="mt-4 w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-[#D6AD55]"
            />

            {catalogLoading && (
              <p className="mt-4 text-sm text-white/60">Loading foods...</p>
            )}

            {catalogError && (
              <p className="mt-4 text-sm text-red-400">{catalogError}</p>
            )}

            {foodSearch.trim() && !catalogLoading && !catalogError && (
              <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
                <p className="mb-3 text-xs text-white/50">
                  {filteredCatalogFoods.length} foods found
                </p>

                {filteredCatalogFoods.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => handleSelectCatalogFood(food)}
                    className="w-full rounded-xl border border-white/10 bg-[#101B35] p-3 text-left transition hover:border-[#D6AD55] hover:bg-[#355580]/40"
                  >
                    <p className="font-medium text-[#F0E8D7]">{food.name}</p>

                    <p className="mt-1 text-xs text-white/50">
                      {food.category || "Other"}
                    </p>

                    <p className="mt-2 text-sm text-[#D6AD55]">
                      {food.calories !== null
                        ? `${food.calories} calories per serving`
                        : "Calories not yet available"}
                    </p>

                    {food.serving_weight_oz !== null && (
                      <p className="mt-1 text-xs text-white/60">
                        Serving weight: {food.serving_weight_oz} oz
                      </p>
                    )}
                  </button>
                ))}

                {filteredCatalogFoods.length === 0 && (
                  <p className="py-4 text-center text-sm text-white/50">
                    No matching foods found.
                  </p>
                )}
              </div>
            )}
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
                  onChange={(e) => {
                    setFoodName(e.target.value);
                    setSelectedFood("");
                    setFoodCalories("");
                  }}
                  placeholder="Enter food name..."
                  className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none transition focus:border-[#D6AD55]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm text-white/70">
                    Amount
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={amount}
                    onChange={(e) => {
                      const newAmount = e.target.value;
                      setAmount(newAmount);

                      const food = catalogFoods.find(
                        (item) => item.id === selectedFood,
                      );

                      if (food) {
                        setFoodCalories(
                          calculateCalories(food, newAmount, unit),
                        );
                      }
                    }}
                    className="w-full rounded-xl border border-white/10 bg-[#101B35] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-white/70">
                    Unit
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => {
                      const newUnit = e.target.value as FoodUnit;
                      setUnit(newUnit);

                      const food = catalogFoods.find(
                        (item) => item.id === selectedFood,
                      );

                      if (food) {
                        setFoodCalories(
                          calculateCalories(food, amount, newUnit),
                        );
                      }
                    }}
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
              {!selectedFood && !editingEntryId && (
                <div className="rounded-xl border border-[#D6AD55]/20 bg-[#101B35]/60 p-4">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={saveToFoodDatabase}
                      onChange={(event) =>
                        setSaveToFoodDatabase(event.target.checked)
                      }
                      className="mt-1 h-5 w-5 shrink-0 accent-[#D6AD55]"
                    />

                    <div>
                      <p className="font-medium text-[#D6AD55]">
                        Save to My Food Database
                      </p>

                      <p className="mt-1 text-sm text-white/50">
                        Make this food available in future searches for your
                        entire family.
                      </p>
                    </div>
                  </label>
                </div>
              )}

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
                    setFoodSearch("");
                    setDataError("");
                    setIsAddFoodOpen(false);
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
        </>
      )}

      {/* Meal Cards */}
      {!isAddFoodOpen && (
        <section className="space-y-4">
          {mealCategories.map((mealCategory) => {
            const MealIcon = mealIcons[mealCategory];

            const mealEntries = selectedDayEntries.filter(
              (entry) => entry.meal === mealCategory,
            );

            const mealCalories = mealEntries.reduce(
              (total, entry) => total + (entry.calories ?? 0),
              0,
            );

            const mealHasUnknownCalories = mealEntries.some(
              (entry) => entry.calories == null,
            );

            return (
              <div
                key={mealCategory}
                className="rounded-2xl border border-white/10 bg-[#1B3157]/60 p-4 md:p-6"
              >
                {/* Meal Heading */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MealIcon size={26} className="text-[#D6AD55]" />

                    <h2 className="text-lg font-semibold text-[#F0E8D7]">
                      {mealCategory}
                    </h2>
                  </div>

                  <span className="text-sm font-medium text-[#D6AD55]">
                    {mealCalories.toLocaleString()} cal
                  </span>
                </div>

                {mealHasUnknownCalories && (
                  <p className="mt-2 text-xs text-[#D6AD55]">
                    Total excludes foods with unknown calories.
                  </p>
                )}

                {/* Foods in this meal */}
                <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                  {mealEntries.length === 0 ? (
                    <p className="py-3 text-center text-sm text-white/40">
                      No foods logged yet.
                    </p>
                  ) : (
                    (expandedMeals[mealCategory]
                      ? mealEntries
                      : mealEntries.slice(0, 2)
                    ).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#101B35]/60 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-medium text-[#F0E8D7]">
                            {entry.foodName}
                          </p>

                          <p className="mt-1 text-xs text-white/50">
                            {entry.amount} {entry.unit}
                          </p>

                          <p className="mt-1 text-sm text-[#D6AD55]">
                            {entry.calories == null
                              ? "Calories unknown"
                              : `${entry.calories} calories`}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              handleEditFood(entry);
                              setIsAddFoodOpen(true);
                            }}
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
                    ))
                  )}
                </div>
                {mealEntries.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMeals((current) => ({
                        ...current,
                        [mealCategory]: !current[mealCategory],
                      }))
                    }
                    aria-expanded={expandedMeals[mealCategory]}
                    className="mt-3 flex w-full items-center justify-center gap-2 py-2 text-sm font-medium text-[#D6AD55] transition hover:brightness-125"
                  >
                    {expandedMeals[mealCategory]
                      ? "Show less ↑"
                      : `View all ${mealEntries.length} foods ↓`}
                  </button>
                )}
                {/* Add Food Button */}
                <button
                  type="button"
                  onClick={() => {
                    setMeal(mealCategory);
                    setFoodDate(selectedDate);
                    setDataError("");
                    setDataMessage("");
                    setSaveToFoodDatabase(false);
                    setIsAddFoodOpen(true);
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#D6AD55]/60 px-4 py-3 font-medium text-[#D6AD55] transition hover:bg-[#D6AD55]/10"
                >
                  <Plus size={18} />
                  Add Food
                </button>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

export default FoodLog;
