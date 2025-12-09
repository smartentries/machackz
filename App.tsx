import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { InventoryView } from './components/InventoryView';
import { OrdersView } from './components/OrdersView';
import { ReportsView } from './components/ReportsView';
import { ClientsView } from './components/ClientsView';
import { SuppliersView } from './components/SuppliersView';
import { PurchasesView } from './components/PurchasesView';
import { InventoryItem, ServiceOrder, OrderStatus, Client, Supplier, StockEntry } from './types';

// Mock Data for initial load
const INITIAL_INVENTORY: InventoryItem[] = [
  { id: '1', name: 'SSD 500GB Kingston', category: 'Almacenamiento', sku: 'SSD-500', costPrice: 35, sellingPrice: 65, stock: 10, minStock: 2 },
  { id: '2', name: 'RAM 8GB DDR4', category: 'Memoria', sku: 'RAM-8GB', costPrice: 25, sellingPrice: 45, stock: 15, minStock: 5 },
  { id: '3', name: 'Pantalla 15.6 LED', category: 'Pantallas', sku: 'SCR-156', costPrice: 80, sellingPrice: 150, stock: 3, minStock: 2 },
  { id: '4', name: 'Pasta Térmica', category: 'Consumibles', sku: 'PAS-001', costPrice: 5, sellingPrice: 15, stock: 20, minStock: 5 },
];

const INITIAL_CLIENTS: Client[] = [
  { id: '1', name: 'Juan Pérez', email: 'juan@email.com', phone: '555-1234', address: 'Calle Principal 123' },
  { id: '2', name: 'Maria Lopez', email: 'maria@email.com', phone: '555-9876', address: 'Av. Central 456' },
];

const INITIAL_SUPPLIERS: Supplier[] = [
  { id: '1', name: 'TechWholesale SA', contactName: 'Carlos Ruiz', email: 'ventas@techwholesale.com', phone: '555-0001', taxId: 'TWH800101' },
  { id: '2', name: 'Componentes Rápidos', contactName: 'Ana Gomez', email: 'ana@compurapido.com', phone: '555-0002', taxId: 'CRA900202' }
];

const INITIAL_ORDERS: ServiceOrder[] = [
  { 
    id: '1001', 
    customerName: 'Juan Pérez', 
    contactInfo: '555-1234', 
    deviceType: 'Laptop', 
    deviceModel: 'Dell Inspiron 15', 
    problemDescription: 'Lento al iniciar, pantalla azul ocasional.',
    status: OrderStatus.IN_PROGRESS,
    createdAt: new Date().toISOString(),
    laborCost: 40,
    parts: [
      { itemId: '1', name: 'SSD 500GB Kingston', quantity: 1, unitPrice: 65, unitCost: 35 }
    ]
  },
  {
    id: '1002',
    customerName: 'Maria Lopez',
    contactInfo: 'maria@email.com',
    deviceType: 'Smartphone',
    deviceModel: 'iPhone 11',
    problemDescription: 'Pantalla rota por caída.',
    status: OrderStatus.OPEN,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    laborCost: 50,
    parts: []
  },
  {
    id: '1000',
    customerName: 'Cliente Anterior',
    contactInfo: '555-9999',
    deviceType: 'Desktop',
    deviceModel: 'HP Pavilion',
    problemDescription: 'Limpieza general y mantenimiento.',
    status: OrderStatus.CLOSED,
    createdAt: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
    closedAt: new Date(Date.now() - 86400000).toISOString(), // Yesterday
    laborCost: 30,
    parts: [
      { itemId: '4', name: 'Pasta Térmica', quantity: 1, unitPrice: 15, unitCost: 5 }
    ]
  }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [orders, setOrders] = useState<ServiceOrder[]>(INITIAL_ORDERS);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [suppliers, setSuppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]); // History of invoices

  // --- Inventory Handlers ---
  const addInventoryItem = (item: InventoryItem) => {
    setInventory([...inventory, item]);
  };

  const updateInventoryItem = (updatedItem: InventoryItem) => {
    setInventory(inventory.map(item => item.id === updatedItem.id ? updatedItem : item));
  };

  const addStockEntry = (entry: StockEntry) => {
    // 1. Save entry history
    setStockEntries([...stockEntries, entry]);

    // 2. Update inventory stock and cost price (Updating to last cost price logic)
    const newInventory = [...inventory];
    entry.items.forEach(entryItem => {
      const idx = newInventory.findIndex(i => i.id === entryItem.itemId);
      if (idx > -1) {
        newInventory[idx].stock += entryItem.quantity;
        newInventory[idx].costPrice = entryItem.unitCost; // Update cost price to latest invoice price
      }
    });
    setInventory(newInventory);
    alert('Entrada de inventario registrada exitosamente.');
  };

  // --- Client Handlers ---
  const addClient = (client: Client) => {
    setClients([...clients, client]);
  };

  const updateClient = (updatedClient: Client) => {
    setClients(clients.map(c => c.id === updatedClient.id ? updatedClient : c));
  };

  // --- Supplier Handlers ---
  const addSupplier = (supplier: Supplier) => {
    setSuppliers([...suppliers, supplier]);
  };

  const updateSupplier = (updatedSupplier: Supplier) => {
    setSuppliers(suppliers.map(s => s.id === updatedSupplier.id ? updatedSupplier : s));
  };

  // --- Order Handlers ---
  const addOrder = (order: ServiceOrder) => {
    setOrders([order, ...orders]);
    setActiveTab('orders'); // switch to list
  };

  const updateOrder = (updatedOrder: ServiceOrder) => {
    setOrders(orders.map(o => o.id === updatedOrder.id ? updatedOrder : o));
  };

  // --- Logic for Closing Order & Deducting Stock ---
  const closeOrder = (orderId: string): boolean => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return false;

    // Deduct stock
    const newInventory = [...inventory];
    let insufficientStock = false;

    // Validate stock first
    order.parts.forEach(part => {
      const itemIndex = newInventory.findIndex(i => i.id === part.itemId);
      if (itemIndex > -1) {
        if (newInventory[itemIndex].stock < part.quantity) {
          insufficientStock = true;
          alert(`Error: No hay suficiente stock de ${part.name} para cerrar la orden.`);
        }
      }
    });

    if (insufficientStock) return false;

    // Apply deduction
    order.parts.forEach(part => {
      const itemIndex = newInventory.findIndex(i => i.id === part.itemId);
      if (itemIndex > -1) {
        newInventory[itemIndex].stock -= part.quantity;
      }
    });

    setInventory(newInventory);
    setOrders(orders.map(o => o.id === orderId ? { ...o, status: OrderStatus.CLOSED, closedAt: new Date().toISOString() } : o));
    return true;
  };

  // --- Dashboard ---
  const renderDashboard = () => {
    const openOrders = orders.filter(o => o.status !== OrderStatus.CLOSED && o.status !== OrderStatus.CANCELLED).length;
    const lowStock = inventory.filter(i => i.stock <= i.minStock).length;
    const closedToday = orders.filter(o => o.status === OrderStatus.CLOSED && new Date(o.closedAt!).toDateString() === new Date().toDateString()).length;

    return (
      <div className="space-y-6">
        <h2 className="text-3xl font-bold text-slate-800">Bienvenido, Técnico 👋</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-blue-600 rounded-xl p-6 text-white shadow-lg shadow-blue-200">
            <h3 className="text-lg font-medium opacity-90">Órdenes Activas</h3>
            <p className="text-4xl font-bold mt-2">{openOrders}</p>
            <button onClick={() => setActiveTab('orders')} className="mt-4 text-sm bg-white/20 px-3 py-1 rounded hover:bg-white/30 transition">Ver Todas</button>
          </div>
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-lg font-medium text-slate-500">Alertas de Stock</h3>
            <p className="text-4xl font-bold mt-2 text-orange-500">{lowStock}</p>
            <button onClick={() => setActiveTab('inventory')} className="mt-4 text-sm text-orange-600 font-medium hover:underline">Revisar Inventario</button>
          </div>
          <div className="bg-emerald-50 rounded-xl p-6 border border-emerald-100 shadow-sm">
            <h3 className="text-lg font-medium text-emerald-800">Cerradas Hoy</h3>
            <p className="text-4xl font-bold mt-2 text-emerald-600">{closedToday}</p>
          </div>
        </div>

        <div className="mt-8">
           <h3 className="text-xl font-bold text-slate-700 mb-4">Actividad Reciente</h3>
           <div className="bg-white rounded-xl shadow-sm border border-slate-200 divide-y divide-slate-100">
             {orders.slice(0, 5).map(order => (
               <div key={order.id} className="p-4 flex justify-between items-center hover:bg-slate-50">
                 <div>
                   <p className="font-bold text-slate-800">{order.customerName}</p>
                   <p className="text-sm text-slate-500">{order.deviceType} - {order.status}</p>
                 </div>
                 <span className="text-sm text-slate-400">{new Date(order.createdAt).toLocaleDateString()}</span>
               </div>
             ))}
           </div>
        </div>
      </div>
    );
  };

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'clients' && (
        <ClientsView
          clients={clients}
          onAddClient={addClient}
          onUpdateClient={updateClient}
        />
      )}
      {activeTab === 'suppliers' && (
        <SuppliersView
          suppliers={suppliers}
          onAddSupplier={addSupplier}
          onUpdateSupplier={updateSupplier}
        />
      )}
      {activeTab === 'inventory' && (
        <InventoryView 
          items={inventory} 
          suppliers={suppliers}
          onAddItem={addInventoryItem} 
          onUpdateItem={updateInventoryItem} 
          onAddStockEntry={addStockEntry}
        />
      )}
      {activeTab === 'orders' && (
        <OrdersView 
          orders={orders} 
          inventory={inventory} 
          clients={clients}
          onAddOrder={addOrder} 
          onUpdateOrder={updateOrder}
          onCloseOrder={closeOrder}
        />
      )}
      {activeTab === 'purchases' && (
        <PurchasesView stockEntries={stockEntries} />
      )}
      {activeTab === 'reports' && (
        <ReportsView orders={orders} inventory={inventory} />
      )}
    </Layout>
  );
};

export default App;
