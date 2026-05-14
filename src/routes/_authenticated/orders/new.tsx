import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api, ApiError, type Product, type Order } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/orders/new")({ component: NewOrderPage });

const schema = z.object({
  customerName: z.string().trim().min(1, "Customer name is required").max(120),
  items: z.array(z.object({
    productId: z.number().int().positive("Pick a product"),
    quantity: z.number().int().min(1, "Min 1").max(10000),
  })).min(1, "Add at least one item"),
});

type Line = { productId: number | null; quantity: number };

function NewOrderPage() {
  const navigate = useNavigate();
  const { data: products } = useQuery({
    queryKey: ["products"],
    queryFn: () => api<Product[]>("/api/products"),
  });
  const [customerName, setCustomerName] = useState("");
  const [lines, setLines] = useState<Line[]>([{ productId: null, quantity: 1 }]);
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: (body: unknown) => api<Order>("/api/orders", { method: "POST", body }),
    onSuccess: (o) => {
      toast.success("Order created");
      navigate({ to: "/orders/$id", params: { id: String(o.id) } });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Create failed"),
  });

  const total = lines.reduce((s, l) => {
    const p = products?.find((x) => x.id === l.productId);
    return s + (p ? p.price * l.quantity : 0);
  }, 0);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({
      customerName,
      items: lines.map((l) => ({ productId: l.productId ?? 0, quantity: l.quantity })),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setError(null);
    create.mutate(parsed.data);
  };

  return (
    <div>
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/orders"><ArrowLeft className="h-4 w-4 mr-1" />Back to orders</Link>
      </Button>
      <h1 className="font-display text-3xl mb-1">New order</h1>
      <p className="text-sm text-muted-foreground mb-6">Add customer and line items.</p>

      <form onSubmit={onSubmit} className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="font-display text-lg">Details</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1.5 max-w-md">
              <Label htmlFor="customer">Customer name</Label>
              <Input id="customer" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <Label>Items</Label>
                <Button type="button" variant="outline" size="sm"
                  onClick={() => setLines([...lines, { productId: null, quantity: 1 }])}>
                  <Plus className="h-3.5 w-3.5 mr-1" />Add line
                </Button>
              </div>
              <div className="space-y-2">
                {lines.map((l, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <div className="flex-1">
                      <Select
                        value={l.productId ? String(l.productId) : ""}
                        onValueChange={(v) => {
                          const next = [...lines]; next[i] = { ...next[i], productId: Number(v) }; setLines(next);
                        }}
                      >
                        <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                        <SelectContent>
                          {products?.filter((p) => p.isActive).map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.productName} — ETB{p.price.toFixed(2)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      type="number" min={1} className="w-24" value={l.quantity}
                      onChange={(e) => {
                        const next = [...lines]; next[i] = { ...next[i], quantity: Math.max(1, Number(e.target.value) || 1) }; setLines(next);
                      }}
                    />
                    <Button type="button" variant="ghost" size="icon" disabled={lines.length === 1}
                      onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader><CardTitle className="font-display text-lg">Summary</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">ETB{total.toFixed(2)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>VAT (est.)</span>
              <span className="tabular-nums">ETB{(total * 0.15).toFixed(2)}</span></div>
            <div className="border-t border-border pt-3 flex justify-between">
              <span>Total</span>
              <span className="font-display text-xl">ETB{(total * 1.15).toFixed(2)}</span>
            </div>
            <Button type="submit" className="w-full mt-4" disabled={create.isPending}>
              {create.isPending ? "Creating…" : "Create order"}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
