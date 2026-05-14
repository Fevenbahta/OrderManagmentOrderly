import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { 
  Plus, Search, Filter, X, Grid, List, 
  ChevronLeft, ChevronRight, ChevronsLeft, 
  ChevronsRight, Package, DollarSign, Layers, 
  ArrowUpDown, Grid3X3, ListOrdered 
} from "lucide-react";
import { useState, useMemo } from "react";
import { api, type Product } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

export const Route = createFileRoute("/_authenticated/products/")({ component: ProductsPage });

function ProductsPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  
  // View mode state
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  
  // Search and filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  
  // Sorting
  const [sortBy, setSortBy] = useState<"name" | "price" | "code">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

  const { data, isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: () => api<Product[]>("/api/products"),
  });

  // Get unique units for filter
  const uniqueUnits = useMemo(() => {
    if (!data) return [];
    const units = new Set(data.map(p => p.unit).filter(Boolean));
    return Array.from(units).sort();
  }, [data]);

  // Get price range for slider
  const priceBounds = useMemo(() => {
    if (!data || data.length === 0) return { min: 0, max: 10000 };
    const prices = data.map(p => p.price);
    return {
      min: Math.floor(Math.min(...prices)),
      max: Math.ceil(Math.max(...prices))
    };
  }, [data]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    if (!data) return [];
    
    let filtered = [...data];
    
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        p.productName?.toLowerCase().includes(term) ||
        p.code?.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term)
      );
    }
    
    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(p => 
        statusFilter === "active" ? p.isActive : !p.isActive
      );
    }
    
    // Price range filter
    filtered = filtered.filter(p => 
      p.price >= priceRange[0] && p.price <= priceRange[1]
    );
    
    // Unit filter
    if (selectedUnits.length > 0) {
      filtered = filtered.filter(p => selectedUnits.includes(p.unit));
    }
    
    // Sorting
    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case "name":
          comparison = a.productName.localeCompare(b.productName);
          break;
        case "price":
          comparison = a.price - b.price;
          break;
        case "code":
          comparison = a.code.localeCompare(b.code);
          break;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });
    
    return filtered;
  }, [data, searchTerm, statusFilter, priceRange, selectedUnits, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredProducts.slice(start, end);
  }, [filteredProducts, currentPage, itemsPerPage]);

  // Reset page when filters change
  const handleFilterChange = () => setCurrentPage(1);

  // Clear all filters
  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setPriceRange([priceBounds.min, priceBounds.max]);
    setSelectedUnits([]);
    setCurrentPage(1);
  };

  // Active filters count
  const activeFiltersCount = [
    searchTerm,
    statusFilter !== "all",
    priceRange[0] > priceBounds.min || priceRange[1] < priceBounds.max,
    selectedUnits.length > 0
  ].filter(Boolean).length;

  // Toggle unit selection
  const toggleUnit = (unit: string) => {
    setSelectedUnits(prev =>
      prev.includes(unit)
        ? prev.filter(u => u !== unit)
        : [...prev, unit]
    );
    handleFilterChange();
  };

  // Handle sort change
  const handleSortChange = (value: string) => {
    const [newSortBy, newSortOrder] = value.split("-");
    setSortBy(newSortBy as typeof sortBy);
    setSortOrder(newSortOrder as "asc" | "desc");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Catalog of products available for ordering."
        actions={
          <div className="flex gap-2">
            {/* View mode toggle */}
            <div className="flex border rounded-md">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-r-none"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="rounded-l-none"
              >
                <ListOrdered className="h-4 w-4" />
              </Button>
            </div>
            
            {isAdmin && (
              <Button asChild>
                <Link to="/products/new">
                  <Plus className="h-4 w-4 mr-1" />
                  New product
                </Link>
              </Button>
            )}
          </div>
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
                placeholder="Name, code or description..."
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
              onValueChange={(value: typeof statusFilter) => {
                setStatusFilter(value);
                handleFilterChange();
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active only</SelectItem>
                <SelectItem value="inactive">Inactive only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Sort By */}
          <div className="space-y-2">
            <Label>Sort by</Label>
            <Select
              value={`${sortBy}-${sortOrder}`}
              onValueChange={handleSortChange}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                <SelectItem value="price-asc">Price (Low to High)</SelectItem>
                <SelectItem value="price-desc">Price (High to Low)</SelectItem>
                <SelectItem value="code-asc">Code (A-Z)</SelectItem>
                <SelectItem value="code-desc">Code (Z-A)</SelectItem>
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
                {[8, 12, 16, 24, 32].map(size => (
                  <SelectItem key={size} value={size.toString()}>{size}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Advanced Filters Row */}
        <div className="grid gap-4 mt-4 md:grid-cols-2">
          {/* Price Range Slider */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>Price range</Label>
              <span className="text-sm text-muted-foreground">
                ETB {priceRange[0].toLocaleString()} - ETB {priceRange[1].toLocaleString()}
              </span>
            </div>
            <Slider
              min={priceBounds.min}
              max={priceBounds.max}
              step={1}
              value={priceRange}
              onValueChange={(value: [number, number]) => {
                setPriceRange(value);
                handleFilterChange();
              }}
              className="mt-2"
            />
          </div>

          {/* Unit Filter Dropdown */}
          <div className="space-y-2">
            <Label>Units</Label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full justify-between">
                  <span>
                    {selectedUnits.length === 0 
                      ? "All units" 
                      : `${selectedUnits.length} unit${selectedUnits.length > 1 ? 's' : ''} selected`
                    }
                  </span>
                  <Layers className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56">
                {uniqueUnits.map(unit => (
                  <DropdownMenuCheckboxItem
                    key={unit}
                    checked={selectedUnits.includes(unit)}
                    onCheckedChange={() => toggleUnit(unit)}
                  >
                    {unit}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </Card>

      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing <span className="font-medium text-foreground">{paginatedProducts.length}</span> of{" "}
          <span className="font-medium text-foreground">{filteredProducts.length}</span> products
        </div>
        {totalPages > 1 && (
          <div className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </div>
        )}
      </div>

      {/* Products Display */}
      {isLoading ? (
        <div className={viewMode === "grid" 
          ? "grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          : "space-y-3"
        }>
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className={viewMode === "grid" ? "h-64 w-full" : "h-24 w-full"} />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No products found matching your criteria.</p>
            {activeFiltersCount > 0 && (
              <Button variant="link" onClick={clearFilters} className="mt-2">
                Clear all filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        // Grid View
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedProducts.map((p, index) => {
              const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
              return (
                <Link key={p.id} to="/products/$id" params={{ id: String(p.id) }}>
                  <Card className="hover:border-foreground/40 transition-all hover:shadow-lg h-full group">
                    <CardContent className="p-5">
                      {/* Index number badge */}
                      <div className="absolute top-3 left-3">
                        <Badge variant="secondary" className="text-xs">
                          #{globalIndex}
                        </Badge>
                      </div>
                      
                      <div className="flex items-start justify-between gap-2 mb-3 pt-2">
                        <div className="text-xs text-muted-foreground font-mono">{p.code}</div>
                        {!p.isActive && <Badge variant="outline">Inactive</Badge>}
                      </div>
                      
                      <h3 className="font-display text-xl mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {p.productName}
                      </h3>
                      
                      <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
                        {p.description || "No description"}
                      </p>
                      
                      <div className="mt-4 flex items-baseline justify-between">
                        <div>
                          <span className="font-display text-2xl tabular-nums">ETB {p.price.toFixed(2)}</span>
                          <span className="text-xs text-muted-foreground ml-1">per {p.unit}</span>
                        </div>
                        {p.isActive && (
                          <Badge variant="default" className="bg-green-500/10 text-green-700 border-green-200">
                            Available
                          </Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        // List View - Fixed table structure
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b bg-muted/50">
                <tr className="text-left">
                  <th className="px-4 py-3 text-sm font-medium w-16">#</th>
                  <th className="px-4 py-3 text-sm font-medium">Code</th>
                  <th className="px-4 py-3 text-sm font-medium">Name</th>
                  <th className="px-4 py-3 text-sm font-medium">Unit</th>
                  <th className="px-4 py-3 text-sm font-medium">Status</th>
                  <th className="px-4 py-3 text-sm font-medium text-right">Price</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((p, index) => {
                  const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                  return (
                    <tr 
                      key={p.id}
                      className="cursor-pointer border-b last:border-0 hover:bg-muted/50 transition-colors"
                      onClick={() => navigate({ to: "/products/$id", params: { id: String(p.id) } })}
                    >
                      <td className="px-4 py-3 text-sm text-muted-foreground font-mono">
                        {globalIndex}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono">{p.code}</td>
                      <td className="px-4 py-3 font-medium">{p.productName}</td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{p.unit}</td>
                      <td className="px-4 py-3">
                        <Badge variant={p.isActive ? "default" : "outline"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        ETB {p.price.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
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
      )}
    </div>
  );
}