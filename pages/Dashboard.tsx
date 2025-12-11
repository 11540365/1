import React, { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Activity, RefreshCw } from 'lucide-react';
import { Card, StatCard, Button } from '../components/Common';
import { StorageService } from '../services/storageService';
import { GeminiService } from '../services/geminiService';
import { BankAccount, StockHolding, Transaction, TransactionType } from '../types';

export const Dashboard: React.FC = () => {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [stocks, setStocks] = useState<StockHolding[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [accs, stks, txs] = await Promise.all([
          StorageService.getAccounts(),
          StorageService.getStocks(),
          StorageService.getTransactions()
        ]);
        setAccounts(accs);
        setStocks(stks);
        setTransactions(txs);
      } catch (error) {
        console.error("Failed to load dashboard data", error);
      } finally {
        setLoadingData(false);
      }
    };
    fetchData();
  }, []);

  const totalCash = accounts.reduce((acc, curr) => acc + curr.balance, 0);
  const totalStockValue = stocks.reduce((acc, curr) => acc + (curr.quantity * curr.currentPrice), 0);
  const netWorth = totalCash + totalStockValue;

  const handleAiAnalysis = async () => {
    setLoadingAi(true);
    const analysis = await GeminiService.analyzePortfolio(stocks, transactions);
    setAiAnalysis(analysis);
    setLoadingAi(false);
  };

  if (loadingData) {
    return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500">Welcome back, get an overview of your finances.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Net Worth" value={`$${netWorth.toLocaleString()}`} icon={Activity} color="bg-indigo-500 text-indigo-500" />
        <StatCard label="Total Cash" value={`$${totalCash.toLocaleString()}`} icon={DollarSign} color="bg-green-500 text-green-500" />
        <StatCard label="Stock Portfolio" value={`$${totalStockValue.toLocaleString()}`} icon={TrendingUp} color="bg-blue-500 text-blue-500" />
        <StatCard 
          label="Monthly Expense" 
          value={`$${transactions.filter(t => t.type === TransactionType.EXPENSE && new Date(t.date).getMonth() === new Date().getMonth()).reduce((acc, t) => acc + t.amount, 0).toLocaleString()}`} 
          icon={TrendingDown} 
          color="bg-red-500 text-red-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2">
          <Card title="Recent Transactions">
            <div className="space-y-4">
              {transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5).map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors border-b border-gray-50 last:border-0">
                  <div className="flex items-center space-x-4">
                    <div className={`p-2 rounded-full ${tx.type === TransactionType.INCOME ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {tx.type === TransactionType.INCOME ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{tx.category}</p>
                      <p className="text-sm text-gray-500">{tx.note || tx.date}</p>
                    </div>
                  </div>
                  <span className={`font-semibold ${tx.type === TransactionType.INCOME ? 'text-green-600' : 'text-gray-900'}`}>
                    {tx.type === TransactionType.INCOME ? '+' : '-'}${tx.amount.toLocaleString()}
                  </span>
                </div>
              ))}
              {transactions.length === 0 && <p className="text-gray-500 text-center py-4">No transactions recorded.</p>}
            </div>
          </Card>
        </div>

        {/* AI Insight */}
        <div className="lg:col-span-1">
          <Card title="AI Financial Assistant" className="h-full">
            <div className="space-y-4">
               <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100">
                  <p className="text-sm text-indigo-800 mb-3">
                    {aiAnalysis ? aiAnalysis.split('\n').map((line, i) => <span key={i} className="block mb-1">{line}</span>) : "Get personalized insights on your spending and investments using Gemini."}
                  </p>
                  <Button size="sm" onClick={handleAiAnalysis} isLoading={loadingAi} className="w-full">
                    <RefreshCw size={16} className="mr-2" />
                    {aiAnalysis ? "Refresh Analysis" : "Analyze My Finances"}
                  </Button>
               </div>
               <div className="text-xs text-gray-400">
                 * Analysis based on live cloud data.
               </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};