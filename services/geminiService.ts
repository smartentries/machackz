import { GoogleGenAI, Type } from "@google/genai";
import { ServiceOrder, InventoryItem, OrderStatus } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const getDiagnosisSuggestion = async (
  deviceType: string,
  problemDescription: string
): Promise<{ diagnosis: string; suggestedLaborCost: number; possibleParts: string[] }> => {
  try {
    const model = ai.models;
    const prompt = `
      Actúa como un técnico experto en reparación de computadoras.
      Analiza el siguiente problema:
      Dispositivo: ${deviceType}
      Problema: ${problemDescription}
      
      Proporciona un diagnóstico técnico breve, un costo estimado de mano de obra (solo el número en USD/EUR, asume moneda local genérica) y piezas sugeridas.
    `;

    const response = await model.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            diagnosis: { type: Type.STRING, description: "Diagnóstico técnico breve y profesional." },
            suggestedLaborCost: { type: Type.NUMBER, description: "Costo sugerido de mano de obra numérico." },
            possibleParts: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Lista de nombres de piezas que podrían necesitarse."
            }
          },
          required: ["diagnosis", "suggestedLaborCost", "possibleParts"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("Error getting diagnosis:", error);
    return {
      diagnosis: "No se pudo generar un diagnóstico automático. Por favor revise la conexión.",
      suggestedLaborCost: 0,
      possibleParts: []
    };
  }
};

export const getBusinessInsight = async (
  orders: ServiceOrder[],
  inventory: InventoryItem[]
): Promise<string> => {
  try {
    const closedOrders = orders.filter(o => o.status === OrderStatus.CLOSED);
    const totalRevenue = closedOrders.reduce((acc, order) => {
       const partsTotal = order.parts.reduce((pAcc, p) => pAcc + (p.quantity * p.unitPrice), 0);
       return acc + partsTotal + order.laborCost;
    }, 0);
    
    const lowStock = inventory.filter(i => i.stock <= i.minStock).map(i => i.name);

    const prompt = `
      Analiza los siguientes datos de mi taller de reparaciones:
      - Total Órdenes Cerradas: ${closedOrders.length}
      - Ingresos Totales: $${totalRevenue}
      - Productos con bajo stock: ${lowStock.join(', ')}
      
      Dame un consejo breve de 1 párrafo para mejorar la rentabilidad o gestión del taller.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "No se pudo generar el consejo.";
  } catch (error) {
    console.error("Error getting insight:", error);
    return "El asistente de IA no está disponible en este momento.";
  }
};