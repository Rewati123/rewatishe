"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { DISCOUNT_TYPE, OFFER_APPLIES_TO } from "@/lib/schemas/sales.event-validation";
import { SUPPORTED_CURRENCIES } from "@/lib/utils/shop-utils";
import { getCurrencySymbol } from "@/lib/utils/sales.event-utils";

/**
 * OfferForm — Create an event offer.
 *
 * Props:
 *   eventId          — UUID of parent event (pre-filled, read-only display)
 *   eventCurrency    — Currency code of the parent event (e.g. "INR")
 *   onSubmit         — async (formData) => { success, errors }
 *   isLoading        — boolean
 *   onCancel         — () => void
 */
export default function OfferForm({ eventId, eventCurrency = "INR", onSubmit, isLoading = false, onCancel }) {
  const [form, setForm] = useState({
    event_id: eventId ?? "",
    offer_name: "",
    discount_type: DISCOUNT_TYPE.PERCENTAGE,
    discount_value: "",
    max_discount_amount: "",
    min_order_amount: "",
    max_uses_total: "",
    max_uses_per_customer: "",
    applies_to: OFFER_APPLIES_TO.ORDER,
    currency: eventCurrency,
  });
  const [fieldErrors, setFieldErrors] = useState({});

  const set = (key) => (e) => {
    const val = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [key]: val }));
    setFieldErrors((fe) => ({ ...fe, [key]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    const result = await onSubmit?.(form);
    if (result && !result.success && result.errors) {
      const mapped = {};
      result.errors.forEach((msg) => {
        const key = Object.keys(form).find((k) => msg.toLowerCase().includes(k.replace(/_/g, " ")));
        if (key) mapped[key] = msg;
        else mapped._general = (mapped._general ? mapped._general + " " : "") + msg;
      });
      setFieldErrors(mapped);
    }
  };

  const isPercentage = form.discount_type === DISCOUNT_TYPE.PERCENTAGE;
  const currencySymbol = getCurrencySymbol(form.currency);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {fieldErrors._general && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {fieldErrors._general}
        </p>
      )}

      {/* Offer Name */}
      <div className="space-y-1.5">
        <Label htmlFor="offer_name">Offer Name *</Label>
        <Input
          id="offer_name"
          placeholder="e.g. 20% Off All Electronics"
          value={form.offer_name}
          onChange={set("offer_name")}
          disabled={isLoading}
        />
        {fieldErrors.offer_name && <p className="text-xs text-red-500">{fieldErrors.offer_name}</p>}
      </div>

      {/* Discount Type & Value */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Discount Type *</Label>
          <Select value={form.discount_type} onValueChange={set("discount_type")} disabled={isLoading}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={DISCOUNT_TYPE.PERCENTAGE}>Percentage (%)</SelectItem>
              <SelectItem value={DISCOUNT_TYPE.FIXED}>Fixed Amount ({currencySymbol})</SelectItem>
            </SelectContent>
          </Select>
          {fieldErrors.discount_type && <p className="text-xs text-red-500">{fieldErrors.discount_type}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="discount_value">
            Discount Value * {isPercentage ? "(1–100%)" : `(${currencySymbol})`}
          </Label>
          <Input
            id="discount_value"
            type="number"
            min="0"
            max={isPercentage ? 100 : undefined}
            step="0.01"
            placeholder={isPercentage ? "20" : "500"}
            value={form.discount_value}
            onChange={set("discount_value")}
            disabled={isLoading}
          />
          {fieldErrors.discount_value && <p className="text-xs text-red-500">{fieldErrors.discount_value}</p>}
        </div>
      </div>

      {/* Max discount cap (relevant for %) */}
      {isPercentage && (
        <div className="space-y-1.5">
          <Label htmlFor="max_discount_amount">Max Discount Cap ({currencySymbol}) — optional</Label>
          <Input
            id="max_discount_amount"
            type="number"
            min="0"
            placeholder="e.g. 1000"
            value={form.max_discount_amount}
            onChange={set("max_discount_amount")}
            disabled={isLoading}
          />
          <p className="text-xs text-muted-foreground">Caps the maximum discount regardless of order size.</p>
          {fieldErrors.max_discount_amount && <p className="text-xs text-red-500">{fieldErrors.max_discount_amount}</p>}
        </div>
      )}

      {/* Min Order & Applies To */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="min_order_amount">Min Order Amount ({currencySymbol}) — optional</Label>
          <Input
            id="min_order_amount"
            type="number"
            min="0"
            placeholder="e.g. 500"
            value={form.min_order_amount}
            onChange={set("min_order_amount")}
            disabled={isLoading}
          />
          {fieldErrors.min_order_amount && <p className="text-xs text-red-500">{fieldErrors.min_order_amount}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>Applies To *</Label>
          <Select value={form.applies_to} onValueChange={set("applies_to")} disabled={isLoading}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={OFFER_APPLIES_TO.ORDER}>Entire Order</SelectItem>
              <SelectItem value={OFFER_APPLIES_TO.PRODUCT}>Specific Products</SelectItem>
              <SelectItem value={OFFER_APPLIES_TO.CATEGORY}>Specific Categories</SelectItem>
            </SelectContent>
          </Select>
          {fieldErrors.applies_to && <p className="text-xs text-red-500">{fieldErrors.applies_to}</p>}
        </div>
      </div>

      {/* Usage Limits */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="max_uses_total">Total Uses Limit — optional</Label>
          <Input
            id="max_uses_total"
            type="number"
            min="1"
            placeholder="Leave blank = unlimited"
            value={form.max_uses_total}
            onChange={set("max_uses_total")}
            disabled={isLoading}
          />
          {fieldErrors.max_uses_total && <p className="text-xs text-red-500">{fieldErrors.max_uses_total}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="max_uses_per_customer">Per-Customer Limit — optional</Label>
          <Input
            id="max_uses_per_customer"
            type="number"
            min="1"
            placeholder="Leave blank = unlimited"
            value={form.max_uses_per_customer}
            onChange={set("max_uses_per_customer")}
            disabled={isLoading}
          />
          {fieldErrors.max_uses_per_customer && <p className="text-xs text-red-500">{fieldErrors.max_uses_per_customer}</p>}
        </div>
      </div>

      {/* Currency */}
      <div className="space-y-1.5">
        <Label>Offer Currency</Label>
        <Select value={form.currency} onValueChange={set("currency")} disabled={isLoading}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SUPPORTED_CURRENCIES.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {c.symbol} {c.name} ({c.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Inherited from event. Change only if this specific offer uses a different currency.</p>
        {fieldErrors.currency && <p className="text-xs text-red-500">{fieldErrors.currency}</p>}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <Button
          type="submit"
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Create Offer
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
