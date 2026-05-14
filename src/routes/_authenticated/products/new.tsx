import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { api, ApiError, sessionStore, type Product } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/products/new")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = sessionStore.get();
    if (!s?.roles.some((r) => r.toLowerCase() === "admin")) {
      throw redirect({ to: "/products" });
    }
  },
  component: NewProductPage,
});

const schema = z.object({
  productName: z.string().trim().min(1, "Name is required").max(120),
  code: z.string().trim().min(1, "Code is required").max(50),
  price: z.number().min(0, "Must be ≥ 0").max(1_000_000),
  description: z.string().max(2000).optional().default(""),
  unit: z.string().trim().min(1, "Unit is required").max(30),
  isActive: z.boolean(),
});

function NewProductPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    productName: "", code: "", price: 0, description: "", unit: "piece", isActive: true,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

  const create = useMutation({
    mutationFn: (body: unknown) => api<Product>("/api/products", { method: "POST", body }),
    onSuccess: (p) => {
      toast.success("Product created");
      navigate({ to: "/products/$id", params: { id: String(p.id) } });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Create failed"),
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const fe: typeof errors = {};
      for (const i of parsed.error.issues) fe[i.path[0] as keyof typeof form] = i.message;
      setErrors(fe);
      return;
    }
    setErrors({});
    create.mutate(parsed.data);
  };

  return (
    <div className="max-w-2xl">
      <Button variant="ghost" size="sm" asChild className="mb-4 -ml-2">
        <Link to="/products"><ArrowLeft className="h-4 w-4 mr-1" />Back to products</Link>
      </Button>
      <h1 className="font-display text-3xl mb-1">New product</h1>
      <p className="text-sm text-muted-foreground mb-6">Add a product to the catalog.</p>

      <form onSubmit={onSubmit}>
        <Card>
          <CardHeader><CardTitle className="font-display text-lg">Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Name" error={errors.productName}>
              <Input value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Code" error={errors.code}>
                <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </Field>
              <Field label="Unit" error={errors.unit}>
                <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </Field>
            </div>
            <Field label="Price" error={errors.price}>
              <Input type="number" min={0} step="0.01" value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })} />
            </Field>
            <Field label="Description" error={errors.description}>
              <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <label className="flex items-center justify-between text-sm">
              <span>Active</span>
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
            </label>
          </CardContent>
        </Card>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => navigate({ to: "/products" })}>Cancel</Button>
          <Button type="submit" disabled={create.isPending}>{create.isPending ? "Creating…" : "Create product"}</Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
