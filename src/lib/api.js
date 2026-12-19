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
  getTransactions,
  getOrder,
  updateOrderStatus,
  updateOrderTable,
  setPaymentStatus,
  payTable,
  getBestSellers,
  getSalesSummary,
  askAssistant,
  resetDemoData,
} = import.meta.env.VITE_API_URL ? remote : mock;

// Group order hanya tersedia bila tersambung ke backend (butuh server untuk berbagi pilihan antar-HP)
export const GROUP_ORDER_ENABLED = Boolean(import.meta.env.VITE_API_URL);
export {
  getGroupMembership,
  clearGroupMembership,
  createGroupOrder,
  joinGroupOrder,
  getGroupOrder,
  saveMyGroupItems,
  setGroupReady,
  removeGroupMember,
  cancelGroupOrder,
  checkoutGroupOrder,
} from './remoteApi';
