import { BankAccount, StockHolding, Transaction, User } from '../types';
import { db, auth } from './firebase';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  where,
  addDoc,
  writeBatch
} from 'firebase/firestore';

// Helper to get current user ID or throw error
const getUserId = () => {
  const user = auth.currentUser;
  if (!user) throw new Error("User not authenticated");
  return user.uid;
};

// Collections are now scoped by user ID to ensure privacy
// Structure: users/{uid}/accounts/{accountId}
const getUserRef = () => doc(db, 'users', getUserId());

export const StorageService = {
  // Accounts
  getAccounts: async (): Promise<BankAccount[]> => {
    try {
      const q = query(collection(db, 'users', getUserId(), 'accounts'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BankAccount));
    } catch (e) {
      console.error("Error fetching accounts:", e);
      return [];
    }
  },
  
  saveAccount: async (account: BankAccount) => {
    // If id exists and isn't new (we'll handle ID generation differently for Firestore if prefer auto-id)
    // For simplicity, we keep using the timestamp-based ID or passed ID as document key
    const ref = doc(db, 'users', getUserId(), 'accounts', account.id);
    await setDoc(ref, account);
  },

  deleteAccount: async (id: string) => {
    await deleteDoc(doc(db, 'users', getUserId(), 'accounts', id));
  },

  // Stocks
  getStocks: async (): Promise<StockHolding[]> => {
    try {
      const q = query(collection(db, 'users', getUserId(), 'stocks'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StockHolding));
    } catch (e) {
      console.error("Error fetching stocks:", e);
      return [];
    }
  },

  saveStock: async (stock: StockHolding) => {
    const ref = doc(db, 'users', getUserId(), 'stocks', stock.id);
    await setDoc(ref, stock);
  },

  deleteStock: async (id: string) => {
    await deleteDoc(doc(db, 'users', getUserId(), 'stocks', id));
  },

  updateStockPricesBatch: async (updates: { symbol: string, price: number }[]) => {
    // Fetch all stocks first
    const q = query(collection(db, 'users', getUserId(), 'stocks'));
    const querySnapshot = await getDocs(q);
    const stocks = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as StockHolding));
    
    const batch = writeBatch(db);
    const updatedStocks: StockHolding[] = [];

    stocks.forEach(stock => {
      const update = updates.find(u => u.symbol === stock.symbol);
      if (update) {
        const newStockData = { ...stock, currentPrice: update.price, lastUpdated: new Date().toISOString() };
        const ref = doc(db, 'users', getUserId(), 'stocks', stock.id);
        batch.set(ref, newStockData);
        updatedStocks.push(newStockData);
      } else {
        updatedStocks.push(stock);
      }
    });

    await batch.commit();
    return updatedStocks;
  },

  // Transactions
  getTransactions: async (): Promise<Transaction[]> => {
    try {
      const q = query(collection(db, 'users', getUserId(), 'transactions'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
    } catch (e) {
      console.error("Error fetching transactions:", e);
      return [];
    }
  },

  saveTransaction: async (transaction: Transaction) => {
    const ref = doc(db, 'users', getUserId(), 'transactions', transaction.id);
    await setDoc(ref, transaction);
  },

  deleteTransaction: async (id: string) => {
    await deleteDoc(doc(db, 'users', getUserId(), 'transactions', id));
  },

  // Demo Data Init
  initDemoData: async () => {
    const userId = getUserId();
    const accountsRef = collection(db, 'users', userId, 'accounts');
    const snap = await getDocs(accountsRef);
    
    if (snap.empty) {
      // Only generate if no accounts exist
      const demoAccounts: BankAccount[] = [
        { id: '1', name: 'CTBC Primary', balance: 150000, currency: 'TWD', type: 'Checking' },
        { id: '2', name: 'E.Sun Savings', balance: 500000, currency: 'TWD', type: 'Savings' },
      ];
      
      const batch = writeBatch(db);
      demoAccounts.forEach(acc => {
        batch.set(doc(db, 'users', userId, 'accounts', acc.id), acc);
      });
      await batch.commit();
    }
  }
};