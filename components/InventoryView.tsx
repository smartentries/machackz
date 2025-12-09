import React, { useState } from 'react';
import { InventoryItem, Supplier, StockEntry, StockEntryItem } from '../types';

interface InventoryViewProps {
  items: InventoryItem[];
  suppliers: Supplier[];
  onAddItem: (item: InventoryItem) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onAddStockEntry: (entry: StockEntry) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ items, suppliers, onAddItem, onUpdateItem, onAddStockEntry }) => {
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  
  // State for New Item Definition
  const [newItem, setNewItem] = useState<Partial<InventoryItem>>({
    name: '', category: '', sku: '', costPrice: 0, sellingPrice: 0, stock: 0, minStock: 5
  });

  // State for Invoice/Stock Entry
  const [invoiceData, setInvoiceData] = useState<{
    supplierId: string;
    invoiceNumber: string;
    items: StockEntryItem[];
  }>({
    supplierId: '',
    invoiceNumber: '',
    items: []
  });
  
  // Temporary state for adding a line item to the invoice
  const [currentLineItem, setCurrentLineItem] = useState<{itemId: string; quantity: number; unitCost: number}>({
    itemId: '', quantity: 1, unitCost: 0
  });

  // --- Handlers for New Item Definition ---
  const handleItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newItem.name && newItem.sku) {
      onAddItem({
        id: Date.now().toString(),
        name: newItem.name,
        category: newItem.category || 'General',
        sku: newItem.sku,
        costPrice: Number(newItem.costPrice),
        sellingPrice: Number(newItem.sellingPrice),
        stock: Number(newItem.stock),
        minStock: Number(newItem.minStock),
      });
      setIsItemModalOpen(false);
      setNewItem({ name: '', category: '', sku: '', costPrice: 0, sellingPrice: 0, stock: 0, minStock: 5 });
    }
  };

  // --- Handlers for Stock Entry (Invoice) ---
  const addLineItem = () => {
    if(!currentLineItem.itemId || currentLineItem.quantity <= 0) return;
    
    setInvoiceData(prev => ({
      ...prev,
      items: [...prev.items, { ...currentLineItem }]
    }));
    setCurrentLineItem({ itemId: '', quantity: 1, unitCost: 0 });
  };

  const removeLineItem = (index: number) => {
    const newItems = [...invoiceData.items];
    newItems.splice(index, 1);
    setInvoiceData(prev => ({...prev, items: newItems}));
  };

  const handleInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const supplier = suppliers.find(s => s.id === invoiceData.supplierId);
    if (!supplier || invoiceData.items.length === 0) return;

    const totalCost = invoiceData.items.reduce((acc, item) => acc + (item.quantity * item.unitCost), 0);

    const entry: StockEntry = {
      id: Date.now().toString(),
      supplierId: supplier.id,
      supplierName: supplier.name,
      invoiceNumber: invoiceData.invoiceNumber,
      date: new Date().toISOString(),
      items: invoiceData.items,
      totalCost
    };

    onAddStockEntry(entry);
    setIsInvoiceModalOpen(false);
    setInvoiceData({ supplierId: '', invoiceNumber: '', items: [] });
  };

  const handleStockUpdate = (item: InventoryItem, amount: number) => {
    onUpdateItem({ ...item, stock: item.stock + amount });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Inventario de Piezas</h2>
        <div className="flex gap-3">
            <button
            onClick={() => setIsInvoiceModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition"
            >
            <span>📝</span> Registrar Compra / Factura
            </button>
            <button
            onClick={() => setIsItemModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm transition"
            >
            <span>+</span> Nuevo Producto
            </button>
        </div>
      </div>

      {/* Inventory List */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-900 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">SKU</th>
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4">Categoría</th>
                <th className="px-6 py-4 text-right">Costo Prom.</th>
                <th className="px-6 py-4 text-right">Precio Venta</th>
                <th className="px-6 py-4 text-center">Stock</th>
                <th className="px-6 py-4 text-center">Ajuste Rápido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition">
                  <td className="px-6 py-4 font-mono text-slate-500">{item.sku}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{item.name}</td>
                  <td className="px-6 py-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-xs">
                      {item.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">${item.costPrice.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right font-medium text-green-600">${item.sellingPrice.toFixed(2)}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                      item.stock <= item.minStock ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                    }`}>
                      {item.stock}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex justify-center items-center gap-2">
                      <button 
                        onClick={() => handleStockUpdate(item, 1)}
                        className="p-1 hover:bg-emerald-100 text-emerald-600 rounded"
                        title="Agregar 1"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    No hay items en el inventario. Agrega uno para empezar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: New Item Definition */}
      {isItemModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4 text-slate-800">Agregar Nuevo Producto</h3>
            <form onSubmit={handleItemSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Nombre del Producto</label>
                <input required type="text" className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-900" 
                  value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">SKU</label>
                  <input required type="text" className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900" 
                    value={newItem.sku} onChange={e => setNewItem({...newItem, sku: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Categoría</label>
                  <input type="text" className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900" 
                    value={newItem.category} onChange={e => setNewItem({...newItem, category: e.target.value})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Costo Estimado ($)</label>
                  <input required type="number" step="0.01" className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900" 
                    value={newItem.costPrice} onChange={e => setNewItem({...newItem, costPrice: parseFloat(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Venta ($)</label>
                  <input required type="number" step="0.01" className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900" 
                    value={newItem.sellingPrice} onChange={e => setNewItem({...newItem, sellingPrice: parseFloat(e.target.value)})} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Stock Inicial</label>
                  <input required type="number" className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900" 
                    value={newItem.stock} onChange={e => setNewItem({...newItem, stock: parseInt(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Stock Mínimo</label>
                  <input required type="number" className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900" 
                    value={newItem.minStock} onChange={e => setNewItem({...newItem, minStock: parseInt(e.target.value)})} />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsItemModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg">Guardar Definición</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Register Invoice/Stock Entry */}
      {isInvoiceModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4 text-slate-800">Registrar Factura de Proveedor</h3>
            
            {/* Invoice Header */}
            <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-slate-50 rounded-lg border border-slate-100">
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Proveedor</label>
                  <select 
                     className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900"
                     value={invoiceData.supplierId}
                     onChange={(e) => setInvoiceData({...invoiceData, supplierId: e.target.value})}
                  >
                     <option value="">Seleccionar Proveedor...</option>
                     {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  {suppliers.length === 0 && <p className="text-xs text-red-500 mt-1">Registra proveedores primero en la pestaña Proveedores.</p>}
               </div>
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase">Folio / Factura #</label>
                  <input 
                     type="text" 
                     className="w-full mt-1 p-2 border rounded-lg bg-white text-slate-900"
                     value={invoiceData.invoiceNumber}
                     onChange={(e) => setInvoiceData({...invoiceData, invoiceNumber: e.target.value})}
                  />
               </div>
            </div>

            {/* Line Item Entry */}
            <div className="mb-6">
               <h4 className="text-sm font-bold text-slate-700 mb-2">Agregar Productos</h4>
               <div className="flex gap-2 items-end">
                  <div className="flex-1">
                     <label className="text-xs text-slate-500">Producto</label>
                     <select 
                        className="w-full p-2 border rounded text-sm bg-white text-slate-900"
                        value={currentLineItem.itemId}
                        onChange={(e) => {
                           const item = items.find(i => i.id === e.target.value);
                           setCurrentLineItem({
                              itemId: e.target.value, 
                              quantity: 1, 
                              unitCost: item ? item.costPrice : 0
                           });
                        }}
                     >
                        <option value="">Seleccionar producto...</option>
                        {items.map(i => <option key={i.id} value={i.id}>{i.name} (SKU: {i.sku})</option>)}
                     </select>
                  </div>
                  <div className="w-24">
                     <label className="text-xs text-slate-500">Cantidad</label>
                     <input type="number" min="1" className="w-full p-2 border rounded text-sm bg-white text-slate-900"
                        value={currentLineItem.quantity}
                        onChange={(e) => setCurrentLineItem({...currentLineItem, quantity: parseInt(e.target.value)})}
                     />
                  </div>
                  <div className="w-32">
                     <label className="text-xs text-slate-500">Costo Unit.</label>
                     <input type="number" step="0.01" className="w-full p-2 border rounded text-sm bg-white text-slate-900"
                        value={currentLineItem.unitCost}
                        onChange={(e) => setCurrentLineItem({...currentLineItem, unitCost: parseFloat(e.target.value)})}
                     />
                  </div>
                  <button 
                     onClick={addLineItem}
                     className="bg-slate-800 text-white px-4 py-2 rounded text-sm mb-[1px]"
                  >
                     Agregar
                  </button>
               </div>
            </div>

            {/* Invoice Items List */}
            <div className="mb-6">
               <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-slate-700">
                     <tr>
                        <th className="p-2 text-left">Producto</th>
                        <th className="p-2 text-center">Cant.</th>
                        <th className="p-2 text-right">Costo</th>
                        <th className="p-2 text-right">Total</th>
                        <th className="p-2"></th>
                     </tr>
                  </thead>
                  <tbody>
                     {invoiceData.items.map((entryItem, idx) => {
                        const item = items.find(i => i.id === entryItem.itemId);
                        return (
                           <tr key={idx} className="border-b border-slate-50">
                              <td className="p-2 text-slate-900">{item?.name || 'Unknown'}</td>
                              <td className="p-2 text-center text-slate-900">{entryItem.quantity}</td>
                              <td className="p-2 text-right text-slate-900">${entryItem.unitCost.toFixed(2)}</td>
                              <td className="p-2 text-right text-slate-900">${(entryItem.quantity * entryItem.unitCost).toFixed(2)}</td>
                              <td className="p-2 text-center">
                                 <button onClick={() => removeLineItem(idx)} className="text-red-500">×</button>
                              </td>
                           </tr>
                        );
                     })}
                     {invoiceData.items.length === 0 && (
                        <tr><td colSpan={5} className="p-4 text-center text-slate-400">Sin items agregados</td></tr>
                     )}
                  </tbody>
                  <tfoot className="font-bold border-t border-slate-200">
                     <tr>
                        <td colSpan={3} className="p-2 text-right text-slate-900">Total Factura:</td>
                        <td className="p-2 text-right text-slate-900">
                           ${invoiceData.items.reduce((acc, i) => acc + (i.quantity * i.unitCost), 0).toFixed(2)}
                        </td>
                        <td></td>
                     </tr>
                  </tfoot>
               </table>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button type="button" onClick={() => setIsInvoiceModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
              <button onClick={handleInvoiceSubmit} disabled={invoiceData.items.length === 0} className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg">
                 Guardar Entrada
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
