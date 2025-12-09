import React, { useState, useEffect, useMemo } from 'react';
import { ServiceOrder, OrderStatus, InventoryItem, OrderPart, Client } from '../types';
import { getDiagnosisSuggestion } from '../services/geminiService';

interface OrdersViewProps {
  orders: ServiceOrder[];
  inventory: InventoryItem[];
  clients: Client[];
  onAddOrder: (order: ServiceOrder) => void;
  onUpdateOrder: (order: ServiceOrder) => void;
  onCloseOrder: (orderId: string) => boolean;
}

export const OrdersView: React.FC<OrdersViewProps> = ({ orders, inventory, clients, onAddOrder, onUpdateOrder, onCloseOrder }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<ServiceOrder | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);

  // --- FILTERS STATE ---
  // Default: NO date filter (Show All)
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterDeviceType, setFilterDeviceType] = useState<string>('');

  // Form State
  const [formData, setFormData] = useState<Partial<ServiceOrder>>({
    customerName: '', contactInfo: '', deviceType: '', deviceModel: '', problemDescription: '', laborCost: 0, status: OrderStatus.OPEN
  });

  const [selectedPartId, setSelectedPartId] = useState<string>('');
  const [selectedPartQty, setSelectedPartQty] = useState<number>(1);
  const [selectedPartPrice, setSelectedPartPrice] = useState<number>(0);

  const filteredClients = clients.filter(c => {
    const searchTerm = (formData.customerName || '').toLowerCase();
    return (
      c.name.toLowerCase().includes(searchTerm) ||
      (c.email && c.email.toLowerCase().includes(searchTerm)) ||
      (c.phone && c.phone.includes(searchTerm))
    );
  });

  // --- ORDER LIST FILTERING ---
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      // 1. Date Range Filter
      if (filterStartDate || filterEndDate) {
          // Compare YYYY-MM-DD
          const orderDate = new Date(order.createdAt).toISOString().split('T')[0];
          if (filterStartDate && orderDate < filterStartDate) return false;
          if (filterEndDate && orderDate > filterEndDate) return false;
      }

      // 2. Status Filter
      if (filterStatus && order.status !== filterStatus) return false;

      // 3. Device Type Filter
      if (filterDeviceType && order.deviceType !== filterDeviceType) return false;

      return true;
    });
  }, [orders, filterStartDate, filterEndDate, filterStatus, filterDeviceType]);

  const availableDeviceTypes = useMemo(() => 
    Array.from(new Set(orders.map(o => o.deviceType).filter(Boolean))), 
  [orders]);

  useEffect(() => {
    const item = inventory.find(i => i.id === selectedPartId);
    if (item) {
      setSelectedPartPrice(item.sellingPrice);
    } else {
      setSelectedPartPrice(0);
    }
  }, [selectedPartId, inventory]);

  const openNewOrderModal = () => {
    setEditingOrder(null);
    setFormData({
      customerName: '', contactInfo: '', deviceType: '', deviceModel: '', problemDescription: '', laborCost: 0, status: OrderStatus.OPEN, parts: []
    });
    setIsModalOpen(true);
  };

  const openEditOrderModal = (order: ServiceOrder) => {
    setEditingOrder(order);
    setFormData({ ...order });
    setIsModalOpen(true);
  };

  const handleAiDiagnosis = async () => {
    if (!formData.deviceType || !formData.problemDescription) return;
    setIsAiLoading(true);
    const result = await getDiagnosisSuggestion(
      `${formData.deviceType} ${formData.deviceModel}`,
      formData.problemDescription
    );
    setFormData(prev => ({
      ...prev,
      diagnosis: result.diagnosis,
      laborCost: result.suggestedLaborCost || prev.laborCost
    }));
    setIsAiLoading(false);
  };

  const handleAddPart = () => {
    if (!selectedPartId) return;
    const item = inventory.find(i => i.id === selectedPartId);
    if (!item) return;

    if (item.stock < selectedPartQty) {
      alert(`Solo hay ${item.stock} unidades de ${item.name} en stock.`);
      return;
    }

    const newPart: OrderPart = {
      itemId: item.id,
      name: item.name,
      quantity: selectedPartQty,
      unitPrice: selectedPartPrice,
      unitCost: item.costPrice
    };

    const currentParts = formData.parts || [];
    setFormData({ ...formData, parts: [...currentParts, newPart] });
    setSelectedPartId('');
    setSelectedPartQty(1);
    setSelectedPartPrice(0);
  };

  const handleRemovePart = (index: number) => {
    const currentParts = formData.parts ? [...formData.parts] : [];
    currentParts.splice(index, 1);
    setFormData({ ...formData, parts: currentParts });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingOrder) {
      onUpdateOrder({ ...editingOrder, ...formData } as ServiceOrder);
    } else {
      const newOrder: ServiceOrder = {
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        parts: [],
        ...formData,
      } as ServiceOrder;
      onAddOrder(newOrder);
    }
    setIsModalOpen(false);
  };

  const handleMarkAsReady = () => {
     if (editingOrder) {
        const updatedOrder = { ...editingOrder, ...formData, status: OrderStatus.READY };
        onUpdateOrder(updatedOrder as ServiceOrder);
        setFormData(updatedOrder);
        alert("Orden marcada como 'Lista para Entrega'. El cliente ya puede pasar a recoger.");
     }
  };

  const handleDeliverOrder = () => {
    if (editingOrder) {
      if (window.confirm("¿Confirmar entrega al cliente? \n\nEsto finalizará la orden, descontará el inventario y registrará la ganancia.")) {
         const success = onCloseOrder(editingOrder.id);
         if (success) {
           setIsModalOpen(false);
         }
      }
    }
  };

  const selectClient = (client: Client) => {
    setFormData(prev => ({
      ...prev,
      customerName: client.name,
      contactInfo: client.phone || client.email,
      customerId: client.id
    }));
    setShowClientSuggestions(false);
  };

  const statusColors: Record<OrderStatus, string> = {
    [OrderStatus.OPEN]: 'bg-blue-100 text-blue-800',
    [OrderStatus.IN_PROGRESS]: 'bg-yellow-100 text-yellow-800',
    [OrderStatus.WAITING_PARTS]: 'bg-orange-100 text-orange-800',
    [OrderStatus.READY]: 'bg-purple-100 text-purple-800',
    [OrderStatus.CLOSED]: 'bg-emerald-100 text-emerald-800',
    [OrderStatus.CANCELLED]: 'bg-slate-200 text-slate-600',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Órdenes de Servicio</h2>
        <button
          onClick={openNewOrderModal}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-sm transition whitespace-nowrap"
        >
          + Nueva Orden
        </button>
      </div>

      {/* --- FILTERS BAR --- */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Estado</label>
          <select 
            className="w-full p-2 border rounded bg-white text-slate-900 text-sm"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Todos</option>
            {Object.values(OrderStatus).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tipo Dispositivo</label>
          <select 
            className="w-full p-2 border rounded bg-white text-slate-900 text-sm"
            value={filterDeviceType}
            onChange={(e) => setFilterDeviceType(e.target.value)}
          >
            <option value="">Todos</option>
            {availableDeviceTypes.map(type => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>
        <div>
           <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Desde</label>
           <input 
             type="date" 
             className="w-full p-2 border rounded bg-white text-slate-900 text-sm"
             value={filterStartDate}
             onChange={(e) => setFilterStartDate(e.target.value)}
           />
        </div>
        <div>
           <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hasta</label>
           <input 
             type="date" 
             className="w-full p-2 border rounded bg-white text-slate-900 text-sm"
             value={filterEndDate}
             onChange={(e) => setFilterEndDate(e.target.value)}
           />
        </div>
      </div>

      {/* --- ORDERS LIST --- */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredOrders.length === 0 ? (
          <div className="col-span-full text-center py-10 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            No se encontraron órdenes. Intenta cambiar los filtros.
          </div>
        ) : (
          filteredOrders.map((order) => (
            <div key={order.id} 
                onClick={() => openEditOrderModal(order)}
                className={`p-5 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition cursor-pointer flex flex-col justify-between ${
                  order.status === OrderStatus.READY ? 'ring-2 ring-purple-400 bg-purple-50' : 'bg-white'
                }`}>
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${statusColors[order.status]}`}>
                    {order.status}
                  </span>
                  <span className="text-xs text-slate-400">#{order.id.slice(-4)}</span>
                </div>
                <h3 className="font-bold text-slate-800 truncate">{order.customerName}</h3>
                <p className="text-sm text-slate-600 mb-2">{order.deviceType} - {order.deviceModel}</p>
                <p className="text-xs text-slate-500 line-clamp-2 bg-slate-50 p-2 rounded">{order.problemDescription}</p>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-sm">
                <span className="text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</span>
                <span className="font-semibold text-blue-600">
                  ${(order.laborCost + (order.parts?.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0) || 0)).toFixed(2)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl my-8 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
               <h3 className="text-xl font-bold text-slate-800">{editingOrder ? 'Gestionar Orden' : 'Nueva Orden de Servicio'}</h3>
               <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <form id="orderForm" onSubmit={handleSubmit} className="space-y-6">
                
                {/* Customer Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <label className="block text-xs font-bold text-slate-500 uppercase">Cliente</label>
                    <div className="relative">
                        <input 
                        required 
                        type="text" 
                        className="w-full mt-1 p-2 pl-9 border rounded bg-white text-slate-900"
                        value={formData.customerName} 
                        onChange={e => {
                            setFormData({...formData, customerName: e.target.value});
                            setShowClientSuggestions(true);
                        }}
                        onFocus={() => setShowClientSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowClientSuggestions(false), 200)}
                        autoComplete="off"
                        placeholder="Buscar por nombre, tel o email..."
                        />
                        <svg className="w-4 h-4 absolute left-3 top-[18px] text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                    {showClientSuggestions && (filteredClients.length > 0) && (
                      <div className="absolute z-10 w-full bg-white border border-slate-200 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                        {filteredClients.map(client => (
                          <div 
                            key={client.id}
                            className="p-2 hover:bg-blue-50 cursor-pointer border-b border-slate-50 last:border-0"
                            onClick={() => selectClient(client)}
                          >
                            <div className="font-bold text-sm text-slate-900">{client.name}</div>
                            <div className="text-xs text-slate-500">{client.phone} • {client.email}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase">Contacto</label>
                    <input type="text" className="w-full mt-1 p-2 border rounded bg-white text-slate-900"
                      value={formData.contactInfo} onChange={e => setFormData({...formData, contactInfo: e.target.value})}
                      placeholder="Teléfono o Email" />
                  </div>
                </div>

                {/* Device Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase">Dispositivo</label>
                    <select className="w-full mt-1 p-2 border rounded bg-white text-slate-900"
                      value={formData.deviceType} onChange={e => setFormData({...formData, deviceType: e.target.value})}>
                        <option value="">Seleccione...</option>
                        <option value="Laptop">Laptop</option>
                        <option value="Desktop">Desktop PC</option>
                        <option value="Smartphone">Smartphone</option>
                        <option value="Tablet">Tablet</option>
                        <option value="Console">Consola</option>
                        <option value="Other">Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase">Modelo</label>
                    <input type="text" className="w-full mt-1 p-2 border rounded bg-white text-slate-900"
                      value={formData.deviceModel} onChange={e => setFormData({...formData, deviceModel: e.target.value})}
                      placeholder="Ej. MacBook Pro M1" />
                  </div>
                </div>

                {/* Problem & AI Diagnosis */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Problema Reportado</label>
                  <textarea className="w-full p-2 border rounded bg-white h-20 text-sm text-slate-900"
                    value={formData.problemDescription} onChange={e => setFormData({...formData, problemDescription: e.target.value})}
                    placeholder="Describe el fallo..." />
                  
                  <div className="mt-2 flex justify-end">
                    <button type="button" onClick={handleAiDiagnosis} disabled={isAiLoading}
                      className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full flex items-center gap-1 hover:bg-purple-200 transition">
                      {isAiLoading ? 'Analizando...' : '✨ Autodiagnóstico con IA'}
                    </button>
                  </div>
                </div>

                {formData.diagnosis && (
                   <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
                      <h4 className="text-sm font-bold text-purple-800 mb-1">Sugerencia Técnica</h4>
                      <p className="text-sm text-purple-700">{formData.diagnosis}</p>
                   </div>
                )}

                {/* Financials & Status */}
                <div className="border-t border-slate-100 pt-4">
                   <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase">Estado</label>
                        <select className="w-full mt-1 p-2 border rounded bg-white text-slate-900"
                          disabled={editingOrder?.status === OrderStatus.CLOSED}
                          value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as OrderStatus})}>
                            {Object.values(OrderStatus).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase">Mano de Obra ($)</label>
                        <input type="number" step="0.01" className="w-full mt-1 p-2 border rounded bg-white text-slate-900"
                           value={formData.laborCost} onChange={e => setFormData({...formData, laborCost: parseFloat(e.target.value)})} />
                      </div>
                   </div>

                   {/* Parts Selector */}
                   {formData.status !== OrderStatus.CLOSED && (
                    <div className="bg-slate-50 p-4 rounded-lg mb-4">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Agregar Repuestos / Piezas</label>
                        <div className="flex gap-2 items-end">
                          <div className="flex-1">
                            <label className="text-[10px] text-slate-400">Pieza</label>
                            <select className="w-full p-2 border rounded text-sm bg-white text-slate-900"
                                value={selectedPartId} onChange={e => setSelectedPartId(e.target.value)}>
                                <option value="">Seleccionar...</option>
                                {inventory.filter(i => i.stock > 0).map(item => (
                                    <option key={item.id} value={item.id}>{item.name} (Stock: {item.stock})</option>
                                ))}
                            </select>
                          </div>
                          <div className="w-20">
                             <label className="text-[10px] text-slate-400">Cant.</label>
                             <input type="number" min="1" className="w-full p-2 border rounded text-sm bg-white text-slate-900"
                                value={selectedPartQty} onChange={e => setSelectedPartQty(parseInt(e.target.value))} />
                          </div>
                          <div className="w-24">
                             <label className="text-[10px] text-slate-400">Precio Venta</label>
                             <input type="number" step="0.01" className="w-full p-2 border rounded text-sm bg-white text-slate-900"
                                value={selectedPartPrice} onChange={e => setSelectedPartPrice(parseFloat(e.target.value))} />
                          </div>
                          <button type="button" onClick={handleAddPart}
                            className="bg-slate-800 text-white px-3 py-2 rounded text-sm mb-[1px]">Agregar</button>
                        </div>
                    </div>
                   )}

                   {/* Parts List */}
                   {formData.parts && formData.parts.length > 0 && (
                      <table className="w-full text-sm mb-4">
                        <thead className="text-xs text-slate-500 bg-slate-100 uppercase">
                          <tr>
                            <th className="p-2 text-left">Item</th>
                            <th className="p-2 text-center">Cant.</th>
                            <th className="p-2 text-right">Precio</th>
                            <th className="p-2 text-right">Total</th>
                            <th className="p-2 w-10"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {formData.parts.map((part, idx) => (
                            <tr key={idx} className="border-b border-slate-50">
                              <td className="p-2 text-slate-900">{part.name}</td>
                              <td className="p-2 text-center text-slate-900">{part.quantity}</td>
                              <td className="p-2 text-right text-slate-900">${part.unitPrice}</td>
                              <td className="p-2 text-right text-slate-900">${(part.quantity * part.unitPrice).toFixed(2)}</td>
                              <td className="p-2">
                                {formData.status !== OrderStatus.CLOSED && (
                                  <button type="button" onClick={() => handleRemovePart(idx)} className="text-red-500 font-bold">×</button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="font-bold text-slate-900">
                           <tr>
                              <td colSpan={3} className="p-2 text-right">Total Repuestos:</td>
                              <td className="p-2 text-right">
                                ${(formData.parts.reduce((acc, p) => acc + (p.quantity * p.unitPrice), 0)).toFixed(2)}
                              </td>
                              <td></td>
                           </tr>
                        </tfoot>
                      </table>
                   )}
                </div>

              </form>
            </div>

            <div className="p-6 border-t border-slate-100 flex justify-between items-center bg-slate-50 rounded-b-xl">
              <div className="flex gap-2">
                  {editingOrder && editingOrder.status !== OrderStatus.CLOSED && (
                    <>
                       {editingOrder.status !== OrderStatus.READY && (
                           <button type="button" onClick={handleMarkAsReady}
                            className="px-4 py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-lg shadow-sm text-sm font-medium">
                            ✓ Terminar Reparación
                           </button>
                       )}
                       
                       <button type="button" onClick={handleDeliverOrder}
                        className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg shadow-sm text-sm font-medium">
                         📦 Entregar y Cobrar
                       </button>
                    </>
                  )}
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg">Cancelar</button>
                <button form="orderForm" type="submit" className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg shadow-sm">
                    {editingOrder ? 'Guardar Cambios' : 'Crear Orden'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
