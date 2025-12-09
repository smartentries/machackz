import React, { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'orders', label: 'Órdenes', icon: '🔧' },
    { id: 'clients', label: 'Clientes', icon: '👥' },
    { id: 'inventory', label: 'Inventario', icon: '📦' },
    { id: 'purchases', label: 'Compras', icon: '🛍️' },
    { id: 'suppliers', label: 'Proveedores', icon: '🚚' },
    { id: 'reports', label: 'Reportes', icon: '📈' },
  ];

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex-shrink-0 hidden md:flex flex-col">
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-blue-400">FixIt Pro AI</h1>
          <p className="text-xs text-slate-400 mt-1">Gestión Inteligente</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                activeTab === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-700">
          <div className="text-xs text-slate-500 text-center">
            &copy; 2024 FixIt Tech
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center">
          <h1 className="text-lg font-bold text-blue-400">FixIt Pro</h1>
          <div className="flex space-x-4">
             {navItems.map((item) => (
                <button 
                  key={item.id} 
                  onClick={() => onTabChange(item.id)}
                  className={`p-2 rounded ${activeTab === item.id ? 'bg-blue-600' : 'text-slate-400'}`}
                >
                  {item.icon}
                </button>
             ))}
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};
