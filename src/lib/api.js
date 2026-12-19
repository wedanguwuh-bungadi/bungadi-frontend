// Pakai backend asli (bungadi-backend) bila VITE_API_URL diisi; tanpa itu jalan dengan data demo di browser.
import * as mock from './mockApi';
import * as remote from './remoteApi';

export const {
  subscribe,
  getStaffSession,
  loginStaff,
  logoutStaff,
  getMenu,
  saveMenuItem,
  deleteMenuItem,
  getTables,
  getTable,
  addTable,
  renameTable,
  getSettings,
  saveSettings,
  deleteTable,
  createOrder,
  getOrders,
  getOrder,
  updateOrderStatus,
  updateOrderTable,
  setPaymentStatus,
  payTable,
  setOrderSplit,
  getBestSellers,
  getSalesSummary,
  askAssistant,
  resetDemoData,
} = import.meta.env.VITE_API_URL ? remote : mock;
