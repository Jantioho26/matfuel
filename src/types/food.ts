
export type FoodUnit = "oz" | "lb" | "g" | "serving"

export type MealType =
  | "Breakfast"
  | "Lunch"
  | "Dinner"
  | "Snack"

export interface SavedFood {
  id: string
  name: string
  defaultAmount: number
  defaultUnit: FoodUnit
  calories?: number
}

export interface FoodEntry {
  id: string
  foodName: string
  amount: number
  unit: FoodUnit
  meal: MealType
  date: string
  time: string
  notes?: string
  createdBy: string
 calories?: number | null;
}
