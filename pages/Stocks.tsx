import React, { useState, useEffect } from 'react';
import { Plus, Trash2, RefreshCw, ExternalLink } from 'lucide-react';
import { Card, Button, Input, Select } from '../components/Common';
import { StorageService } from '../services/storageService';
import { GeminiService } from '../services/geminiService';
import { StockHolding } from '../types';

export const Stocks: React.FC = () => {
  const [stocks, setStocks] = useState<StockHolding[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  // Form
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [avgCost, setAvgCost] = useState('');
  const [currency, setCurrency] = useState('TWD');

  useEffect(() => {
    loadStocks();
  }, []);

  const loadStocks = async () => {
    const data = await StorageService.getStocks();
    setStocks(data);
  };

  const handleUpdatePrices = async () => {
    setLoading(true);
    try {
      const symbols = stocks.map(s => s.symbol);
      const updates = await GeminiService.updateStockPrices(symbols);
      
      if (updates.length > 0) {
        const updatedStocks = await StorageService.updateStockPricesBatch(updates);
        setStocks(updatedStocks);
      } else {
        alert("Could not fetch new prices. Try again later.");
      }
    } catch (e) {
      console.error(e);
      alert("Error updating prices. Check API Key or try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
        const newStock: StockHolding = {
        id: Date.now().toString(),
        symbol: symbol.toUpperCase(),
        name,
        quantity: parseFloat(quantity),
        avgCost: parseFloat(avgCost),
        currentPrice: parseFloat(avgCost), // Default to cost initially
        currency,
        lastUpdated: new Date().toISOString()
        };
        await StorageService.saveStock(newStock);
        resetForm();
        await loadStocks();
    } finally {
        setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Remove this holding?')) {
      await StorageService.deleteStock(id);
      loadStocks();
    }
  };

  const resetForm = () => {
    setSymbol('');
    setName('');
    setQuantity('');
    setAvgCost('');
    setCurrency('TWD');
    setIsFormOpen(false);
  };

  const getProfitLoss = (stock: StockHolding) => {
    const marketValue = stock.currentPrice * stock.quantity;
    const costBasis = stock.avgCost * stock.quantity;
    const diff = marketValue - costBasis;
    const percent = costBasis > 0 ? (diff / costBasis) * 100 : 0;
    return { diff, percent };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Stock Portfolio</h1>
           <p className="text-sm text-gray-500">Real-time updates powered by Gemini</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="secondary" onClick={handleUpdatePrices} isLoading={loading}>
            <RefreshCw size={18} className={`mr-2 ${loading ? 'animate-spin' : ''}`} /> Update Prices
          </Button>
          <Button onClick={() => setIsFormOpen(true)}><Plus size={20} className="mr-2" /> Add Holding</Button>
        </div>
      </div>

      {isFormOpen && (
        <Card title="Add Stock Holding">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input label="Symbol (e.g. 2330.TW)" value={symbol} onChange={e => setSymbol(e.target.value)} required />
            <Input label="Company Name" value={name} onChange={e => setName(e.target.value)} required />
            <Input label="Quantity" type="number" value={quantity} onChange={e => setQuantity(e.target.value)} required />
            <Input label="Avg Cost" type="number" value={avgCost} onChange={e => setAvgCost(e.target.value)} required />
            <Select label="Currency" value={currency} onChange={e => setCurrency(e.target.value)}>
               <option value="TWD">TWD</option>
               <option value="USD">USD</option>
            </Select>
            <div className="lg:col-span-3 flex justify-end space-x-2 mt-2">
               <Button type="button" variant="secondary" onClick={resetForm}>Cancel</Button>
               <Button type="submit" isLoading={formLoading}>Add Stock</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="bg-white shadow-sm border border-gray-100 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
              <tr>
                <th className="px-6 py-3">Symbol</th>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3 text-right">Qty</th>
                <th className="px-6 py-3 text-right">Avg Cost</th>
                <th className="px-6 py-3 text-right">Price</th>
                <th className="px-6 py-3 text-right">Value</th>
                <th className="px-6 py-3 text-right">P/L</th>
                <th className="px-6 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map(stock => {
                const { diff, percent } = getProfitLoss(stock);
                return (
                  <tr key={stock.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{stock.symbol}</td>
                    <td className="px-6 py-4 text-gray-500">{stock.name}</td>
                    <td className="px-6 py-4 text-right">{stock.quantity}</td>
                    <td className="px-6 py-4 text-right">${stock.avgCost.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-bold">${stock.currentPrice.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right">${(stock.currentPrice * stock.quantity).toLocaleString()}</td>
                    <td className={`px-6 py-4 text-right font-medium ${diff >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {diff >= 0 ? '+' : ''}{diff.toLocaleString()} ({percent.toFixed(2)}%)
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button onClick={() => handleDelete(stock.id)} className="text-red-600 hover:text-red-800">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {stocks.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    No stocks in portfolio.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};