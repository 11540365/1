export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE'
}

export interface BankAccount {
  id: string;
  name: string;
  balance: number;
  currency: string;
  type: 'Checking' | 'Savings' | 'Credit' | 'Investment' | 'Cash';
}

export interface StockHolding {
  id: string;
  symbol: string; // e.g., 2330.TW, AAPL
  name: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  currency: string;
  lastUpdated?: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
  note?: string;
}

export interface User {
  username: string;
  email: string;
}

export const CATEGORIES = {
  [TransactionType.EXPENSE]: ['Food', 'Transport', 'Housing', 'Entertainment', 'Shopping', 'Health', 'Education', 'Investment'],
  [TransactionType.INCOME]: ['Salary', 'Bonus', 'Investment', 'Gift', 'Other']
};