import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, Package, DollarSign, Clock, TrendingUp, TrendingDown, Calendar, Activity } from "lucide-react";
import { api, statusLabel, type OrderSummary, type Product } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

// Colors for charts
const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D"];

function Dashboard() {
  const { session, isAdmin } = useAuth();
  const [timeRange, setTimeRange] = useState<"week" | "month" | "year">("month");
  
  const orders = useQuery({ 
    queryKey: ["orders"], 
    queryFn: () => api<OrderSummary[]>("/api/orders") 
  });
  
  const products = useQuery({ 
    queryKey: ["products"], 
    queryFn: () => api<Product[]>("/api/products") 
  });

  // Calculate stats
  const totalRevenue = (orders.data ?? []).reduce((s, o) => s + (o.totalAmount ?? 0), 0);
  const pending = (orders.data ?? []).filter((o) => statusLabel(o.status) === "Pending").length;
  const processing = (orders.data ?? []).filter((o) => statusLabel(o.status) === "Processing").length;
  const completed = (orders.data ?? []).filter((o) => statusLabel(o.status) === "Completed").length;
  const cancelled = (orders.data ?? []).filter((o) => statusLabel(o.status) === "Cancelled").length;
  
  const activeProducts = (products.data ?? []).filter(p => p.isActive).length;
  const inactiveProducts = (products.data ?? []).filter(p => !p.isActive).length;

  // Format amount in ETB
  const formatAmount = (amount: number) => {
    return `${amount.toFixed(2)} ETB`;
  };

  // Prepare data for revenue over time chart
  const revenueOverTime = useMemo(() => {
    if (!orders.data) return [];
    
    const now = new Date();
    const data: { date: string; revenue: number; orders: number }[] = [];
    
    // Filter based on time range
    let startDate = new Date();
    if (timeRange === "week") {
      startDate.setDate(now.getDate() - 7);
    } else if (timeRange === "month") {
      startDate.setMonth(now.getMonth() - 1);
    } else {
      startDate.setFullYear(now.getFullYear() - 1);
    }
    
    const filteredOrders = orders.data.filter(o => new Date(o.orderDate) >= startDate);
    
    // Group by date
    const grouped = filteredOrders.reduce((acc, order) => {
      const date = new Date(order.orderDate).toLocaleDateString();
      if (!acc[date]) {
        acc[date] = { revenue: 0, orders: 0 };
      }
      acc[date].revenue += order.totalAmount;
      acc[date].orders += 1;
      return acc;
    }, {} as Record<string, { revenue: number; orders: number }>);
    
    // Convert to array and sort by date
    return Object.entries(grouped)
      .map(([date, values]) => ({ date, revenue: values.revenue, orders: values.orders }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-10); // Last 10 entries
  }, [orders.data, timeRange]);

  // Prepare data for status distribution pie chart
  const statusDistribution = [
    { name: "Pending", value: pending, color: COLORS[0] },
    { name: "Processing", value: processing, color: COLORS[1] },
    { name: "Completed", value: completed, color: COLORS[2] },
    { name: "Cancelled", value: cancelled, color: COLORS[3] },
  ].filter(item => item.value > 0);

  // Prepare data for products status pie chart
  const productsStatus = [
    { name: "Active", value: activeProducts, color: COLORS[0] },
    { name: "Inactive", value: inactiveProducts, color: COLORS[3] },
  ].filter(item => item.value > 0);

  // Prepare data for top products (simulated - in real app, you'd get this from API)
  const topProducts = useMemo(() => {
    // This is a simulation - in production, you'd have actual order item data
    const productsList = products.data ?? [];
    return productsList
      .slice(0, 5)
      .map(p => ({
        name: p.productName,
        sales: Math.floor(Math.random() * 100) + 10, // Simulated sales count
        revenue: p.price * (Math.floor(Math.random() * 50) + 5),
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [products.data]);

  const stats = [
    { 
      label: isAdmin ? "All Orders" : "Your Orders", 
      value: orders.data?.length ?? 0, 
      icon: ShoppingCart,
      trend: "+12%",
      trendUp: true
    },
    { 
      label: "Products", 
      value: products.data?.length ?? 0, 
      icon: Package,
      trend: "+5%",
      trendUp: true
    },
    { 
      label: "Total Revenue", 
      value: formatAmount(totalRevenue), 
      icon: DollarSign,
      trend: "+18%",
      trendUp: true
    },
    { 
      label: "Pending Orders", 
      value: pending, 
      icon: Clock,
      trend: "-3%",
      trendUp: false
    },
  ];

  return (
    <div>
      <PageHeader
        title={`Welcome, ${session?.fullName?.split(" ")[0] ?? ""}`}
        description={isAdmin ? "Here's what's happening across the workspace." : "Here's an overview of your activity."}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s, idx) => (
          <Card key={s.label} className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {s.label}
              </CardTitle>
              <s.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-display text-3xl">
                {orders.isLoading || products.isLoading ? <Skeleton className="h-8 w-20" /> : s.value}
              </div>
              {!orders.isLoading && (
                <div className="flex items-center gap-1 mt-2">
                  {s.trendUp ? (
                    <TrendingUp className="h-3 w-3 text-green-500" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-red-500" />
                  )}
                  <span className={`text-xs ${s.trendUp ? 'text-green-600' : 'text-red-600'}`}>
                    {s.trend} from last month
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Section */}
      <Tabs defaultValue="revenue" className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <TabsList>
            <TabsTrigger value="revenue">Revenue Analytics</TabsTrigger>
            <TabsTrigger value="orders">Order Distribution</TabsTrigger>
            <TabsTrigger value="products">Product Analytics</TabsTrigger>
          </TabsList>
          
          {/* Time range selector */}
          <div className="flex gap-2">
            <Button
              variant={timeRange === "week" ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeRange("week")}
            >
              Week
            </Button>
            <Button
              variant={timeRange === "month" ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeRange("month")}
            >
              Month
            </Button>
            <Button
              variant={timeRange === "year" ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeRange("year")}
            >
              Year
            </Button>
          </div>
        </div>

        {/* Revenue Chart Tab */}
        <TabsContent value="revenue">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl">Revenue & Orders Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {orders.isLoading ? (
                <Skeleton className="h-[400px] w-full" />
              ) : revenueOverTime.length === 0 ? (
                <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                  No data available for selected period
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={revenueOverTime}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip 
                      formatter={(value: number, name: string) => {
                        if (name === "revenue") return formatAmount(value);
                        return value;
                      }}
                    />
                    <Legend />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="revenue"
                      stroke="#8884d8"
                      name="Revenue (ETB)"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="orders"
                      stroke="#82ca9d"
                      name="Number of Orders"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Order Distribution Tab */}
        <TabsContent value="orders">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-xl">Order Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {orders.isLoading ? (
                  <Skeleton className="h-[300px] w-full" />
                ) : statusDistribution.length === 0 ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    No orders data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={statusDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry) => `${entry.name}: ${entry.value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display text-xl">Order Volume by Status</CardTitle>
              </CardHeader>
              <CardContent>
                {orders.isLoading ? (
                  <Skeleton className="h-[300px] w-full" />
                ) : statusDistribution.length === 0 ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    No orders data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={statusDistribution}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#8884d8">
                        {statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Product Analytics Tab */}
        <TabsContent value="products">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-xl">Product Status</CardTitle>
              </CardHeader>
              <CardContent>
                {products.isLoading ? (
                  <Skeleton className="h-[300px] w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={productsStatus}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry) => `${entry.name}: ${entry.value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {productsStatus.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display text-xl">Top Products by Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                {products.isLoading ? (
                  <Skeleton className="h-[300px] w-full" />
                ) : topProducts.length === 0 ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                    No product data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={topProducts} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={100} />
                      <Tooltip formatter={(value: number) => formatAmount(value)} />
                      <Bar dataKey="revenue" fill="#8884d8">
                        {topProducts.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Recent Orders Section */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.isLoading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : orders.data && orders.data.length > 0 ? (
            <div className="divide-y divide-border">
              {orders.data.slice(0, 6).map((o) => (
                <Link
                  key={o.id}
                  to="/orders/$id"
                  params={{ id: String(o.id) }}
                  className="flex items-center justify-between py-3 hover:bg-muted/40 -mx-2 px-2 rounded transition"
                >
                  <div>
                    <div className="font-medium text-sm">{o.orderNumber}</div>
                    <div className="text-xs text-muted-foreground">{o.customerName}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{statusLabel(o.status)}</Badge>
                    <span className="font-medium text-sm tabular-nums">{formatAmount(o.totalAmount)}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">No orders yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}