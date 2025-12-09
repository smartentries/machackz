import React, { useState } from 'react';
import { StockEntry } from '../types';

interface PurchasesViewProps {
  stockEntries: StockEntry[];
}

export const PurchasesView: React.FC<PurchasesViewProps> = ({ stockEntries }) => {
  const [selectedEntry, setSelectedEntry] = useState<StockEntry | null>(null);

  // Calculate total spent across all history
  const totalSpent = stockEntries.reduce((acc, entry) => acc + entry.totalCost, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-slate-800">Historial de Compras</h2>
            <p className="text-sm text-slate-500">Registro de facturas y entradas de almacén.</p>
        </div>
        <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-slate-200">
            <span className="text-xs font-bold text-slate-400 uppercase mr-2">Gasto Total Histórico</span>
            <span className="text-lg font-bold text-slate-800">${totalSpent.toFixed(2)}</span>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-900 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Proveedor</th>
                <th className="px-6 py-4">Folio / Factura</th>
                <th className="px-6 py-4 text-center">Items</th>
                <th className="px-6 py-4 text-right">Total Compra</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stockEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    No hay compras registradas aún.
                    <br />
                    <span className="text-xs">Ve al módulo de Inventario para registrar una nueva entrada.</span>
                  </td>
                </tr>
              ) : (
                [...stockEntries].reverse().map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 text-slate-500">
                        {new Date(entry.date).toLocaleDateString()}
                        <div className="text-xs text-slate-400">{new Date(entry.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">{entry.supplierName}</td>
                    <td className="px-6 py-4 font-mono text-xs bg-slate-50 w-fit rounded px-2">{entry.invoiceNumber}</td>
                    <td className="px-6 py-4 text-center">
                        <span className="bg-blue-100 text-blue-700 py-1 px-2 rounded-full text-xs font-bold">
                            {entry.items.reduce((acc, item) => acc + item.quantity, 0)}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-800">${entry.totalCost.toFixed(2)}</td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => setSelectedEntry(entry)}
                        className="text-blue-600 hover:text-blue-800 font-medium hover:underline"
                      >
                        Ver Detalle
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6 border-b border-slate-100 pb-4">
                <div>
                    <h3 className="text-xl font-bold text-slate-800">Detalle de Factura</h3>
                    <p className="text-sm text-slate-500 mt-1">Proveedor: <span className="font-semibold text-slate-700">{selectedEntry.supplierName}</span></p>
                    <p className="text-sm text-slate-500">Folio: <span className="font-mono text-slate-700">{selectedEntry.invoiceNumber}</span></p>
                </div>
                <div className="text-right">
                    <p className="text-xs text-slate-400 uppercase font-bold">Total Pagado</p>
                    <p className="text-2xl font-bold text-emerald-600">${selectedEntry.totalCost.toFixed(2)}</p>
                    <p className="text-xs text-slate-400 mt-1">{new Date(selectedEntry.date).toLocaleDateString()}</p>
                </div>
            </div>

            <div className="mb-6">
               <h4 className="text-sm font-bold text-slate-700 uppercase mb-3">Productos Adquiridos</h4>
               <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                     <tr>
                        <th className="p-3 text-left">Item ID</th>
                        <th className="p-3 text-center">Cantidad</th>
                        <th className="p-3 text-right">Costo Unit.</th>
                        <th className="p-3 text-right">Subtotal</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                     {selectedEntry.items.map((item, idx) => (
                        <tr key={idx}>
                           <td className="p-3 text-slate-600 font-mono text-xs">{item.itemId}</td>
                           <td className="p-3 text-center font-bold text-slate-800">{item.quantity}</td>
                           <td className="p-3 text-right text-slate-600">${item.unitCost.toFixed(2)}</td>
                           <td className="p-3 text-right font-medium text-slate-900">${(item.quantity * item.unitCost).toFixed(2)}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button 
                onClick={() => setSelectedEntry(null)} 
                className="px-6 py-2 bg-slate-800 text-white hover:bg-slate-900 rounded-lg shadow-sm"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
