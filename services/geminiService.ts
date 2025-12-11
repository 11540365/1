import { GoogleGenAI, Type } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

export const GeminiService = {
  // Update stock prices using Search Grounding
  updateStockPrices: async (symbols: string[]) => {
    const ai = getClient();
    if (!ai) throw new Error("API Key missing");
    if (symbols.length === 0) return [];

    const prompt = `Find the most recent closing price or current price for the following stock symbols: ${symbols.join(', ')}. 
    Return the data in a strict JSON array format where each object has "symbol" (string) and "price" (number). 
    Do not add markdown code blocks. Just the raw JSON.
    Example: [{"symbol": "2330.TW", "price": 980}, {"symbol": "AAPL", "price": 220}]`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview', // Stronger model for tool use
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                symbol: { type: Type.STRING },
                price: { type: Type.NUMBER }
              },
              required: ["symbol", "price"]
            }
          }
        }
      });

      const text = response.text;
      if (!text) return [];
      
      const prices = JSON.parse(text);
      return prices as { symbol: string; price: number }[];
    } catch (error) {
      console.error("Gemini Stock Update Error:", error);
      throw error;
    }
  },

  // Analyze financial health
  analyzePortfolio: async (portfolioData: any, transactionsData: any) => {
    const ai = getClient();
    if (!ai) throw new Error("API Key missing");

    const prompt = `
      Analyze this user's financial data and provide 3 brief, actionable tips (bullet points) in Traditional Chinese (Taiwan).
      
      Portfolio Holdings: ${JSON.stringify(portfolioData)}
      Recent Transactions: ${JSON.stringify(transactionsData.slice(0, 10))}
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text;
    } catch (error) {
      console.error("Gemini Analysis Error:", error);
      return "暫時無法分析您的財務狀況，請稍後再試。";
    }
  }
};