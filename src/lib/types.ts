export type GroupType = "trip" | "roommates" | "friends" | "family" | "custom";
export type SplitMode = "equal" | "unequal" | "percentage" | "shares" | "exact";
export interface User { id: string; name: string; email: string; password: string; color: string; dark: boolean; demo?: boolean }
export interface Member { id: string; name: string; email?: string; role: "admin" | "member"; color: string }
export interface Group { id: string; name: string; type: GroupType; icon: string; color: string; members: Member[]; archived: boolean; budgetPaise?: number; createdBy: string; activity: { id: string; text: string; date: string }[] }
export interface Expense { id: string; groupId: string | null; description: string; amountPaise: number; payerId: string; participants: string[]; mode: SplitMode; values: Record<string, number>; category: string; date: string; receiptName?: string; notes?: string; createdBy: string }
export interface Settlement { id: string; groupId: string; fromId: string; toId: string; amountPaise: number; method: string; reference: string; date: string; status: "recorded" | "verified"; note?: string }
export interface Recurring { id: string; groupId: string | null; description: string; amountPaise: number; payerId: string; participants: string[]; category: string; frequency: "weekly" | "monthly" | "yearly"; nextDate: string }
export interface AppNotification { id: string; userId: string; type: string; title: string; body: string; date: string; read: boolean }
export interface DB { users: User[]; groups: Group[]; expenses: Expense[]; settlements: Settlement[]; recurring: Recurring[]; notifications: AppNotification[]; sessionUserId: string | null }
export const CATEGORIES = ["Food", "Travel", "Stay", "Groceries", "Rent", "Utilities", "Entertainment", "Shopping", "Health", "Subscriptions", "Other"];
export const GROUP_TYPES: { id: GroupType; label: string; icon: string }[] = [
  { id: "trip", label: "Trip", icon: "✈" }, { id: "roommates", label: "Roommates", icon: "⌂" },
  { id: "friends", label: "Friends", icon: "◉" }, { id: "family", label: "Family", icon: "♥" }, { id: "custom", label: "Custom", icon: "◆" },
];
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const today = () => new Date().toISOString().slice(0, 10);
