import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Search,
  UserCircle,
  LogOut,
  Package,
  ShoppingBag,
  Layers,
  Tag,
  Users,
  ChevronDown,
  X,
  AlertTriangle,
  Clock,
  CheckCircle,
  LoaderCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import API from "../Services/api";

const getArray = (data, key) => {
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data)) return data;
  return [];
};

const Header = () => {
  const navigate = useNavigate();

  // Admin information
  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("adminUser") || "{}");
    } catch {
      return {};
    }
  });

  // Dropdown states
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Search
  const [searchTerm, setSearchTerm] = useState("");

  // Backend data
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [notificationError, setNotificationError] = useState("");

  // ==========================================
  // FETCH ADMIN AND STORE DATA
  // ==========================================

  useEffect(() => {
    let active = true;

    const fetchHeaderData = async () => {
      try {
        setLoading(true);
        setNotificationError("");

        const results = await Promise.allSettled([
          API.get("/products"),
          API.get("/orders/admin/all"),
          API.get("/categories"),
          API.get("/brands"),
          API.get("/users/admin/customers"),
          API.get("/users/profile"),
        ]);

        if (!active) return;

        const [
          productResult,
          orderResult,
          categoryResult,
          brandResult,
          customerResult,
          profileResult,
        ] = results;

        if (productResult.status === "fulfilled") {
          setProducts(getArray(productResult.value.data, "products"));
        }

        if (orderResult.status === "fulfilled") {
          setOrders(getArray(orderResult.value.data, "orders"));
        }

        if (categoryResult.status === "fulfilled") {
          setCategories(getArray(categoryResult.value.data, "categories"));
        }

        if (brandResult.status === "fulfilled") {
          setBrands(getArray(brandResult.value.data, "brands"));
        }

        if (customerResult.status === "fulfilled") {
          setCustomers(getArray(customerResult.value.data, "customers"));
        }

        // Get actual logged-in admin profile
        if (profileResult.status === "fulfilled") {
          const user = profileResult.value.data?.user;

          if (user) {
            setAdmin(user);
            localStorage.setItem("adminUser", JSON.stringify(user));
          }
        }

        // Notification data requires orders and products
        if (
          productResult.status === "rejected" &&
          orderResult.status === "rejected"
        ) {
          setNotificationError("Unable to load order and stock alerts.");
        }
      } catch (error) {
        console.error("Header loading error:", error);

        if (active) {
          setNotificationError("Unable to load store information.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchHeaderData();

    return () => {
      active = false;
    };
  }, []);

  // ==========================================
  // PRODUCT STOCK CALCULATION
  // ==========================================

  const getProductStock = (product) => {
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      return product.variants.reduce(
        (total, variant) => total + Number(variant.stock || 0),
        0,
      );
    }

    return Number(product.stock || 0);
  };

  // ==========================================
  // REAL STORE NOTIFICATIONS
  // ==========================================

  const notifications = useMemo(() => {
    const orderAlerts = orders
      .filter((order) =>
        ["pending", "processing"].includes(
          String(order.status || "").toLowerCase(),
        ),
      )
      .map((order) => ({
        id: `order-${order._id}`,
        type: "order",
        title: "Order needs attention",
        message: `Order #${String(order._id).slice(-6)} is ${order.status}.`,
        date: order.createdAt,
        path: "/admin/orders",
      }));

    const stockAlerts = products
      .map((product) => ({
        product,
        stock: getProductStock(product),
      }))
      .filter(({ stock }) => stock <= 5)
      .map(({ product, stock }) => ({
        id: `stock-${product._id}`,
        type: "stock",
        title: stock === 0 ? "Out of stock" : "Low stock alert",
        message: `${product.name || "Product"} - ${stock} units remaining.`,
        date: product.updatedAt || product.createdAt,
        path: "/admin/products",
      }));

    return [...orderAlerts, ...stockAlerts].sort(
      (a, b) =>
        new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime(),
    );
  }, [orders, products]);

  // ==========================================
  // GLOBAL SEARCH
  // ==========================================

  const searchResults = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return [];

    const items = [
      ...products.map((item) => ({
        id: item._id,
        name: item.name || "Unnamed Product",
        subtitle: "Product",
        icon: Package,
        path: "/admin/products",
      })),

      ...orders.map((item) => ({
        id: item._id,
        name: `Order #${String(item._id).slice(-6)}`,
        subtitle: `Order - ${item.status || "Pending"}`,
        icon: ShoppingBag,
        path: "/admin/orders",
      })),

      ...categories.map((item) => ({
        id: item._id,
        name: item.name || "Unnamed Category",
        subtitle: "Category",
        icon: Layers,
        path: "/admin/categories",
      })),

      ...brands.map((item) => ({
        id: item._id,
        name: item.name || "Unnamed Brand",
        subtitle: "Brand",
        icon: Tag,
        path: "/admin/brands",
      })),

      ...customers.map((item) => ({
        id: item._id,
        name: item.name || "Unnamed Customer",
        subtitle: item.email || "Customer",
        icon: Users,
        path: `/admin/customers/${item._id}`,
      })),
    ];

    return items
      .filter((item) =>
        `${item.name} ${item.subtitle}`.toLowerCase().includes(term),
      )
      .slice(0, 10);
  }, [searchTerm, products, orders, categories, brands, customers]);

  // ==========================================
  // CLOSE ALL DROPDOWNS
  // ==========================================

  const closeMenus = () => {
    setSearchOpen(false);
    setNotificationOpen(false);
    setProfileOpen(false);
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");

    closeMenus();

    navigate("/admin/login", {
      replace: true,
    });
  };

  return (
    <header className="min-h-[80px] bg-white border-b border-gray-200 px-5 md:px-8 flex items-center justify-between gap-4 relative z-40">
      {/* WELCOME */}
      <div>
        <h2 className="text-lg md:text-xl font-semibold text-[#421713]">
          Welcome to CHRONOS
        </h2>

        <p className="text-xs md:text-sm text-gray-500">
          Manage your luxury store
        </p>
      </div>

      {/* HEADER ACTIONS */}
      <div className="flex items-center gap-3 md:gap-6">
        {/* ================================= */}
        {/* SEARCH */}
        {/* ================================= */}

        <div className="relative">
          <button
            onClick={() => {
              setSearchOpen(!searchOpen);
              setNotificationOpen(false);
              setProfileOpen(false);
              setSearchTerm("");
            }}
            title="Search store"
            className="p-2 rounded-full text-gray-500 hover:bg-[#F8F5EF] hover:text-[#421713] transition"
          >
            <Search size={21} />
          </button>

          {searchOpen && (
            <div className="absolute right-0 top-14 w-[300px] sm:w-[380px] bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
              <div className="p-3 border-b flex items-center gap-2">
                <Search size={18} className="text-gray-400" />

                <input
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search your store..."
                  className="flex-1 outline-none text-sm text-gray-700"
                />

                <button
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchTerm("");
                  }}
                >
                  <X size={18} className="text-gray-400" />
                </button>
              </div>

              <div className="max-h-[350px] overflow-y-auto p-2">
                {!searchTerm.trim() && (
                  <div className="py-8 text-center">
                    <Search size={26} className="mx-auto text-gray-300 mb-2" />

                    <p className="text-sm text-gray-400">
                      Search products, orders, customers, categories and brands.
                    </p>
                  </div>
                )}

                {searchTerm.trim() && searchResults.length === 0 && (
                  <p className="text-sm text-center text-gray-400 py-8">
                    No matching results found.
                  </p>
                )}

                {searchResults.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={`${item.subtitle}-${item.id}`}
                      onClick={() => {
                        navigate(item.path);
                        closeMenus();
                        setSearchTerm("");
                      }}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-[#F8F5EF] text-left transition"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#F8F5EF] flex items-center justify-center text-[#421713] shrink-0">
                        <Icon size={19} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#421713] truncate">
                          {item.name}
                        </p>

                        <p className="text-xs text-gray-400 truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ================================= */}
        {/* NOTIFICATIONS */}
        {/* ================================= */}

        <div className="relative">
          <button
            onClick={() => {
              setNotificationOpen(!notificationOpen);
              setSearchOpen(false);
              setProfileOpen(false);
            }}
            title="Notifications"
            className="relative p-2 rounded-full text-gray-500 hover:bg-[#F8F5EF] hover:text-[#421713] transition"
          >
            <Bell size={21} />

            {!loading && notifications.length > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
            )}
          </button>

          {notificationOpen && (
            <div className="absolute right-0 top-14 w-[300px] sm:w-[360px] bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
              <div className="px-4 py-4 border-b flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-[#421713]">
                    Notifications
                  </h3>

                  <p className="text-xs text-gray-400 mt-1">
                    Your store activity and alerts
                  </p>
                </div>

                <span className="text-xs bg-[#F8F5EF] text-[#421713] px-3 py-1 rounded-full">
                  {notifications.length} Alerts
                </span>
              </div>

              <div className="max-h-[350px] overflow-y-auto">
                {loading && (
                  <div className="py-10 flex justify-center">
                    <LoaderCircle
                      className="animate-spin text-[#421713]"
                      size={25}
                    />
                  </div>
                )}

                {!loading && notificationError && (
                  <p className="text-sm text-red-500 text-center p-6">
                    {notificationError}
                  </p>
                )}

                {!loading &&
                  !notificationError &&
                  notifications.length === 0 && (
                    <div className="py-10 text-center">
                      <CheckCircle
                        size={32}
                        className="mx-auto text-green-500 mb-3"
                      />

                      <p className="text-sm font-semibold text-[#421713]">
                        All caught up!
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        No pending order or stock alerts.
                      </p>
                    </div>
                  )}

                {!loading &&
                  !notificationError &&
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        navigate(item.path);
                        closeMenus();
                      }}
                      className="w-full flex gap-3 p-4 border-b border-gray-100 hover:bg-[#F8F5EF] text-left transition"
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          item.type === "stock"
                            ? "bg-red-50 text-red-500"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {item.type === "stock" ? (
                          <AlertTriangle size={19} />
                        ) : (
                          <Clock size={19} />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#421713]">
                          {item.title}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {item.message}
                        </p>
                      </div>
                    </button>
                  ))}
              </div>

              <div className="p-3 bg-[#F8F5EF] text-center">
                <p className="text-[11px] text-gray-500">
                  Alerts are generated from your store data.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ================================= */}
        {/* ADMIN PROFILE */}
        {/* ================================= */}

        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen(!profileOpen);
              setSearchOpen(false);
              setNotificationOpen(false);
            }}
            className="flex items-center gap-2 md:gap-3 text-left"
          >
            <UserCircle size={34} className="text-[#421713] shrink-0" />

            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-[#421713]">
                {admin.name || "Admin"}
              </p>

              <p className="text-xs text-gray-500">Administrator</p>
            </div>

            <ChevronDown size={15} className="text-gray-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-14 w-[260px] bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
              {/* ADMIN DETAILS */}

              <div className="p-4 bg-[#F8F5EF]">
                <div className="flex items-center gap-3">
                  <UserCircle size={38} className="text-[#421713]" />

                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#421713] truncate">
                      {admin.name || "Admin"}
                    </p>

                    <p className="text-xs text-gray-500 truncate">
                      {admin.email || "Admin account"}
                    </p>
                  </div>
                </div>

                <span className="inline-block mt-3 text-xs bg-white text-[#421713] px-3 py-1 rounded-full">
                  {admin.role || "Administrator"}
                </span>
              </div>

              {/* PROFILE MENU */}

              <div className="p-2">
                <div className="px-3 py-2">
                  <p className="text-xs text-gray-400">Account status</p>

                  <p className="text-sm text-green-600 font-medium mt-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-2" />
                    Logged in
                  </p>
                </div>

                <div className="border-t border-gray-100 my-2" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-red-600 hover:bg-red-50 transition text-sm font-medium"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
