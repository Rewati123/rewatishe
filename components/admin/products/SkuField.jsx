"use client";

import { useCallback } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

const ALPHANUMERIC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function generateRandomSku(length = 10) {
  const array = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < length; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }

  let sku = "";
  for (let i = 0; i < length; i++) {
    sku += ALPHANUMERIC[array[i] % ALPHANUMERIC.length];
  }
  return sku;
}

export default function SkuField({ value, onChange, onGenerate }) {
  const handleGenerate = useCallback(() => {
    const sku = generateRandomSku(10);
    onChange?.(sku);
    onGenerate?.(sku);
  }, [onChange, onGenerate]);

  return (
    <div className="space-y-2">
      <Label htmlFor="sku">SKU</Label>
      <div className="flex gap-2">
        <Input
          id="sku"
          name="sku"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="Product SKU"
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          onClick={handleGenerate}
          title="Generate SKU automatically"
        >
          <Sparkles className="w-4 h-4" />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Click the sparkle button to auto-generate SKU (8-12 alphanumeric)
      </p>
    </div>
  );
}
