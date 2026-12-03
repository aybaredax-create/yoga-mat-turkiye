import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CATALOG_PRODUCTS, CatalogProduct, MatEndShape } from '../data/catalog';

export interface UserProfile {
  id: string;
  name: string;
  surname: string;
  email: string;
  phone: string;
  companyName: string;
  taxInfo: string;
  country: string;
  deliveryAddress: string;
  addresses: { id: string; label: string; address: string; city: string; country: string }[];
  consentKvkk: boolean;
  consentMarketing: boolean;
  verified: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  color: string;
  customLogo: boolean;
  endShape?: MatEndShape;
}

export interface DepotRecord {
  id: string;
  name: string;
  replenishmentFrequency: 'monthly' | 'every_2_months' | 'every_3_months' | 'every_6_months' | 'yearly' | 'custom';
  customDays?: number;
  nextReminderDate: string;
  items: { productId: string; quantity: number; color?: string; customLogo?: boolean }[];
  updatedAt: string;
}

export interface SavedPackage {
  id: string;
  name: string;
  notes: string;
  items: { productId: string; quantity: number; color?: string; customLogo?: boolean }[];
  createdAt: string;
}

export interface QuoteRecord {
  id: string;
  referenceCode: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  items: { productId: string; productName: string; quantity: number; color?: string; logo?: boolean }[];
  logoRequested: boolean;
  customizationNotes: string;
  deliveryCountry: string;
  notes: string;
  requestType: 'Kurumsal' | 'Paket' | 'Bireysel';
  status: string;
  createdAt: string;
}

export interface SourcingRecord {
  id: string;
  referenceCode: string;
  productName: string;
  quantity: string;
  color: string;
  size: string;
  brand: string;
  logoRequested: boolean;
  deliveryCountry: string;
  status: string;
  createdAt: string;
}

export interface SampleRecord {
  id: string;
  referenceCode: string;
  productId: string;
  productName: string;
  company: string;
  deliveryAddress: string;
  status: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  referenceCode: string;
  items: { productId: string; productName: string; quantity: number }[];
  status: string;
  createdAt: string;
}

interface AppContextValue {
  token: string | null;
  user: UserProfile | null;
  favorites: string[];
  cart: CartItem[];
  depots: DepotRecord[];
  packages: SavedPackage[];
  quotes: QuoteRecord[];
  sourcingRequests: SourcingRecord[];
  sampleRequests: SampleRecord[];
  orders: OrderRecord[];
  toastMessage: string | null;
  authModalOpen: boolean;
  cartDrawerOpen: boolean;
  accountModalOpen: boolean;
  accountInitialTab: string;
  sourcingModalOpen: boolean;
  quoteModalOpen: boolean;
  aiDrawerOpen: boolean;
  setAuthModalOpen: (v: boolean) => void;
  setCartDrawerOpen: (v: boolean) => void;
  setAccountModalOpen: (v: boolean, tab?: string) => void;
  setSourcingModalOpen: (v: boolean) => void;
  setQuoteModalOpen: (v: boolean) => void;
  setAiDrawerOpen: (v: boolean) => void;
  showToast: (msg: string) => void;
  loginWithToken: (token: string, user: UserProfile) => void;
  logout: () => void;
  refreshDashboard: () => Promise<void>;
  toggleFavorite: (productId: string) => Promise<void>;
  addToCart: (
    product: CatalogProduct,
    quantity?: number,
    color?: string,
    customLogo?: boolean,
    endShape?: MatEndShape
  ) => void;
  updateCartQty: (productId: string, quantity: number, color?: string, endShape?: MatEndShape) => void;
  removeFromCart: (productId: string, color?: string, endShape?: MatEndShape) => void;
  clearCart: () => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Token kept strictly in React memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [depots, setDepots] = useState<DepotRecord[]>([]);
  const [packages, setPackages] = useState<SavedPackage[]>([]);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [sourcingRequests, setSourcingRequests] = useState<SourcingRecord[]>([]);
  const [sampleRequests, setSampleRequests] = useState<SampleRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpenState] = useState(false);
  const [accountInitialTab, setAccountInitialTab] = useState('profilim');
  const [sourcingModalOpen, setSourcingModalOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return fetch(url, { ...options, headers });
    },
    [token]
  );

  const refreshDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/account/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user);
      setFavorites(data.favorites || []);
      setDepots(data.depots || []);
      setPackages(data.packages || []);
      setQuotes(data.quotes || []);
      setSourcingRequests(data.sourcingRequests || []);
      setSampleRequests(data.sampleRequests || []);
      setOrders(data.orders || []);
    } catch {
      // silent network retry handled by user action
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      refreshDashboard();
    }
  }, [token, refreshDashboard]);

  const loginWithToken = useCallback((newToken: string, newUser: UserProfile) => {
    setToken(newToken);
    setUser(newUser);
    setAuthModalOpen(false);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setFavorites([]);
    setDepots([]);
    setPackages([]);
    setQuotes([]);
    setSourcingRequests([]);
    setSampleRequests([]);
    setOrders([]);
    setAccountModalOpenState(false);
    showToast('Hesabınızdan çıkış yapıldı.');
  }, [showToast]);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!token) {
        // Allow local guest toggle and prompt gentle login notice
        setFavorites((prev) =>
          prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
        );
        showToast('Favorilere eklendi. Kalıcı olarak kaydetmek için hesabınıza giriş yapabilirsiniz.');
        return;
      }
      const res = await apiFetch('/api/favorites/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        const data = await res.json();
        setFavorites(data.favorites || []);
      }
    },
    [token, apiFetch, showToast]
  );

  const addToCart = useCallback(
    (
      product: CatalogProduct,
      quantity = 1,
      color?: string,
      customLogo = false,
      endShape?: MatEndShape
    ) => {
      const chosenColor = color || product.colors[0]?.name || 'Standart';
      const chosenShape: MatEndShape | undefined = product.supportsOvalEnds
        ? endShape || 'rect'
        : undefined;
      setCart((prev) => {
        const existing = prev.find(
          (i) =>
            i.productId === product.id &&
            i.color === chosenColor &&
            (i.endShape || undefined) === chosenShape
        );
        if (existing) {
          return prev.map((i) =>
            i.productId === product.id &&
            i.color === chosenColor &&
            (i.endShape || undefined) === chosenShape
              ? { ...i, quantity: i.quantity + quantity, customLogo: i.customLogo || customLogo }
              : i
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            quantity,
            color: chosenColor,
            customLogo,
            endShape: chosenShape,
          },
        ];
      });
      showToast(`${product.name} sepete eklendi.`);
    },
    [showToast]
  );

  const updateCartQty = useCallback(
    (productId: string, quantity: number, color?: string, endShape?: MatEndShape) => {
      const matchesLine = (i: CartItem) =>
        i.productId === productId &&
        (color === undefined || i.color === color) &&
        (endShape === undefined || i.endShape === endShape);

      if (quantity <= 0) {
        setCart((prev) => prev.filter((i) => !matchesLine(i)));
        return;
      }
      setCart((prev) => prev.map((i) => (matchesLine(i) ? { ...i, quantity } : i)));
    },
    []
  );

  const removeFromCart = useCallback(
    (productId: string, color?: string, endShape?: MatEndShape) => {
      setCart((prev) =>
        prev.filter(
          (i) =>
            !(
              i.productId === productId &&
              (color === undefined || i.color === color) &&
              (endShape === undefined || i.endShape === endShape)
            )
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => setCart([]), []);

  const setAccountModalOpen = useCallback((v: boolean, tab?: string) => {
    if (tab) setAccountInitialTab(tab);
    setAccountModalOpenState(v);
  }, []);

  // Ensure product lookups are valid
  useEffect(() => {
    const validIds = new Set(CATALOG_PRODUCTS.map((p) => p.id));
    setCart((prev) => prev.filter((c) => validIds.has(c.productId)));
  }, []);

  return (
    <AppContext.Provider
      value={{
        token,
        user,
        favorites,
        cart,
        depots,
        packages,
        quotes,
        sourcingRequests,
        sampleRequests,
        orders,
        toastMessage,
        authModalOpen,
        cartDrawerOpen,
        accountModalOpen,
        accountInitialTab,
        sourcingModalOpen,
        quoteModalOpen,
        aiDrawerOpen,
        setAuthModalOpen,
        setCartDrawerOpen,
        setAccountModalOpen,
        setSourcingModalOpen,
        setQuoteModalOpen,
        setAiDrawerOpen,
        showToast,
        loginWithToken,
        logout,
        refreshDashboard,
        toggleFavorite,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        apiFetch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
