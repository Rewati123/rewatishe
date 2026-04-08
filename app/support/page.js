"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  CreditCard,
  Truck,
  RotateCcw,
  User,
  Search,
  Phone,
  Mail,
  HelpCircle,
  MessageCircle,
  Clock,
  Star,
  ShoppingBag,
  MapPin,
  Settings,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Eye,
  Download,
  FileText,
  Globe,
  Headphones,
  Shield,
  Heart,
  Gift,
  Zap,
  TrendingUp,
  Users,
  Camera,
  Edit,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import {
  formatProductTitle,
  formatButtonText,
  formatLabel,
  formatHeading,
  formatDescription,
} from "@/lib/utils/case-converter";

export default function CustomerSupportPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [faqItems, setFaqItems] = useState([]);
  const [loadingFaq, setLoadingFaq] = useState(false);
  const [topics, setTopics] = useState([]);
  const [activeTopic, setActiveTopic] = useState("");
  const [recentOrders, setRecentOrders] = useState([]);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [activeTab, setActiveTab] = useState("help");
  const [userStats, setUserStats] = useState({});

  // Quick action tiles with enhanced functionality
  const quickActions = [
    {
      id: "track-order",
      title: "Track Your Order",
      icon: Package,
      color: "blue",
      description: "Get real-time updates on your order status",
      path: "/tracking",
      requiresAuth: false,
    },
    {
      id: "returns",
      title: "Returns & Refunds",
      icon: RotateCcw,
      color: "green",
      description: "Start a return, check refund status, or print labels",
      path: "/returns",
      requiresAuth: true,
    },
    {
      id: "orders",
      title: "Your Orders",
      icon: ShoppingBag,
      color: "purple",
      description: "View order history, reorder items, or leave reviews",
      path: "/orders",
      requiresAuth: true,
    },
    {
      id: "payments",
      title: "Payment & Billing",
      icon: CreditCard,
      color: "orange",
      description: "Manage payment methods, view invoices, or resolve charges",
      path: "/settings/billing",
      requiresAuth: true,
    },
    {
      id: "account",
      title: "Account Settings",
      icon: User,
      color: "pink",
      description: "Update profile, security settings, or privacy preferences",
      path: "/settings/account",
      requiresAuth: true,
    },
    {
      id: "shipping",
      title: "Shipping & Delivery",
      icon: Truck,
      color: "indigo",
      description: "Update addresses, delivery preferences, or report issues",
      path: "/settings/addresses",
      requiresAuth: true,
    },
  ];

  // Seller-specific actions
  const sellerActions = [
    {
      id: "seller-dashboard",
      title: "Seller Dashboard",
      icon: TrendingUp,
      color: "blue",
      description: "Manage your shop, view analytics, and track performance",
      path: "/vendor/dashboard",
    },
    {
      id: "manage-orders",
      title: "Manage Orders",
      icon: Package,
      color: "green",
      description: "Process orders, update fulfillment, and handle returns",
      path: "/vendor/orders",
    },
    {
      id: "products",
      title: "Your Products",
      icon: Camera,
      color: "purple",
      description: "Add listings, edit products, and optimize visibility",
      path: "/vendor/products",
    },
    {
      id: "seller-payments",
      title: "Payments & Fees",
      icon: CreditCard,
      color: "orange",
      description: "View earnings, manage payouts, and understand fees",
      path: "/vendor/settings",
    },
  ];

  // Popular help topics
  const helpTopics = [
    { title: "How to place an order", category: "shopping", views: 1250 },
    { title: "Shipping and delivery times", category: "shipping", views: 980 },
    { title: "Return and refund policy", category: "returns", views: 856 },
    { title: "Payment methods accepted", category: "payments", views: 743 },
    { title: "Account security and privacy", category: "account", views: 692 },
    { title: "How to become a seller", category: "selling", views: 634 },
    { title: "Product reviews and ratings", category: "reviews", views: 587 },
    { title: "Subscription and membership", category: "account", views: 523 },
  ];

  // Contact options with availability
  const contactMethods = [
    {
      type: "chat",
      title: "Live Chat",
      description: "Chat with our support team",
      icon: MessageCircle,
      color: "blue",
      availability: "Available 24/7",
      avgResponse: "< 2 minutes",
      action: "Start Chat",
    },
    {
      type: "phone",
      title: "Call Us",
      description: "Speak directly with support",
      icon: Phone,
      color: "green",
      availability: "Mon-Fri 9AM-9PM IST",
      avgResponse: "Immediate",
      action: "Call Now",
      number: "+918448991181",
    },
    {
      type: "email",
      title: "Email Support",
      description: "Get detailed help via email",
      icon: Mail,
      color: "purple",
      availability: "Always available",
      avgResponse: "< 4 hours",
      action: "Send Email",
      email: "info@sheconomy.in",
    },
  ];

  useEffect(() => {
    loadSupportData();
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadSupportData = async () => {
    setLoadingFaq(true);
    try {
      const [{ data: kb }, { data: top }] = await Promise.all([
        supabase
          .from("support_knowledge_base")
          .select("id, title, category, view_count")
          .eq("user_type", "customer")
          .eq("is_active", true)
          .order("view_count", { ascending: false })
          .limit(100),
        supabase
          .from("support_knowledge_base")
          .select("id, title, content, category")
          .eq("user_type", "customer")
          .eq("is_active", true)
          .order("helpful_count", { ascending: false })
          .limit(20),
      ]);

      const topicCounts = new Map();
      (kb || []).forEach((k) =>
        topicCounts.set(k.category, (topicCounts.get(k.category) || 0) + 1),
      );
      setTopics(
        Array.from(topicCounts.entries()).map(([name, count]) => ({
          name,
          count,
        })),
      );
      setFaqItems(
        (top || []).map((d) => ({
          q: d.title,
          a: d.content,
          category: d.category,
        })),
      );
    } finally {
      setLoadingFaq(false);
    }
  };

  const loadUserData = async () => {
    if (!user) return;

    try {
      // Load recent orders
      const { data: orders } = await supabase
        .from("orders")
        .select(
          `
          id, order_number, total_amount, order_status, created_at,
          order_items(listing_id, listings(title))
        `,
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5);

      setRecentOrders(orders || []);

      // Load user stats
      const { data: stats } = await supabase
        .from("orders")
        .select("id, total_amount, order_status")
        .eq("user_id", user.id);

      setUserStats({
        totalOrders: stats?.length || 0,
        totalSpent:
          stats?.reduce((sum, order) => sum + (order.total_amount || 0), 0) ||
          0,
        pendingOrders:
          stats?.filter((o) =>
            ["pending", "confirmed", "shipped"].includes(o.order_status),
          ).length || 0,
      });
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  };

  const handleOrderTrack = async () => {
    if (!orderNumber.trim()) return;
    // Navigate to tracking page with order number
    router.push(`/tracking?order=${orderNumber.trim()}`);
  };

  const handleQuickAction = (action) => {
    if (action.requiresAuth && !user) {
      // Navigate to login with redirect
      router.push("/auth/login?redirect=" + encodeURIComponent(action.path));
      return;
    }
    router.push(action.path);
  };

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (faqItems || []).filter(
      (i) =>
        (!q || i.q.toLowerCase().includes(q)) &&
        (!activeTopic || i.category === activeTopic),
    );
  }, [faqItems, searchQuery, activeTopic]);

  // Search suggestions based on query
  useEffect(() => {
    if (searchQuery.length > 2) {
      const suggestions = [
        ...helpTopics
          .filter((topic) =>
            topic.title.toLowerCase().includes(searchQuery.toLowerCase()),
          )
          .slice(0, 3),
        ...(user
          ? recentOrders.slice(0, 2).map((order) => ({
              title: `Order #${order.order_number}`,
              category: "orders",
              type: "order",
            }))
          : []),
      ];
      setSearchSuggestions(suggestions);
    } else {
      setSearchSuggestions([]);
    }
  }, [searchQuery, helpTopics, recentOrders, user]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-brand-600 to-brand-700 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-4xl lg:text-5xl font-bold mb-4">
              How can we help you today?
            </h1>
            <p className="text-xl text-brand-100 mb-8 max-w-2xl mx-auto">
              Get instant answers, track orders, manage returns, or chat with
              our support team.
            </p>

            {/* Enhanced Search */}
            <div className="max-w-2xl mx-auto relative">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search help topics, orders, returns..."
                  className="w-full pl-12 pr-4 py-4 text-lg border-0 bg-white text-gray-900 rounded-xl shadow-lg focus:outline-none focus:ring-2 focus:ring-white/20"
                />
              </div>

              {/* Search Suggestions */}
              {searchSuggestions.length > 0 && (
                <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border z-10">
                  {searchSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg border-b last:border-b-0"
                      onClick={() => setSearchQuery(suggestion.title)}
                    >
                      <div className="text-gray-900 font-medium">
                        {suggestion.title}
                      </div>
                      <div className="text-sm text-gray-500 capitalize">
                        {suggestion.category}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Order Tracking */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Enter order number to track"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/70 focus:ring-white/20"
                aiEnabled={false}
              />
              <Button
                onClick={handleOrderTrack}
                variant="secondary"
                className="bg-white text-brand-600 hover:bg-gray-100"
              >
                <Package className="w-4 h-4 mr-2" />
                Track Order
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* User Dashboard (if logged in) */}
        {user && (
          <div className="mb-12">
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Welcome back, {user.user_metadata?.full_name || "there"}!
                </h2>
                <Badge
                  variant="secondary"
                  className="bg-green-100 text-green-800"
                >
                  Active Account
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {userStats.totalOrders}
                  </div>
                  <div className="text-sm text-gray-600">Total Orders</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    ₹{userStats.totalSpent}
                  </div>
                  <div className="text-sm text-gray-600">Total Spent</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">
                    {userStats.pendingOrders}
                  </div>
                  <div className="text-sm text-gray-600">Pending Orders</div>
                </div>
              </div>

              {/* Recent Orders */}
              {recentOrders.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-4">Recent Orders</h3>
                  <div className="space-y-3">
                    {recentOrders.slice(0, 3).map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <div className="font-medium">
                            Order #{order.order_number}
                          </div>
                          <div className="text-sm text-gray-600">
                            {order.order_items?.[0]?.listings?.title}
                            {order.order_items?.length > 1 &&
                              ` +${order.order_items.length - 1} more`}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">
                            ₹{order.total_amount}
                          </div>
                          <Badge
                            variant={
                              order.order_status === "delivered"
                                ? "default"
                                : order.order_status === "shipped"
                                  ? "secondary"
                                  : "outline"
                            }
                          >
                            {order.order_status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Support Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-12">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="help">Help Center</TabsTrigger>
            <TabsTrigger value="selling">Selling on SHEconomy</TabsTrigger>
            <TabsTrigger value="contact">Contact Support</TabsTrigger>
          </TabsList>

          <TabsContent value="help" className="space-y-8">
            {/* Quick Actions */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Card
                      key={action.id}
                      className="group hover:shadow-lg transition-all cursor-pointer border-l-4 border-l-transparent hover:border-l-brand-500"
                      onClick={() => handleQuickAction(action)}
                    >
                      <CardContent className="p-6">
                        <div
                          className={`w-12 h-12 rounded-lg mb-4 flex items-center justify-center ${
                            action.color === "blue"
                              ? "bg-blue-100 text-blue-600"
                              : action.color === "green"
                                ? "bg-green-100 text-green-600"
                                : action.color === "purple"
                                  ? "bg-purple-100 text-purple-600"
                                  : action.color === "orange"
                                    ? "bg-orange-100 text-orange-600"
                                    : action.color === "pink"
                                      ? "bg-pink-100 text-pink-600"
                                      : "bg-indigo-100 text-indigo-600"
                          }`}
                        >
                          <Icon className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2 group-hover:text-brand-600 transition-colors">
                          {action.title}
                        </h3>
                        <p className="text-gray-600 text-sm mb-4">
                          {action.description}
                        </p>
                        <div className="flex items-center text-brand-600 text-sm font-medium">
                          Get started <ArrowRight className="w-4 h-4 ml-1" />
                        </div>
                        {action.requiresAuth && !user && (
                          <Badge variant="outline" className="mt-2">
                            Login required
                          </Badge>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Popular Help Topics */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Popular Help Topics
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {helpTopics.map((topic, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-white rounded-lg border hover:shadow-md transition-all cursor-pointer"
                    onClick={() => setSearchQuery(topic.title)}
                  >
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {topic.title}
                      </h3>
                      <p className="text-sm text-gray-500 capitalize">
                        {topic.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center text-sm text-gray-500">
                        <Eye className="w-4 h-4 mr-1" />
                        {topic.views}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="selling" className="space-y-8">
            {/* Seller Actions */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Seller Tools & Support
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {sellerActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Card
                      key={action.id}
                      className="group hover:shadow-lg transition-all cursor-pointer"
                      onClick={() => router.push(action.path)}
                    >
                      <CardContent className="p-6">
                        <div
                          className={`w-12 h-12 rounded-lg mb-4 flex items-center justify-center ${
                            action.color === "blue"
                              ? "bg-blue-100 text-blue-600"
                              : action.color === "green"
                                ? "bg-green-100 text-green-600"
                                : action.color === "purple"
                                  ? "bg-purple-100 text-purple-600"
                                  : "bg-orange-100 text-orange-600"
                          }`}
                        >
                          <Icon className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-semibold mb-2 group-hover:text-brand-600 transition-colors">
                          {action.title}
                        </h3>
                        <p className="text-gray-600 text-sm">
                          {action.description}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Seller Resources */}
            <div className="bg-white rounded-xl shadow-sm border p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6">
                Seller Resources
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h4 className="font-semibold mb-3">Getting Started</h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>
                      <Link
                        href="/help/selling/setup"
                        className="hover:text-brand-600"
                      >
                        Set up your shop
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/help/selling/products"
                        className="hover:text-brand-600"
                      >
                        Add your first product
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/help/selling/policies"
                        className="hover:text-brand-600"
                      >
                        Shop policies
                      </Link>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-3">Managing Orders</h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>
                      <Link
                        href="/help/selling/orders"
                        className="hover:text-brand-600"
                      >
                        Processing orders
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/help/selling/shipping"
                        className="hover:text-brand-600"
                      >
                        Shipping guidelines
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/help/selling/returns"
                        className="hover:text-brand-600"
                      >
                        Handling returns
                      </Link>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-3">Growing Your Business</h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>
                      <Link
                        href="/help/selling/marketing"
                        className="hover:text-brand-600"
                      >
                        Marketing your shop
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/help/selling/analytics"
                        className="hover:text-brand-600"
                      >
                        Understanding analytics
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/help/selling/fees"
                        className="hover:text-brand-600"
                      >
                        Fees and payments
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="contact" className="space-y-8">
            {/* Contact Methods */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Get in Touch
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {contactMethods.map((method) => {
                  const Icon = method.icon;
                  return (
                    <Card
                      key={method.type}
                      className="group hover:shadow-lg transition-all"
                    >
                      <CardContent className="p-6 text-center">
                        <div
                          className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
                            method.color === "blue"
                              ? "bg-blue-100 text-blue-600"
                              : method.color === "green"
                                ? "bg-green-100 text-green-600"
                                : "bg-purple-100 text-purple-600"
                          }`}
                        >
                          <Icon className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">
                          {method.title}
                        </h3>
                        <p className="text-gray-600 mb-4">
                          {method.description}
                        </p>
                        <div className="space-y-2 mb-4">
                          <div className="text-sm text-gray-500">
                            {method.availability}
                          </div>
                          <div className="text-sm font-medium text-gray-700">
                            Response time: {method.avgResponse}
                          </div>
                        </div>
                        {method.type === "phone" ? (
                          <Link
                            href={`tel:${method.number}`}
                            className="block w-full"
                          >
                            <Button className="w-full">{method.action}</Button>
                          </Link>
                        ) : method.type === "email" ? (
                          <Link
                            href={`mailto:${method.email}`}
                            className="block w-full"
                          >
                            <Button className="w-full">{method.action}</Button>
                          </Link>
                        ) : (
                          <Button
                            className="w-full"
                            onClick={() => {
                              if (method.type === "chat") {
                                // Trigger chat widget
                                window.dispatchEvent(
                                  new CustomEvent("openChatWidget"),
                                );
                              }
                            }}
                          >
                            {method.action}
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Support Hours & Information */}
            <div className="bg-white rounded-xl shadow-sm border p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6">
                Support Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h4 className="font-semibold mb-4 flex items-center">
                    <Clock className="w-5 h-5 mr-2 text-brand-600" />
                    Support Hours
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Live Chat:</span>
                      <span className="font-medium">24/7</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Phone Support:</span>
                      <span className="font-medium">Mon-Fri 9AM-9PM IST</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Email Support:</span>
                      <span className="font-medium">24/7</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-4 flex items-center">
                    <Globe className="w-5 h-5 mr-2 text-brand-600" />
                    Other Ways to Reach Us
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div>
                      <strong>Community Forums:</strong>
                      <div>
                        <Link
                          href="/community"
                          className="text-brand-600 hover:underline"
                        >
                          Visit Community
                        </Link>
                      </div>
                    </div>
                    <div>
                      <strong>Social Media:</strong>
                      <div className="flex space-x-4 mt-1">
                        <Link
                          href="#"
                          className="text-brand-600 hover:underline"
                        >
                          Twitter
                        </Link>
                        <Link
                          href="#"
                          className="text-brand-600 hover:underline"
                        >
                          Facebook
                        </Link>
                        <Link
                          href="#"
                          className="text-brand-600 hover:underline"
                        >
                          Instagram
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* FAQ Section */}
        <div className="bg-white rounded-xl shadow-sm border p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Frequently Asked Questions
            </h2>
            {activeTopic && (
              <Button
                variant="outline"
                onClick={() => setActiveTopic("")}
                className="text-sm"
              >
                Clear filter
              </Button>
            )}
          </div>

          {/* Topic filters */}
          <div className="flex flex-wrap gap-2 mb-6">
            {topics.map((t) => (
              <Button
                key={t.name}
                variant={activeTopic === t.name ? "default" : "outline"}
                size="sm"
                onClick={() =>
                  setActiveTopic((prev) => (prev === t.name ? "" : t.name))
                }
                className="text-sm"
              >
                {t.name} ({t.count})
              </Button>
            ))}
          </div>

          {/* FAQ Items */}
          <div className="space-y-6">
            {loadingFaq && <div className="text-gray-500">Loading FAQs...</div>}
            {filteredFaqs.map((item, index) => (
              <div
                key={index}
                className="border-b border-gray-200 pb-6 last:border-b-0"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {item.q}
                </h3>
                <p className="text-gray-600 leading-relaxed">{item.a}</p>
                <div className="flex items-center justify-between mt-4">
                  <Badge variant="secondary" className="text-xs">
                    {item.category}
                  </Badge>
                  <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm">
                      <Heart className="w-4 h-4 mr-1" />
                      Helpful
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {!loadingFaq && filteredFaqs.length === 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">
                  No results found. Try adjusting your search or browse our help
                  topics.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
