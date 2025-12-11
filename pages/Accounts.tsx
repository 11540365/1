import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Wallet } from 'lucide-react';
import { Card, Button, Input, Select } from '../components/Common';
import { StorageService } from '../services/storageService';
import { BankAccount } from '../types';

export const Accounts: React.FC = () => {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [currency, setCurrency] = useState('TWD');
  const [type, setType] = useState('Checking');

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    const data = await StorageService.getAccounts();
    setAccounts(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
        const newAccount: BankAccount = {
        id: editingId || Date.now().toString(),
        name,
        balance: parseFloat(balance),
        currency,
        type: type as any,
        };
        await StorageService.saveAccount(newAccount);
        resetForm();
        await loadAccounts();
    } catch (e) {
        console.error(e);
        alert("Error saving account");
    } finally {
        setLoading(false);
    }
  };

  const handleEdit = (acc: BankAccount) => {
    setName(acc.name);
    setBalance(acc.balance.toString());
    setCurrency(acc.currency);
    setType(acc.type);
    setEditingId(acc.id);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this account?')) {
      await StorageService.deleteAccount(id);
      loadAccounts();
    }
  };

  const resetForm = () => {
    setName('');
    setBalance('');
    setCurrency('TWD');
    setType('Checking');
    setEditingId(null);
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Bank Accounts</h1>
        <Button onClick={() => setIsFormOpen(true)}><Plus size={20} className="mr-2" /> Add Account</Button>
      </div>

      {isFormOpen && (
        <Card title={editingId ? "Edit Account" : "New Account"}>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Account Name" value={name} onChange={e => setName(e.target.value)} required placeholder="e.g., Primary Savings" />
            <Input label="Balance" type="number" value={balance} onChange={e => setBalance(e.target.value)} required />
            <Select label="Currency" value={currency} onChange={e => setCurrency(e.target.value)}>
              <option value="TWD">TWD</option>
              <option value="USD">USD</option>
              <option value="JPY">JPY</option>
              <option value="EUR">EUR</option>
            </Select>
            <Select label="Type" value={type} onChange={e => setType(e.target.value)}>
              <option value="Checking">Checking</option>
              <option value="Savings">Savings</option>
              <option value="Credit">Credit Card</option>
              <option value="Investment">Investment</option>
              <option value="Cash">Cash</option>
            </Select>
            <div className="md:col-span-2 flex justify-end space-x-2">
              <Button type="button" variant="secondary" onClick={resetForm}>Cancel</Button>
              <Button type="submit" isLoading={loading}>{editingId ? "Update" : "Create"}</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {accounts.map(acc => (
          <div key={acc.id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow p-6">
             <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Wallet size={24} />
                </div>
                <div className="flex space-x-2">
                  <button onClick={() => handleEdit(acc)} className="text-gray-400 hover:text-indigo-600"><Edit2 size={18} /></button>
                  <button onClick={() => handleDelete(acc.id)} className="text-gray-400 hover:text-red-600"><Trash2 size={18} /></button>
                </div>
             </div>
             <h3 className="text-lg font-semibold text-gray-900">{acc.name}</h3>
             <p className="text-sm text-gray-500 mb-4">{acc.type} • {acc.currency}</p>
             <p className="text-2xl font-bold text-gray-900">${acc.balance.toLocaleString()}</p>
          </div>
        ))}
        
        {accounts.length === 0 && !isFormOpen && (
          <div className="col-span-full text-center py-12 text-gray-500">
            No accounts found. Create one to get started.
          </div>
        )}
      </div>
    </div>
  );
};