import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Filter } from 'lucide-react';
import { Card, Button, Input, Select } from '../components/Common';
import { StorageService } from '../services/storageService';
import { Transaction, TransactionType, CATEGORIES, BankAccount } from '../types';

export const Transactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);

  // Form
  const [accountId, setAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [txs, accs] = await Promise.all([
        StorageService.getTransactions(),
        StorageService.getAccounts()
    ]);
    setTransactions(txs);
    setAccounts(accs);
    if (accs.length > 0 && !accountId) setAccountId(accs[0].id);
    if (!category) setCategory(CATEGORIES[TransactionType.EXPENSE][0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        const newTx: Transaction = {
        id: Date.now().toString(),
        accountId,
        amount: parseFloat(amount),
        type,
        category,
        date,
        note
        };
        await StorageService.saveTransaction(newTx);
        resetForm();
        await loadData();
    } finally {
        setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete transaction?')) {
      await StorageService.deleteTransaction(id);
      loadData();
    }
  };

  const resetForm = () => {
    setAmount('');
    setNote('');
    setDate(new Date().toISOString().split('T')[0]);
    setIsFormOpen(false);
  };

  const filteredTransactions = transactions.filter(t => 
    filterType === 'ALL' ? true : t.type === filterType
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <Button onClick={() => setIsFormOpen(true)}><Plus size={20} className="mr-2" /> Record</Button>
      </div>

      {isFormOpen && (
        <Card title="New Transaction">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select label="Type" value={type} onChange={e => {
                const newType = e.target.value as TransactionType;
                setType(newType);
                setCategory(CATEGORIES[newType][0]);
            }}>
              <option value={TransactionType.EXPENSE}>Expense</option>
              <option value={TransactionType.INCOME}>Income</option>
            </Select>
            <Select label="Account" value={accountId} onChange={e => setAccountId(e.target.value)}>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name} (${a.balance})</option>)}
            </Select>
            <Select label="Category" value={category} onChange={e => setCategory(e.target.value)}>
              {CATEGORIES[type].map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Input label="Amount" type="number" value={amount} onChange={e => setAmount(e.target.value)} required />
            <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} required />
            <Input label="Note" value={note} onChange={e => setNote(e.target.value)} placeholder="Optional" />
            
            <div className="md:col-span-2 flex justify-end space-x-2 mt-2">
               <Button type="button" variant="secondary" onClick={resetForm}>Cancel</Button>
               <Button type="submit" isLoading={loading}>Save</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="bg-white shadow-sm border border-gray-100 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <span className="text-sm font-medium text-gray-600">Filter:</span>
            <select className="text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500" value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="ALL">All</option>
                <option value={TransactionType.INCOME}>Income</option>
                <option value={TransactionType.EXPENSE}>Expense</option>
            </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Note</th>
                <th className="px-6 py-3">Account</th>
                <th className="px-6 py-3 text-right">Amount</th>
                <th className="px-6 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map(tx => {
                const accName = accounts.find(a => a.id === tx.accountId)?.name || 'Unknown';
                return (
                  <tr key={tx.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4 text-gray-500">{tx.date}</td>
                    <td className="px-6 py-4 font-medium text-gray-900">{tx.category}</td>
                    <td className="px-6 py-4 text-gray-500">{tx.note}</td>
                    <td className="px-6 py-4 text-gray-500">{accName}</td>
                    <td className={`px-6 py-4 text-right font-bold ${tx.type === TransactionType.INCOME ? 'text-green-600' : 'text-gray-900'}`}>
                      {tx.type === TransactionType.INCOME ? '+' : '-'}${tx.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button onClick={() => handleDelete(tx.id)} className="text-red-400 hover:text-red-600">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredTransactions.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-400">No transactions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};