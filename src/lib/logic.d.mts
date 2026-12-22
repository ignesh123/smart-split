export const SPLIT_MODES: string[];
export function toPaise(rupees: number | string): number;
export function toRupees(paise: number): number;
export function fmtINR(paise: number): string;
export function allocate(totalPaise: number, weights: Record<string, number>): Record<string, number>;
export interface SplitInput { amountPaise: number; participants: string[]; mode?: string; values?: Record<string, number>; payerId?: string }
export function splitExpense(expense: SplitInput): Record<string, number>;
export function validateSplit(expense: SplitInput): string[];
export function computeBalances(expenses?: any[], settlements?: any[], memberIds?: string[]): Record<string, number>;
export function simplifyDebts(balances: Record<string, number>): { fromId: string; toId: string; amountPaise: number }[];
export function remainingAfter(suggestedPaise: number, paidPaise: number): number;
export function categoryTotals(expenses?: any[]): { category: string; totalPaise: number }[];
export function monthlyTotals(expenses?: any[], months?: number, now?: Date): { key: string; label: string; totalPaise: number }[];
