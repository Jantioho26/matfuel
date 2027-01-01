import {
  Utensils,
  Droplets,
  ClipboardList,
  LayoutDashboard,
  History,
} from "lucide-react";
import FoodLog from "./pages/FoodLog";
import Hydration from "./pages/Hydration";
import DailyLog from "./pages/DailyLog";
import HistoryPage from "./pages/History";
import type { FoodEntry } from "./types/food";
import { useEffect, useRef, useState } from "react";
import type { WaterEntry } from "./pages/Hydration";
import type { DailyEntry } from "./pages/DailyLog";
import Auth from "./pages/Auth";
import { supabase } from "./lib/supabase";
import type { Session } from "@supabase/supabase-js";
import ProfileSetup from "./pages/ProfileSetup";
import FamilySetup from "./pages/FamilySetup";
import * as XLSX from "xlsx";

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [familyRole, setFamilyRole] = useState<string | null>(null);
  const [familyMembers, setFamilyMembers] = useState<
    {
      user_id: string;
      full_name: string;
      email: string;
      role: string;
    }[]
  >([]);
  const [familyLoading, setFamilyLoading] = useState(true);
  const [exportRange, setExportRange] = useState("all");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteSending, setInviteSending] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteError, setInviteError] = useState("");
  const inviteHandled = useRef(false);

  const loadFamilyMembers = async () => {
    const { data, error } = await supabase.rpc("get_family_members");

    if (error) {
      console.error("Error loading family members:", error);
      return;
    }

    setFamilyMembers(data ?? []);
  };
  useEffect(() => {
    const loadFamily = async () => {
      if (!session) {
        setFamilyId(null);
        setFamilyRole(null);
        setFamilyLoading(false);
        return;
      }

      setFamilyLoading(true);

      // Check whether this person arrived through an invitation link.
      const inviteToken = new URLSearchParams(window.location.search).get(
        "invite",
      );

      if (inviteToken && !inviteHandled.current) {
        inviteHandled.current = true;

        // Remove the token from the browser address bar.
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname,
        );

        // Accept the invitation.
        const { error: inviteAcceptError } = await supabase.functions.invoke(
          "accept-family-invitation",
          {
            body: { token: inviteToken },
          },
        );

        if (inviteAcceptError) {
          console.error("Error accepting invitation:", inviteAcceptError);

          setInviteError(inviteAcceptError.message);
          setFamilyLoading(false);
          return;
        }
      }

      // Load the person's family membership.
      const { data, error } = await supabase
        .from("family_members")
        .select("family_id, role")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("Error loading family:", error);
        setFamilyId(null);
        setFamilyRole(null);
      } else {
        setFamilyId(data?.family_id ?? null);
        setFamilyRole(data?.role ?? null);
        await loadFamilyMembers();

        // Automatically prepare sample data for the recruiter demo.
        if (
          session.user.email?.toLowerCase() ===
            "joyantioho+matfuel-demo@gmail.com" &&
          data?.family_id === "6e577f58-f81e-4a89-b3a2-9ab0e87597d4"
        ) {
          const { error: seedError } = await supabase.rpc(
            "seed_matfuel_demo_data",
          );

          if (seedError) {
            console.error("Error creating demo sample data:", seedError);
          }
        }
      }

      setFamilyLoading(false);
    };

    loadFamily();
  }, [session]);

  const [activePage, setActivePage] = useState("Dashboard");
  const demoFoodEntries: FoodEntry[] = [
    {
      id: "demo-food-1",
      foodName: "Chicken Breast",
      amount: 6,
      unit: "oz",
      meal: "Lunch",
      date: new Date().toLocaleDateString(),
      time: "12:00 PM",
      calories: 280,
      createdBy: "Demo",
    },
    {
      id: "demo-food-2",
      foodName: "White Rice",
      amount: 8,
      unit: "oz",
      meal: "Lunch",
      date: new Date().toLocaleDateString(),
      time: "12:05 PM",
      calories: 290,
      createdBy: "Demo",
    },
    {
      id: "demo-food-3",
      foodName: "Eggs",
      amount: 2,
      unit: "serving",
      meal: "Breakfast",
      date: new Date().toLocaleDateString(),
      time: "7:30 AM",
      calories: 140,
      createdBy: "Demo",
    },
    {
      id: "demo-food-4",
      foodName: "Banana",
      amount: 1,
      unit: "serving",
      meal: "Snack",
      date: new Date().toLocaleDateString(),
      time: "3:00 PM",
      calories: 105,
      createdBy: "Demo",
    },
  ];
  const demoWaterEntries: WaterEntry[] = [
    {
      id: "demo-water-1",
      amount: 16,
      date: new Date().toLocaleDateString(),
      time: "8:00 AM",
    },
    {
      id: "demo-water-2",
      amount: 20,
      date: new Date().toLocaleDateString(),
      time: "10:30 AM",
    },
    {
      id: "demo-water-3",
      amount: 16,
      date: new Date().toLocaleDateString(),
      time: "12:30 PM",
    },
  ];
  const demoDailyEntries: DailyEntry[] = [
    {
      id: "demo-daily-1",
      date: new Date().toLocaleDateString(),
      checkInTime: "7:00 AM",
      weight: "145.2",
      energy: "Good",
      sleep: "8 hours",
      notes: "Feeling good and ready for practice.",
    },
  ];
  const [foodEntries, setFoodEntries] = useState<FoodEntry[]>([]);
  const [waterEntries, setWaterEntries] = useState<WaterEntry[]>([]);
  const [dailyEntries, setDailyEntries] = useState<DailyEntry[]>([]);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setProfileName(data.session?.user.user_metadata.full_name ?? "");
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setProfileName(session?.user.user_metadata.full_name ?? "");

      if (_event === "SIGNED_OUT") {
        setFoodEntries([]);
        setWaterEntries([]);
        setDailyEntries([]);
        setFamilyId(null);
        setProfileMenuOpen(false);
        setActivePage("Dashboard");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (
      !isDemo &&
      session &&
      familyId &&
      (activePage === "Dashboard" || activePage === "History")
    ) {
      const loadFoodEntries = async () => {
        const { data, error } = await supabase
          .from("food_entries")
          .select("*")
          .eq("family_id", familyId)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("Error loading dashboard food entries:", error);
          return;
        }

        const sharedEntries: FoodEntry[] = (data ?? []).map((entry) => ({
          id: entry.id,
          foodName: entry.food_name,
          amount: Number(entry.amount),
          unit: entry.unit,
          meal: entry.meal,
          date: new Date(`${entry.entry_date}T12:00:00`).toLocaleDateString(),
          time: entry.entry_time,
          notes: entry.notes ?? "",
          calories: entry.calories == null ? null : Number(entry.calories),
          createdBy: entry.created_by_label || "Family",
        }));

        if (!cancelled) {
          setFoodEntries(sharedEntries);
        }
      };
      const loadWaterEntries = async () => {
        const { data, error } = await supabase
          .from("water_entries")
          .select("*")
          .eq("family_id", familyId)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("Error loading dashboard water entries:", error);
          return;
        }

        const sharedEntries: WaterEntry[] = (data ?? []).map((entry) => ({
          id: entry.id,
          amount: Number(entry.amount),
          date: new Date(`${entry.entry_date}T12:00:00`).toLocaleDateString(),
          time: entry.entry_time,
        }));

        if (!cancelled) {
          setWaterEntries(sharedEntries);
        }
      };

      const loadDailyEntries = async () => {
        const { data, error } = await supabase
          .from("daily_entries")
          .select("*")
          .eq("family_id", familyId)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("Error loading dashboard daily entries:", error);
          return;
        }

        const sharedEntries: DailyEntry[] = (data ?? []).map((entry) => ({
          id: entry.id,
          date: new Date(`${entry.entry_date}T12:00:00`).toLocaleDateString(),
          checkInTime: entry.check_in_time,
          weight: entry.weight ?? "",
          energy: entry.energy,
          sleep: entry.sleep,
          notes: entry.notes ?? "",
        }));

        if (!cancelled) {
          setDailyEntries(sharedEntries);
        }
      };

      loadFoodEntries();
      loadWaterEntries();
      loadDailyEntries();
    }

    return () => {
      cancelled = true;
    };
  }, [activePage, familyId, isDemo, session]);
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#101B35] text-[#D6AD55]">
        Loading MatFuel...
      </div>
    );
  }
  if (session && !isDemo && familyLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#101B35] text-[#D6AD55]">
        Loading Family Workspace...
      </div>
    );
  }

  if (!session && !isDemo) {
    return (
      <Auth
        onTryDemo={() => {
          sessionStorage.removeItem("matfuel-demo-catalog");

          setFoodEntries(demoFoodEntries);
          setWaterEntries(demoWaterEntries);
          setDailyEntries(demoDailyEntries);
          setIsDemo(true);
        }}
      />
    );
  }

  if (session && !isDemo && !session.user.user_metadata.full_name) {
    return <ProfileSetup />;
  }

  if (inviteError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#101B35] px-5 text-[#F0E8D7]">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
          <h2 className="text-2xl font-bold text-[#D6AD55]">
            Invitation Error
          </h2>

          <p className="mt-4 text-sm text-white/70">{inviteError}</p>

          <button
            onClick={() => {
              sessionStorage.removeItem("matfuel-demo-catalog");

              setIsDemo(false);
              setActivePage("Dashboard");
            }}
            className="mt-6 rounded-xl bg-[#D6AD55] px-6 py-3 font-semibold text-[#101B35] transition hover:brightness-110"
          >
            Return to MatFuel
          </button>
        </div>
      </div>
    );
  }
  if (!isDemo && !familyId) {
    return (
      <FamilySetup
        onFamilyCreated={() => {
          if (!session) return;

          setFamilyLoading(true);
          supabase
            .from("family_members")
            .select("family_id")
            .eq("user_id", session.user.id)
            .single()
            .then(({ data, error }) => {
              if (error) {
                console.error("Error loading new family:", error);
                setFamilyLoading(false);
                return;
              }

              setFamilyId(data.family_id);
              setFamilyLoading(false);
            });
        }}
      />
    );
  }
  const today = new Date().toLocaleDateString();

  const todaysFoodEntries = foodEntries.filter((entry) => entry.date === today);

  const todaysCalories = todaysFoodEntries.reduce(
    (total, entry) => total + (entry.calories ?? 0),
    0,
  );
  const hasUnknownCalories = todaysFoodEntries.some(
    (entry) => entry.calories == null,
  );
  const todaysWaterEntries = waterEntries.filter(
    (entry) => entry.date === today,
  );

  const todaysWater = todaysWaterEntries.reduce(
    (total, entry) => total + entry.amount,
    0,
  );
  const latestWeightEntry = [...dailyEntries]
    .filter((entry) => entry.weight?.trim())
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  const handleExportExcel = () => {
    const normalizeDate = (date: string) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return date;
      }

      const parsedDate = new Date(date);

      const year = parsedDate.getFullYear();
      const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
      const day = String(parsedDate.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    };
    const allDates = Array.from(
      new Set([
        ...foodEntries.map((entry) => normalizeDate(entry.date)),
        ...waterEntries.map((entry) => normalizeDate(entry.date)),
        ...dailyEntries.map((entry) => normalizeDate(entry.date)),
      ]),
    );

    if (allDates.length === 0) {
      alert("There is no data to export yet.");
      return;
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const cutoffDate = new Date();
    cutoffDate.setHours(0, 0, 0, 0);

    if (exportRange === "7") {
      cutoffDate.setDate(cutoffDate.getDate() - 6);
    } else if (exportRange === "30") {
      cutoffDate.setDate(cutoffDate.getDate() - 29);
    }

    const filteredDates = allDates.filter((date) => {
      if (exportRange === "all") return true;

      const entryDate = new Date(`${date}T12:00:00`);

      return entryDate >= cutoffDate && entryDate <= today;
    });

    const sortedDates = filteredDates.sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime(),
    );
    const exportData = sortedDates.map((date) => {
      const foods = foodEntries.filter(
        (entry) => normalizeDate(entry.date) === date,
      );

      const waters = waterEntries.filter(
        (entry) => normalizeDate(entry.date) === date,
      );

      const checkIns = dailyEntries.filter(
        (entry) => normalizeDate(entry.date) === date,
      );

      const calories = foods.reduce(
        (total, entry) => total + (entry.calories ?? 0),
        0,
      );

      const waterTotal = waters.reduce(
        (total, entry) => total + entry.amount,
        0,
      );

      const weightEntries = checkIns.filter((entry) => entry.weight?.trim());

      return {
        Date: date,
        "Weight Check-Ins (lbs)": weightEntries
          .map((entry) => `${entry.checkInTime}: ${entry.weight}`)
          .join("; "),
        "Total Calories": calories,
        "Calorie Data Complete":
          foods.length === 0
            ? "No food entries"
            : foods.some((entry) => entry.calories == null)
              ? "No"
              : "Yes",
        "Water (oz)": waterTotal,
        Energy: checkIns.map((entry) => entry.energy).join(", "),
        Sleep: checkIns.map((entry) => entry.sleep).join(", "),
        "Food Details": foods
          .map(
            (entry) =>
              `${entry.meal}: ${entry.foodName} (${entry.amount} ${entry.unit})`,
          )
          .join("; "),
        Notes: checkIns
          .map((entry) => entry.notes)
          .filter(Boolean)
          .join("; "),
      };
    });

    const checkInExportData = sortedDates.flatMap((date) =>
      dailyEntries
        .filter((entry) => normalizeDate(entry.date) === date)
        .map((entry) => ({
          Date: date,
          "Check-In": entry.checkInTime,
          "Weight (lbs)": entry.weight?.trim() ? Number(entry.weight) : "",
          Energy: entry.energy,
          Sleep: entry.sleep,
          Notes: entry.notes ?? "",
        })),
    );
    const foodExportData = sortedDates.flatMap((date) =>
      foodEntries
        .filter((entry) => normalizeDate(entry.date) === date)
        .map((entry) => ({
          Date: date,
          Time: entry.time,
          Meal: entry.meal,
          Food: entry.foodName,
          Amount: entry.amount,
          Unit: entry.unit,
          Calories: entry.calories ?? "",
          "Calorie Status": entry.calories == null ? "Unknown" : "Known",
          "Recorded By": entry.createdBy,
          Notes: entry.notes ?? "",
        })),
    );
    const waterExportData = sortedDates.flatMap((date) =>
      waterEntries
        .filter((entry) => normalizeDate(entry.date) === date)
        .map((entry) => ({
          Date: date,
          Time: entry.time,
          "Water (oz)": entry.amount,
        })),
    );
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    const checkInWorksheet = XLSX.utils.json_to_sheet(checkInExportData);
    const foodWorksheet = XLSX.utils.json_to_sheet(foodExportData);
    const waterWorksheet = XLSX.utils.json_to_sheet(waterExportData);

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Daily Summary");
    XLSX.utils.book_append_sheet(workbook, foodWorksheet, "Food Log");
    XLSX.utils.book_append_sheet(workbook, waterWorksheet, "Hydration Log");

    XLSX.utils.book_append_sheet(workbook, checkInWorksheet, "Daily Check-Ins");
    XLSX.writeFile(workbook, "MatFuel-Data.xlsx");
  };

  const handleSaveProfile = async () => {
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: profileName.trim(),
      },
    });

    if (error) {
      alert(error.message);
      return;
    }

    setProfileSaved(true);
  };
  const handleSendInvitation = async () => {
    if (!inviteEmail.trim()) {
      setInviteMessage("Please enter an email address.");
      return;
    }

    setInviteSending(true);
    setInviteMessage("");

    const { data, error } = await supabase.functions.invoke(
      "send-family-invitation",
      {
        body: {
          email: inviteEmail.trim().toLowerCase(),
        },
      },
    );

    if (error) {
      setInviteMessage(error.message || "Could not send the invitation.");
      setInviteSending(false);
      return;
    }

    if (data?.error) {
      setInviteMessage(data.error);
      setInviteSending(false);
      return;
    }

    setInviteMessage("Invitation sent successfully!");
    setInviteEmail("");
    setInviteSending(false);
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#355580] via-[#1B3157] to-[#101B35] text-[#F0E8D7]">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 flex-col border-r border-white/10 bg-[#101B35]/70 p-6 md:flex">
          <div className="mb-12">
            <h1 className="text-3xl font-bold tracking-wide">
              Mat<span className="text-[#D6AD55]">Fuel</span>
            </h1>
            <p className="mt-1 text-xs tracking-widest text-white/50">
              ATHLETE TRACKER
            </p>
          </div>

          <nav className="space-y-3">
            <button
              onClick={() => setActivePage("Dashboard")}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 transition ${
                activePage === "Dashboard"
                  ? "bg-[#D6AD55]/15 text-[#D6AD55]"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              <LayoutDashboard size={20} />
              Dashboard
            </button>

            <button
              onClick={() => setActivePage("Food Log")}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 transition ${
                activePage === "Food Log"
                  ? "bg-[#D6AD55]/15 text-[#D6AD55]"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Utensils size={20} />
              Food Log
            </button>

            <button
              onClick={() => setActivePage("Hydration")}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 transition ${
                activePage === "Hydration"
                  ? "bg-[#D6AD55]/15 text-[#D6AD55]"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Droplets size={20} />
              Hydration
            </button>

            <button
              onClick={() => setActivePage("Daily Log")}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 transition ${
                activePage === "Daily Log"
                  ? "bg-[#D6AD55]/15 text-[#D6AD55]"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              <ClipboardList size={20} />
              Daily Log
            </button>

            <button
              onClick={() => setActivePage("History")}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 transition ${
                activePage === "History"
                  ? "bg-[#D6AD55]/15 text-[#D6AD55]"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              <History size={20} />
              History
            </button>
          </nav>

          <div className="mt-auto border-t border-white/10 pt-5">
            <p className="text-xs text-white/40">FAMILY WORKSPACE</p>
            <p className="mt-2 text-sm text-white/80">Shared Athlete Profile</p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 overflow-x-hidden p-4 pb-28 sm:p-5 md:p-10">
          {/* Header */}
          <header className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-[#D6AD55]">
                {new Date()
                  .toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })
                  .toUpperCase()}
              </h2>
              <p className="mt-1 text-sm text-white/50">
                Family Athlete Tracker
              </p>
            </div>

            <div className="relative">
              {isDemo ? (
                <div className="flex items-center gap-3">
                  <span className="rounded-xl border border-[#D6AD55]/40 px-4 py-2 text-sm font-semibold text-[#D6AD55]">
                    Demo Mode
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.removeItem("matfuel-demo-catalog");
                      setFoodEntries([]);
                      setWaterEntries([]);
                      setDailyEntries([]);
                      setIsDemo(false);
                      setActivePage("Dashboard");
                    }}
                    className="rounded-xl bg-[#D6AD55] px-4 py-2 text-sm font-semibold text-[#101B35]"
                  >
                    Exit Demo
                  </button>
                </div>
              ) : session ? (
                <>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                    className="flex items-center gap-3 rounded-xl px-2 py-1 transition hover:bg-white/5"
                  >
                    <span className="hidden text-sm font-medium text-white/80 sm:block">
                      {session.user.user_metadata.full_name}
                    </span>

                    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D6AD55]/30 bg-[#1B3157] font-semibold text-[#D6AD55]">
                      {session.user.user_metadata.full_name
                        ?.charAt(0)
                        .toUpperCase()}
                    </div>
                  </button>

                  {profileMenuOpen && (
                    <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-white/10 bg-[#101B35] p-2 shadow-xl">
                      <div className="border-b border-white/10 px-3 py-2">
                        <p className="text-sm font-semibold text-white">
                          {session.user.user_metadata.full_name}
                        </p>
                        <p className="mt-1 text-xs text-white/50">
                          {session.user.email}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActivePage("Profile");
                          setProfileMenuOpen(false);
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-sm text-white/80 transition hover:bg-white/5"
                      >
                        My Profile
                      </button>

                      <div className="my-2 border-t border-white/10" />

                      <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-white/40">
                        Export Your Data
                      </p>

                      <select
                        value={exportRange}
                        onChange={(e) => setExportRange(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#0B1730] px-3 py-2 text-sm text-white outline-none focus:border-[#D6AD55]"
                      >
                        <option value="today">Today</option>
                        <option value="7">Last 7 Days</option>
                        <option value="30">Last 30 Days</option>
                        <option value="all">All History</option>
                      </select>

                      <button
                        type="button"
                        onClick={handleExportExcel}
                        className="mt-2 w-full rounded-xl border border-[#D6AD55]/30 bg-[#D6AD55]/10 px-4 py-2 text-sm font-semibold text-[#D6AD55] transition hover:bg-[#D6AD55]/20"
                      >
                        Export to Excel
                      </button>

                      <div className="my-2 border-t border-white/10" />

                      <button
                        type="button"
                        onClick={async () => {
                          const { error } = await supabase.auth.signOut();

                          if (error) {
                            console.error("Error signing out:", error);
                            return;
                          }

                          setFoodEntries([]);
                          setWaterEntries([]);
                          setDailyEntries([]);
                          setFamilyId(null);
                          setProfileMenuOpen(false);
                          setActivePage("Dashboard");
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-400 transition hover:bg-red-500/10"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </header>

          {activePage === "Dashboard" ? (
            <>
              {/* Welcome */}
              <section className="mt-12">
                <p className="text-sm font-medium text-[#D6AD55]">
                  YOUR DAILY JOURNAL
                </p>
                <p className="mt-1 text-3xl md:text-4xl font-semibold text-white">
                  Welcome, {profileName || "there"}!
                </p>
                <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">
                  Keep your daily food, hydration, and activity records
                  organized in one place.
                </p>
              </section>

              {/* Dashboard Cards */}
              <section className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  onClick={() => setActivePage("Food Log")}
                  className="group relative w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#355580]/80 to-[#1B3157]/80 p-6 text-left shadow-lg shadow-black/10 transition duration-200 hover:-translate-y-1 hover:border-[#D6AD55]/40"
                >
                  <p className="text-sm text-white/60">Food Journal</p>
                  <h3 className="mt-4 text-2xl font-semibold">Food Log</h3>
                  <Utensils className="mb-4 text-[#D6AD55]" size={28} />
                  <p className="mt-2 text-sm text-white/50">
                    Record meals and saved foods.
                  </p>

                  {/* Food details reveal */}
                  <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-br from-[#355580] to-[#1B3157] p-6 opacity-100 transition duration-300 md:pointer-events-none md:opacity-0 md:group-hover:opacity-100">
                    <p className="text-sm font-semibold tracking-wider text-[#D6AD55]">
                      TODAY'S FOOD
                    </p>

                    <h3 className="mt-2 text-3xl font-bold">
                      {todaysCalories.toLocaleString()} calories
                    </h3>
                    {hasUnknownCalories && (
                      <p className="mt-2 text-xs text-[#D6AD55]">
                        Total excludes foods with unknown calories.
                      </p>
                    )}
                    {todaysFoodEntries.length > 3 && (
                      <p className="mt-2 text-xs text-white/50">
                        +{todaysFoodEntries.length - 3} more entries
                      </p>
                    )}
                  </div>
                </button>

                <button
                  onClick={() => setActivePage("Hydration")}
                  className="group relative w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#355580]/80 to-[#1B3157]/80 p-6 text-left shadow-lg shadow-black/10 transition duration-200 hover:-translate-y-1 hover:border-[#D6AD55]/40"
                >
                  <p className="text-sm text-white/60">Hydration</p>
                  <h3 className="mt-4 text-2xl font-semibold">Water Log</h3>
                  <Droplets className="mb-4 text-[#D6AD55]" size={28} />
                  <p className="mt-2 text-sm text-white/50">
                    Record daily water intake.
                  </p>

                  {/* Water details reveal */}
                  <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-br from-[#355580] to-[#1B3157] p-6 opacity-100 transition duration-300 md:pointer-events-none md:opacity-0 md:group-hover:opacity-100">
                    <p className="text-sm font-semibold tracking-wider text-[#D6AD55]">
                      TODAY'S HYDRATION
                    </p>

                    <h3 className="mt-2 text-3xl font-bold">
                      {todaysWater.toLocaleString()} oz
                    </h3>
                  </div>
                </button>

                <button
                  onClick={() => setActivePage("Daily Log")}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#355580]/80 to-[#1B3157]/80 p-6 text-left shadow-lg shadow-black/10 transition duration-200 hover:-translate-y-1 hover:border-[#D6AD55]/40"
                >
                  <p className="text-sm text-white/60">Daily Records</p>
                  <h3 className="mt-4 text-2xl font-semibold">Weight</h3>
                  <ClipboardList className="mb-4 text-[#D6AD55]" size={28} />
                  <p className="mt-2 text-sm text-white/50">
                    Review recorded weight check-ins.
                  </p>

                  <div className="absolute inset-0 flex flex-col justify-center bg-[#1B3157]/95 p-6 opacity-100 transition duration-200 md:pointer-events-none md:opacity-0 md:group-hover:opacity-100">
                    <p className="text-sm font-medium tracking-wider text-[#D6AD55]">
                      LATEST WEIGHT
                    </p>
                    <h3 className="mt-3 text-3xl font-bold text-white">
                      {latestWeightEntry
                        ? `${latestWeightEntry.weight} lbs`
                        : "No weight recorded"}
                    </h3>
                  </div>
                </button>
              </section>
            </>
          ) : activePage === "Food Log" ? (
            <section className="mt-10">
              <FoodLog
                familyId={familyId ?? ""}
                isDemo={isDemo}
                demoEntries={foodEntries}
                setDemoEntries={setFoodEntries}
              />
            </section>
          ) : activePage === "Hydration" ? (
            <section className="mt-10">
              <Hydration
                familyId={familyId ?? ""}
                isDemo={isDemo}
                setDemoEntries={setWaterEntries}
                demoEntries={waterEntries}
              />
            </section>
          ) : activePage === "Daily Log" ? (
            <section className="mt-10">
              <DailyLog
                familyId={familyId ?? ""}
                isDemo={isDemo}
                demoEntries={dailyEntries}
                setDemoEntries={setDailyEntries}
              />
            </section>
          ) : activePage === "History" ? (
            <section className="mt-10">
              <HistoryPage
                foodEntries={foodEntries}
                waterEntries={waterEntries}
                dailyEntries={dailyEntries}
              />
            </section>
          ) : activePage === "Profile" ? (
            <section className="mt-10">
              <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[#101B35] p-6">
                <h2 className="text-xl font-semibold text-white">My Profile</h2>

                <p className="mt-2 text-sm text-white/50">
                  Manage your account information.
                </p>

                <div className="mt-6 space-y-4">
                  <div>
                    <label className="text-sm text-white/50">Name</label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => {
                        setProfileName(e.target.value);
                        setProfileSaved(false);
                      }}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#0B1730] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
                    />
                  </div>

                  <div>
                    <p className="text-sm text-white/50">Email</p>
                    <p className="mt-1 text-white">{session?.user.email}</p>
                  </div>
                </div>
                {profileSaved && (
                  <p className="mt-3 text-sm font-medium text-green-400">
                    Profile updated successfully!
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="mt-6 rounded-xl bg-[#D6AD55] px-5 py-3 font-semibold text-[#101B35] transition hover:brightness-110"
                >
                  Save Changes
                </button>
              </div>
              <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-white/10 bg-[#101B35] p-6">
                <h2 className="text-xl font-semibold text-white">
                  Family Members
                </h2>

                <p className="mt-2 text-sm text-white/50">
                  Invite new family members!
                </p>
                <div className="mt-5 space-y-3">
                  {familyMembers.length === 0 ? (
                    <p className="text-sm text-white/40">
                      No family members found yet.
                    </p>
                  ) : (
                    familyMembers.map((member) => (
                      <div
                        key={member.user_id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1730] p-4"
                      >
                        <div>
                          <p className="font-medium text-white">
                            {member.full_name}
                          </p>
                          <p className="mt-1 text-sm text-white/50">
                            {member.email}
                          </p>
                        </div>

                        <span className="rounded-full bg-[#D6AD55]/10 px-3 py-1 text-xs font-medium capitalize text-[#D6AD55]">
                          {member.role}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {familyRole === "admin" && (
                  <>
                    <div className="mt-5">
                      <label className="text-sm text-white/50">
                        Email Address
                      </label>

                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => {
                          setInviteEmail(e.target.value);
                          setInviteMessage("");
                        }}
                        placeholder="family@example.com"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-[#0B1730] px-4 py-3 text-white outline-none focus:border-[#D6AD55]"
                      />
                    </div>

                    {inviteMessage && (
                      <p className="mt-3 text-sm text-[#D6AD55]">
                        {inviteMessage}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleSendInvitation}
                      disabled={inviteSending || !inviteEmail.trim()}
                      className="mt-5 rounded-xl bg-[#D6AD55] px-5 py-3 font-semibold text-[#101B35] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {inviteSending
                        ? "Sending Invitation..."
                        : "Send Family Invitation"}
                    </button>
                  </>
                )}
              </div>
            </section>
          ) : null}
          {/* Mobile Navigation */}
          <nav className="fixed bottom-0 left-0 z-50 w-full border-t border-white/10 bg-[#101B35]/95 px-2 py-3 backdrop-blur-lg md:hidden">
            <div className="flex items-center justify-around">
              <button
                onClick={() => setActivePage("Dashboard")}
                className={`flex flex-col items-center gap-1 ${
                  activePage === "Dashboard"
                    ? "text-[#D6AD55]"
                    : "text-white/50"
                }`}
              >
                <LayoutDashboard size={21} />
                <span className="text-[10px] font-medium">Home</span>
              </button>

              <button
                onClick={() => setActivePage("Food Log")}
                className={`flex flex-col items-center gap-1 ${
                  activePage === "Food Log" ? "text-[#D6AD55]" : "text-white/50"
                }`}
              >
                <Utensils size={21} />
                <span className="text-[10px] font-medium">Food</span>
              </button>

              <button
                onClick={() => setActivePage("Hydration")}
                className={`flex flex-col items-center gap-1 ${
                  activePage === "Hydration"
                    ? "text-[#D6AD55]"
                    : "text-white/50"
                }`}
              >
                <Droplets size={21} />
                <span className="text-[10px]">Water</span>
              </button>

              <button
                onClick={() => setActivePage("Daily Log")}
                className={`flex flex-col items-center gap-1 ${
                  activePage === "Daily Log"
                    ? "text-[#D6AD55]"
                    : "text-white/50"
                }`}
              >
                <ClipboardList size={21} />
                <span className="text-[10px]">Daily Log</span>
              </button>

              <button
                onClick={() => setActivePage("History")}
                className={`flex flex-col items-center gap-1 ${
                  activePage === "History" ? "text-[#D6AD55]" : "text-white/50"
                }`}
              >
                <History size={21} />
                <span className="text-[10px]">History</span>
              </button>
            </div>
          </nav>
        </main>
      </div>
    </div>
  );
}

export default App;
