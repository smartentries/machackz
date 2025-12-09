import React, { useMemo, useState } from 'react';
import { ServiceOrder, InventoryItem, OrderStatus } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getBusinessInsight } from '../services/geminiService';

interface ReportsViewProps {
  orders: ServiceOrder[];
  inventory: InventoryItem[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ orders, inventory }) => {
  const [insight, setInsight] = useState<string>('');
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);
  
  // --- DATE HELPERS ---
  const toLocalYYYYMMDD = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getFirstDayOfMonth = () => {
    const now = new Date();
    return toLocalYYYYMMDD(new Date(now.getFullYear(), now.getMonth(), 1).toISOString());
  };

  const getLastDayOfMonth = () => {
    const now = new Date();
    return toLocalYYYYMMDD(new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString());
  };

  // --- STATE ---
  // Inputs initialized to current month for convenience
  const [inputStartDate, setInputStartDate] = useState(getFirstDayOfMonth);
  const [inputEndDate, setInputEndDate] = useState(getLastDayOfMonth);

  // Filter State: Default to NULL (Show All) to prevent hiding data unexpectedly
  const [appliedDateRange, setAppliedDateRange] = useState<{start: string, end: string} | null>(null);

  const handleGenerateReport = () => {
    setAppliedDateRange({
      start: inputStartDate,
      end: inputEndDate
    });
    setInsight(''); 
  };

  const handleClearFilters = () => {
    setAppliedDateRange(null);
    setInsight('');
  };

  // --- FINANCIAL CALCULATIONS ---
  const stats = useMemo(() => {
    if (!orders || !Array.isArray(orders)) {
      return { totalRevenue: 0, totalCost: 0, totalProfit: 0, margin: 0, closedCount: 0, closedOrders: [] };
    }

    const closedOrders = orders.filter(o => {
       // 1. Must be closed
       if (o.status !== OrderStatus.CLOSED) return false;

       // If "Show All" is active (null range), include everything
       if (!appliedDateRange) return true;

       // 2. Date Check (Robust: Fallback to createdAt if closedAt is missing)
       const effectiveDateStr = o.closedAt || o.createdAt;
       if (!effectiveDateStr) return false; // Should not happen

       const dateStr = toLocalYYYYMMDD(effectiveDateStr);
       const { start, end } = appliedDateRange;
       
       if (start && dateStr < start) return false;
       if (end && dateStr > end) return false;

       return true;
    });
    
    let totalRevenue = 0;
    let totalCost = 0;

    closedOrders.forEach(order => {
      totalRevenue += (order.laborCost || 0);
      if (order.parts && Array.isArray(order.parts)) {
        order.parts.forEach(part => {
          totalRevenue += (part.quantity || 0) * (part.unitPrice || 0);
          totalCost += (part.quantity || 0) * (part.unitCost || 0);
        });
      }
    });

    const totalProfit = totalRevenue - totalCost;
    const margin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    return { totalRevenue, totalCost, totalProfit, margin, closedCount: closedOrders.length, closedOrders };
  }, [orders, appliedDateRange]);

  // --- CHART DATA ---
  const revenueData = useMemo(() => {
    if (!stats.closedOrders.length) return [];

    const dateMap = new Map<string, number>();
    
    // Sort chronologically
    const sortedOrders = [...stats.closedOrders].sort((a, b) => {
        const dateA = new Date(a.closedAt || a.createdAt).getTime();
        const dateB = new Date(b.closedAt || b.createdAt).getTime();
        return dateA - dateB;
    });

    sortedOrders.forEach(o => {
      const dateObj = new Date(o.closedAt || o.createdAt);
      const dateKey = dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      
      const partsRevenue = o.parts ? o.parts.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0) : 0;
      const orderRevenue = (o.laborCost || 0) + partsRevenue;
      
      dateMap.set(dateKey, (dateMap.get(dateKey) || 0) + orderRevenue);
    });

    return Array.from(dateMap.entries()).map(([name, revenue]) => ({ name, revenue }));
  }, [stats.closedOrders]);

  const inventoryValue = useMemo(() => {
     if (!inventory || !Array.isArray(inventory)) return 0;
     return inventory.reduce((sum, item) => sum + (item.stock * item.costPrice), 0);
  }, [inventory]);

  const statusDistData = useMemo(() => {
    if (!orders || !Array.isArray(orders)) return [];
    
    const counts: Record<string, number> = {};
    orders.forEach(order => {
        const s = order.status || 'Desconocido';
        counts[s] = (counts[s] || 0) + 1;
    });

    return Object.keys(counts).map(key => ({ name: key, value: counts[key] }));
  }, [orders]);

  const fetchInsight = async () => {
    setIsLoadingInsight(true);
    const result = await getBusinessInsight(orders, inventory);
    setInsight(result);
    setIsLoadingInsight(false);
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

  return (
    <div className="space-y-8 pb-10">
      {/* --- CONTROL PANEL --- */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <div className="flex flex-col lg:flex-row justify-between items-end lg:items-center gap-4">
            <div>
                <h2 className="text-2xl font-bold text-slate-800">Reportes Financieros</h2>
                <p className="text-sm text-slate-500">
                   {appliedDateRange 
                     ? `Mostrando resultados del ${appliedDateRange.start} al ${appliedDateRange.end}` 
                     : "Mostrando TODO el historial de ventas."}
                </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto items-end">
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Desde</label>
                    <input 
                        type="date" 
                        className="w-full p-2 border rounded-lg bg-slate-50 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        value={inputStartDate}
                        onChange={(e) => setInputStartDate(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hasta</label>
                    <input 
                        type="date" 
                        className="w-full p-2 border rounded-lg bg-slate-50 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        value={inputEndDate}
                        onChange={(e) => setInputEndDate(e.target.value)}
                    />
                </div>
                <div className="flex gap-2">
                    {appliedDateRange && (
                        <button 
                            onClick={handleClearFilters}
                            className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 transition"
                        >
                            Ver Todo
                        </button>
                    )}
                    <button 
                        onClick={handleGenerateReport}
                        className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-md hover:bg-blue-700 transition active:scale-95 whitespace-nowrap"
                    >
                        Filtrar por Fecha
                    </button>
                </div>
            </div>
        </div>
      </div>

      {/* --- STATUS BAR --- */}
      <div className="flex justify-end px-2">
          <button onClick={fetchInsight} disabled={isLoadingInsight}
              className="text-sm flex items-center gap-2 text-purple-700 bg-purple-100 hover:bg-purple-200 px-4 py-2 rounded-full transition disabled:opacity-50 font-medium">
              {isLoadingInsight ? 'Analizando...' : '✨ Analizar Rentabilidad con IA'}
          </button>
      </div>

      {/* --- KPI CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm font-medium">Ingresos Totales</p>
          <h3 className="text-3xl font-bold text-slate-800">${stats.totalRevenue.toFixed(2)}</h3>
          <p className="text-xs text-slate-400 mt-1">{stats.closedCount} órdenes cerradas</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm font-medium">Ganancia Neta</p>
          <h3 className="text-3xl font-bold text-emerald-600">${stats.totalProfit.toFixed(2)}</h3>
          <p className="text-xs text-slate-400 mt-1">Después de costos</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm font-medium">Margen</p>
          <h3 className="text-3xl font-bold text-blue-600">{stats.margin.toFixed(1)}%</h3>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm font-medium">Valor Inventario</p>
          <h3 className="text-3xl font-bold text-orange-600">${inventoryValue.toFixed(2)}</h3>
          <p className="text-xs text-slate-400 mt-1">Stock Actual</p>
        </div>
      </div>

      {/* --- AI INSIGHT --- */}
      {insight && (
        <div className="bg-purple-50 border border-purple-200 p-6 rounded-xl animate-fade-in">
          <h4 className="text-lg font-bold text-purple-900 mb-2">💡 Análisis Inteligente</h4>
          <p className="text-purple-800 leading-relaxed text-sm">{insight}</p>
        </div>
      )}

      {/* --- CHARTS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
          <h4 className="text-lg font-bold text-slate-700 mb-4">Ingresos por Día</h4>
          <div className="flex-1 w-full min-h-0">
            {revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                        <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} tick={{fontSize: 12, fill: '#64748b'}} />
                        <Tooltip 
                            cursor={{fill: '#f1f5f9'}} 
                            formatter={(value: number) => [`$${value.toFixed(2)}`, 'Ingresos']}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                </ResponsiveContainer>
            ) : (
                <div className="flex flex-col h-full items-center justify-center text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200 p-6">
                    <span className="text-2xl mb-2">📊</span>
                    <p>No hay datos en este rango.</p>
                </div>
            )}
          </div>
        </div>

        {/* Status Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-96 flex flex-col">
          <h4 className="text-lg font-bold text-slate-700 mb-4">Estado de Órdenes</h4>
          <div className="flex-1 w-full min-h-0">
             {statusDistData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                    <Pie
                        data={statusDistData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {statusDistData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Legend verticalAlign="bottom" height={36} iconType="circle"/>
                    </PieChart>
                </ResponsiveContainer>
             ) : (
                <div className="flex flex-col h-full items-center justify-center text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200 p-6">
                    <span className="text-2xl mb-2">🍩</span>
                    <p>Sin datos.</p>
                </div>
             )}
          </div>
        </div>
      </div>

      {/* --- DETAILED TABLE --- */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800">Detalle de Ventas</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-900 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 whitespace-nowrap">Fecha</th>
                <th className="px-6 py-4 whitespace-nowrap">Orden</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4 text-right">Mano Obra</th>
                <th className="px-6 py-4 text-right">Refacciones</th>
                <th className="px-6 py-4 text-right text-red-400">Costo Pieza</th>
                <th className="px-6 py-4 text-right bg-slate-100 font-bold">Total</th>
                <th className="px-6 py-4 text-right font-bold text-emerald-600">Ganancia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.closedOrders.map((order) => {
                  const partsRevenue = order.parts ? order.parts.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0) : 0;
                  const partsCost = order.parts ? order.parts.reduce((sum, p) => sum + (p.quantity * p.unitCost), 0) : 0;
                  const totalSale = (order.laborCost || 0) + partsRevenue;
                  const totalProfit = totalSale - partsCost;
                  const displayDate = new Date(order.closedAt || order.createdAt).toLocaleDateString();

                  return (
                    <tr key={order.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4 whitespace-nowrap text-slate-500">{displayDate}</td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-500">#{order.id.slice(-4)}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{order.customerName}</td>
                      <td className="px-6 py-4 text-right">${order.laborCost.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right">${partsRevenue.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right text-red-400">-${partsCost.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right font-bold bg-slate-50 text-slate-800">${totalSale.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-600">${totalProfit.toFixed(2)}</td>
                    </tr>
                  );
              })}
              {stats.closedOrders.length === 0 && (
                  <tr>
                      <td colSpan={8} className="px-6 py-12 text-center bg-slate-50">
                          <p className="text-slate-500 font-medium">No se encontraron órdenes cerradas.</p>
                          <p className="text-xs text-slate-400 mt-1">Asegúrate de cambiar el estado de las órdenes a "Entregada / Cerrada" para verlas aquí.</p>
                      </td>
                  </tr>
              )}
            </tbody>
            {stats.closedOrders.length > 0 && (
                <tfoot className="bg-slate-100 font-bold text-slate-900 border-t border-slate-200">
                    <tr>
                        <td colSpan={3} className="px-6 py-4 text-right uppercase text-xs tracking-wider text-slate-500">Totales:</td>
                        <td className="px-6 py-4 text-right">${stats.closedOrders.reduce((acc, o) => acc + o.laborCost, 0).toFixed(2)}</td>
                        <td className="px-6 py-4 text-right">
                            ${stats.closedOrders.reduce((acc, o) => acc + (o.parts?.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0) || 0), 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right text-red-600">
                            -${stats.totalCost.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right border-l border-slate-200 bg-slate-200">
                            ${stats.totalRevenue.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right text-emerald-600 bg-emerald-50 border-l border-emerald-100">
                            ${stats.totalProfit.toFixed(2)}
                        </td>
                    </tr>
                </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
