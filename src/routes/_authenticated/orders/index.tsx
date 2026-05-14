import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { 
  Plus, Search, Filter, X, ChevronLeft, ChevronRight, 
  ChevronsLeft, ChevronsRight, Calendar, DollarSign, 
  User, Hash, ArrowUpDown, Eye, Clock, CheckCircle, XCircle 
} from "lucide-react";
import { useState, useMemo } from "react";
import { api, statusLabel, type OrderSummary } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/lib/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/orders/")({ component: OrdersPage });

const statusVariant = (s: string): "default" | "secondary" | "outline" | "destructive" => {
  if (s === "Completed") return "default";
  if (s === "Cancelled") return "destructive";
  if (s === "Processing") return "secondary";
  return "outline";
};

const statusIcons: Record<string, JSX.Element> = {
  "Completed": <CheckCircle className="h-3 w-3" />,
  "Processing": <Clock className="h-3 w-3" />,
  "Cancelled": <XCircle className="h-3 w-3" />,
  "Pending": <Clock className="h-3 w-3" />,
};

function OrdersPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [minAmount, setMinAmount] = useState<string>("");
  const [maxAmount, setMaxAmount] = useState<string>("");
  const [customerFilter, setCustomerFilter] = useState<string>("all");
  
  // Sorting states
  const [sortBy, setSortBy] = useState<keyof OrderSummary>("orderDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const { data, isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: () => api<OrderSummary[]>("/api/orders"),
  });

  // Get unique customers for filter
  const uniqueCustomers = useMemo(() => {
    if (!data) return [];
    const customers = new Set(data.map(o => o.customerName));
    return Array.from(customers).sort();
  }, [data]);

  // Filter and sort orders
  const filteredOrders = useMemo(() => {
    if (!data) return [];
    
    let filtered = [...data];
    
    // Search filter (order number or customer name)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(o => 
        o.orderNumber.toLowerCase().includes(term) ||
        o.customerName.toLowerCase().includes(term) ||
        (isAdmin && o.userEmail?.toLowerCase().includes(term))
      );
    }
    
    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(o => statusLabel(o.status) === statusFilter);
    }
    
    // Date range filter
    if (dateRange.from) {
      filtered = filtered.filter(o => new Date(o.orderDate) >= dateRange.from!);
    }
    if (dateRange.to) {
      const toDate = new Date(dateRange.to);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(o => new Date(o.orderDate) <= toDate);
    }
    
    // Amount range filter
    if (minAmount) {
      filtered = filtered.filter(o => o.totalAmount >= parseFloat(minAmount));
    }
    if (maxAmount) {
      filtered = filtered.filter(o => o.totalAmount <= parseFloat(maxAmount));
    }
    
    // Customer filter
    if (customerFilter && customerFilter !== "all") {
      filtered = filtered.filter(o => o.customerName === customerFilter);
    }
    
    // Sorting
    filtered.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      if (sortBy === "orderDate") {
        aVal = new Date(a.orderDate).getTime();
        bVal = new Date(b.orderDate).getTime();
      }
      
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortOrder === "asc" 
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
      }
      
      return 0;
    });
    
    return filtered;
  }, [data, searchTerm, statusFilter, dateRange, minAmount, maxAmount, customerFilter, sortBy, sortOrder, isAdmin]);

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredOrders.slice(start, end);
  }, [filteredOrders, currentPage, itemsPerPage]);

  // Reset page when filters change
  const handleFilterChange = () => setCurrentPage(1);

  // Clear all filters
  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setDateRange({ from: undefined, to: undefined });
    setMinAmount("");
    setMaxAmount("");
    setCustomerFilter("all");
    setCurrentPage(1);
  };

  // Active filters count
  const activeFiltersCount = [
    searchTerm,
    statusFilter !== "all",
    dateRange.from || dateRange.to,
    minAmount || maxAmount,
    customerFilter !== "all"
  ].filter(Boolean).length;

  // Handle sort
  const handleSort = (column: keyof OrderSummary) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder(column === "orderDate" ? "desc" : "asc");
    }
  };

  // Get status badge with icon
  const StatusBadge = ({ orderStatus }: { orderStatus: number }) => {
    const label = statusLabel(orderStatus);
    const Icon = statusIcons[label];
    return (
      <Badge variant={statusVariant(label)} className="gap-1">
        {Icon}
        {label}
      </Badge>
    );
  };

  // Format amount in ETB
  const formatAmount = (amount: number) => {
    return `${amount.toFixed(2)} ETB`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        description={isAdmin ? "All orders across users." : "Your orders."}
        actions={
          <Button asChild>
            <Link to="/orders/new">
              <Plus className="h-4 w-4 mr-1" />
              New order
            </Link>
          </Button>
        }
      />

      {/* Filters Section */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">Filters</span>
            {activeFiltersCount > 0 && (
              <Badge variant="secondary">{activeFiltersCount} active</Badge>
            )}
          </div>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-3 w-3 mr-1" />
              Clear all
            </Button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Search */}
          <div className="space-y-2">
            <Label htmlFor="search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="search"
                placeholder="Order #, customer..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  handleFilterChange();
                }}
                className="pl-9"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Processing">Processing</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Customer Filter */}
          <div className="space-y-2">
            <Label>Customer</Label>
            <Select
              value={customerFilter}
              onValueChange={(value) => {
                setCustomerFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All customers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All customers</SelectItem>
                {uniqueCustomers.map(customer => (
                  <SelectItem key={customer} value={customer}>{customer}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Items per page */}
          <div className="space-y-2">
            <Label>Items per page</Label>
            <Select
              value={itemsPerPage.toString()}
              onValueChange={(value) => {
                setItemsPerPage(parseInt(value));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[5, 10, 20, 50, 100].map(size => (
                  <SelectItem key={size} value={size.toString()}>{size}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Advanced Filters Row */}
        <div className="grid gap-4 mt-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Date Range Picker */}
          <div className="space-y-2">
            <Label>Date range</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal">
                  <Calendar className="mr-2 h-4 w-4" />
                  {dateRange.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "PPP")} - {format(dateRange.to, "PPP")}
                      </>
                    ) : (
                      format(dateRange.from, "PPP")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange.from}
                  selected={{ from: dateRange.from, to: dateRange.to }}
                  onSelect={(range) => {
                    setDateRange({ from: range?.from, to: range?.to });
                    handleFilterChange();
                  }}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Amount Range - Updated to ETB */}
          <div className="space-y-2">
            <Label>Amount range (ETB)</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="Min"
                value={minAmount}
                onChange={(e) => {
                  setMinAmount(e.target.value);
                  handleFilterChange();
                }}
                className="w-full"
              />
              <Input
                type="number"
                placeholder="Max"
                value={maxAmount}
                onChange={(e) => {
                  setMaxAmount(e.target.value);
                  handleFilterChange();
                }}
                className="w-full"
              />
            </div>
          </div>

          {/* Sort By */}
          <div className="space-y-2">
            <Label>Sort by</Label>
            <Select
              value={`${String(sortBy)}-${sortOrder}`}
              onValueChange={(value) => {
                const [column, order] = value.split("-");
                setSortBy(column as keyof OrderSummary);
                setSortOrder(order as "asc" | "desc");
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="orderDate-desc">Date (Newest first)</SelectItem>
                <SelectItem value="orderDate-asc">Date (Oldest first)</SelectItem>
                <SelectItem value="totalAmount-desc">Amount (Highest first)</SelectItem>
                <SelectItem value="totalAmount-asc">Amount (Lowest first)</SelectItem>
                <SelectItem value="orderNumber-asc">Order # (A-Z)</SelectItem>
                <SelectItem value="orderNumber-desc">Order # (Z-A)</SelectItem>
                <SelectItem value="customerName-asc">Customer (A-Z)</SelectItem>
                <SelectItem value="customerName-desc">Customer (Z-A)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing <span className="font-medium text-foreground">{paginatedOrders.length}</span> of{" "}
          <span className="font-medium text-foreground">{filteredOrders.length}</span> orders
        </div>
        {totalPages > 1 && (
          <div className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </div>
        )}
      </div>

      {/* Orders Table */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-2">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 text-center">
            <Hash className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No orders found matching your criteria.</p>
            {activeFiltersCount > 0 && (
              <Button variant="link" onClick={clearFilters} className="mt-2">
                Clear all filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">#</TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleSort("orderNumber")}
                    >
                      <div className="flex items-center gap-1">
                        Order #
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleSort("customerName")}
                    >
                      <div className="flex items-center gap-1">
                        Customer
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    {isAdmin && <TableHead>User</TableHead>}
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleSort("orderDate")}
                    >
                      <div className="flex items-center gap-1">
                        Date
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead 
                      className="text-right cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleSort("totalAmount")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Total (ETB)
                        <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedOrders.map((o, index) => {
                    const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                    return (
                      <TableRow
                        key={o.id}
                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => navigate({ to: "/orders/$id", params: { id: String(o.id) } })}
                      >
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {globalIndex}
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-1">
                            <Hash className="h-3 w-3 text-muted-foreground" />
                            {o.orderNumber}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-muted-foreground" />
                            {o.customerName}
                          </div>
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-muted-foreground text-sm">
                            {o.userEmail}
                          </TableCell>
                        )}
                        <TableCell className="text-muted-foreground text-sm">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(o.orderDate).toLocaleDateString()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge orderStatus={o.status} />
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          <div className="flex items-center justify-end gap-1">
                            {formatAmount(o.totalAmount)}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-4 border-t">
                <div className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  {/* Page numbers */}
                  <div className="flex gap-1 mx-2">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          className="w-8"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}