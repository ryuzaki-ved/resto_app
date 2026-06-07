// Central configuration — edit here to customize the app globally
export const APP_CONFIG = {
  APP_NAME: 'Danapani',
  APP_LOGO: '🍽️',
  APP_TAGLINE: 'Restaurant Management Platform',
  APP_VERSION: '1.0.0',
  API_BASE_URL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : 'http://localhost:5000/api',
  SOCKET_URL: import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : 'http://localhost:5000',
  THEME: {
    primary: '#4A0E0E',
    accent: '#D4AF37',
    background: '#FFF8F0',
    surface: '#FFFFFF',
    text: '#1a1a1a',
    textMuted: '#6b5b4f'
  },
  USER_ROLES: {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    WAITER: 'waiter',
    KITCHEN: 'kitchen_staff'
  },
  ROLE_LABELS: {
    super_admin: 'Super Admin',
    admin: 'Admin',
    waiter: 'Waiter',
    kitchen_staff: 'Kitchen'
  },

  // ✅ Updated — Package A, B, C
  SUBSCRIPTION_PLANS: [
    {
      id: 'package_a',
      name: 'Package A',
      packageType: 'A',
      price: null, // TBD
      period: 'month',
      tagline: 'Perfect for small restaurants',
      features: [
        'Up to 20 Staff Members',
        'Up to 50 Menu Items',
        'Up to 10 Tables',
        'Kitchen Display System',
        'Order Management',
        'Billing & Invoicing',
        'Basic Dashboard',
        'Email Support'
      ],
      limits: {
        userLimit: 20,
        menuItemLimit: 50,
        tableLimit: 10
      },
      highlights: {
        databaseAccess: true,
        orderManagement: true,
        kitchenDisplay: true,
        hasReports: false,
        hasOnlineOrdering: false,
        hasInventory: false,
        hasPrioritySupport: false
      }
    },
    {
      id: 'package_b',
      name: 'Package B',
      packageType: 'B',
      price: null, // TBD
      period: 'month',
      tagline: 'Perfect for medium restaurants',
      recommended: true,
      features: [
        'Everything in Package A',
        'Up to 50 Staff Members',
        'Up to 150 Menu Items',
        'Up to 30 Tables',
        'Reports & Analytics',
        'Inventory Management',
        'Priority Support'
      ],
      limits: {
        userLimit: 50,
        menuItemLimit: 150,
        tableLimit: 30
      },
      highlights: {
        databaseAccess: true,
        orderManagement: true,
        kitchenDisplay: true,
        hasReports: true,
        hasOnlineOrdering: false,
        hasInventory: true,
        hasPrioritySupport: false
      }
    },
    {
      id: 'package_c',
      name: 'Package C',
      packageType: 'C',
      price: null, // TBD
      period: 'month',
      tagline: 'Perfect for large restaurants & chains',
      features: [
        'Everything in Package B',
        'Unlimited Staff Members',
        'Unlimited Menu Items',
        'Unlimited Tables',
        'Online Ordering',
        'Multi-location Support',
        'Advanced Analytics',
        'API Access',
        '24/7 Priority Support',
        'White-label Customization'
      ],
      limits: {
        userLimit: 999,
        menuItemLimit: 999,
        tableLimit: 999
      },
      highlights: {
        databaseAccess: true,
        orderManagement: true,
        kitchenDisplay: true,
        hasReports: true,
        hasOnlineOrdering: true,
        hasInventory: true,
        hasPrioritySupport: true,
        multiLocation: true
      }
    }
  ],

  PAYMENT_METHODS: [
    { id: 'qrcode', name: 'QR Code', description: 'Scan auto-generated QR to pay' },
    { id: 'upi', name: 'UPI Apps', description: 'Pay via GPay, PhonePe, Paytm & more' },
    { id: 'netbanking', name: 'Net Banking', description: 'Transfer from your bank account' }
  ],

  COLOR_PRESETS: {
    backgrounds: ['#FFF8F0', '#ffffff', '#f5f0eb', '#faf5ff', '#f0fdf4', '#eff6ff', '#1a1a2e'],
    primary: ['#4A0E0E', '#1e3a5f', '#065f46', '#7c2d12', '#4c1d95', '#0f766e', '#be123c'],
    accent: ['#D4AF37', '#c9a227', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6']
  },

  // ✅ New — Order status labels
  ORDER_STATUS: {
    pending: { label: 'Pending', color: '#f59e0b' },
    confirmed: { label: 'Confirmed', color: '#3b82f6' },
    preparing: { label: 'Preparing', color: '#8b5cf6' },
    ready: { label: 'Ready', color: '#10b981' },
    served: { label: 'Served', color: '#6b7280' },
    cancelled: { label: 'Cancelled', color: '#ef4444' },
    billed: { label: 'Billed', color: '#4A0E0E' }
  },

  // ✅ New — Tax rate
  TAX_RATE: 0.09 // 9% GST
};

export const getRedirectPath = (user, business) => {
  if (!user) return '/login';
  if (user.role === 'super_admin') return '/super-admin';
  if (user.role === 'waiter') return '/waiter';
  if (user.role === 'kitchen_staff') return '/kitchen';
  if (user.role === 'admin') {
    const hasSub =
      business?.currentSubscription?.id ||
      business?.currentSubscription?.name ||
      business?.isDemo;
    return hasSub ? '/dashboard' : '/subscription';
  }
  return '/dashboard';
};

export const applyThemeToDocument = (theme) => {
  const t = theme || APP_CONFIG.THEME;
  const root = document.documentElement;
  root.style.setProperty('--primary-color', t.primaryColor || t.primary);
  root.style.setProperty('--accent-color', t.accentColor || t.accent);
  root.style.setProperty('--background-color', t.backgroundColor || t.background);
  root.style.setProperty('--surface-color', '#ffffff');
};

export default APP_CONFIG;