// components/sellerlanding/ShopDetails.jsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { CheckCircle2, Loader2, AlertCircle, Sparkles } from "lucide-react";

const categories = [
  "Fashion & Clothing",
  "Beauty & Skincare",
  "Handmade & Crafts",
  "Home Décor",
  "Jewelry & Accessories",
  "Food & Beverages",
  "Art & Stationery",
  "Other",
];

const ShopDetails = ({ userData, onSubmit }) => {
  const [formData, setFormData] = useState({
    category: "",
    business_name: "",
  });
  const [formErrors, setFormErrors] = useState({
    category: "",
    business_name: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const errors = {};
    
    if (!formData.category) {
      errors.category = "Please select a category";
    }
    
    if (!formData.business_name?.trim()) {
      errors.business_name = "Business name is required";
    } else if (formData.business_name.trim().length < 3) {
      errors.business_name = "Business name must be at least 3 characters";
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    onSubmit({
      ...userData,
      category: formData.category,
      business_name: formData.business_name.trim()
    });
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-success/10 border border-success/20 p-4 rounded-xl mb-6">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
          <div>
            <p className="font-medium text-success">Verified Successfully!</p>
            <p className="text-sm text-success/80">Welcome {userData.fullName}! Now please provide your shop details.</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="category" className="text-base font-semibold">
          Product Category <span className="text-primary">*</span>
        </Label>
        <Select
          value={formData.category}
          onValueChange={(value) => handleInputChange("category", value)}
        >
          <SelectTrigger className={formErrors.category ? 'border-red-500' : ''}>
            <SelectValue placeholder="Select your product category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {formErrors.category && (
          <p className="text-sm text-red-500 flex items-center gap-1 mt-1">
            <AlertCircle className="w-3 h-3" />
            {formErrors.category}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="business_name" className="text-base font-semibold">
          Business / Shop Name <span className="text-primary">*</span>
        </Label>
        <Input
          id="business_name"
          placeholder="Enter your business or shop name"
          value={formData.business_name}
          onChange={(e) => handleInputChange("business_name", e.target.value)}
          className={formErrors.business_name ? 'border-red-500' : ''}
        />
        {formErrors.business_name && (
          <p className="text-sm text-red-500 flex items-center gap-1 mt-1">
            <AlertCircle className="w-3 h-3" />
            {formErrors.business_name}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          This will be your public shop name
        </p>
      </div>
      
      <Button 
        type="button"
        onClick={handleSubmit}
        variant="hero"
        size="lg" 
        className="w-full h-12 text-base gap-2"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Creating Your Shop...
          </>
        ) : (
          <>
            Create My Shop
            <Sparkles className="w-4 h-4" />
          </>
        )}
      </Button>
    </div>
  );
};

export default ShopDetails;