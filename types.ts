export enum OrderStatus {
  OPEN = 'Abierta',
  IN_PROGRESS = 'En Progreso',
  WAITING_PARTS = 'Esperando Piezas',
  READY = 'Listo para Entrega',
  CLOSED = 'Entregada / Cerrada',
  CANCELLED = 'Cancelada'
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  sku: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  taxId?: string; // RFC, NIF, etc.
}

export interface StockEntryItem {
  itemId: string;
  quantity: number;
  unitCost: number;
}

export interface StockEntry {
  id: string;
  supplierId: string;
  supplierName: string;
  invoiceNumber: string;
  date: string;
  items: StockEntryItem[];
  totalCost: number;
}

export interface OrderPart {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number; // Selling price at time of adding
  unitCost: number; // Cost price at time of adding (for profit calc)
}

export interface ServiceOrder {
  id: string;
  customerId?: string; // Optional link to client
  customerName: string;
  contactInfo: string;
  deviceType: string;
  deviceModel: string;
  problemDescription: string;
  diagnosis?: string;
  status: OrderStatus;
  createdAt: string;
  closedAt?: string;
  parts: OrderPart[];
  laborCost: number;
  technicianNotes?: string;
}

export interface DashboardStats {
  totalRevenue: number;
  totalProfit: number;
  activeOrders: number;
  lowStockItems: number;
}
