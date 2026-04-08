/**
 * DiscountForm Component - REFACTORED
 * Reusable form for creating and updating discount profiles
 * Using Shadcn UI components with improved organization
 */

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { X, Save, Loader2, Calendar, Percent, Tag, ChevronDown, ChevronUp, Package, Info, Image, Gift, AlertCircle, Tags, ArrowRight, Sparkles } from 'lucide-react'
import useDiscountStore from '@/stores/orders/discountStore'
import useShopStore from '@/stores/shopStore'
import { getCurrentShopUtils } from '@/lib/utils/currentShopUtils'
import {
  discountFormSchema,
  DISCOUNT_TYPES,
  APPLIES_TO,
  USER_TYPES,
  BOGO_GET_DISCOUNT_TYPES,
  BOGO_TEMPLATES,
  BOGO_TEMPLATE_GROUPS,
} from '@/lib/schemas/discounts-schema.js'
import ProductSelector from '@/components/offers/ProductSelector'
import CategorySelector from '@/components/offers/CategorySelector'
import PosterUpload from '@/components/offers/PosterUpload'

// Shadcn UI Components
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

// ============================================================================
// COMPONENT
// ============================================================================

export default function DiscountForm({ 
  shopId,
  discount = null,
  mode = 'create', // 'create' | 'edit'
  onSuccess,
  onCancel
}) {
  const { currentShop } = useShopStore()
  const shopUtils = getCurrentShopUtils(currentShop)
  const currency = shopUtils.currencySymbol
  
  const [activeTab, setActiveTab] = useState('basic')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [selectedListingIds, setSelectedListingIds] = useState([])
  const [createdDiscount, setCreatedDiscount] = useState(null)

  // BOGO-specific state
  const [buyListingIds, setBuyListingIds] = useState([])
  const [getListingIds, setGetListingIds] = useState([])
  const [buyCategories, setBuyCategories] = useState([])
  const [getCategories, setGetCategories] = useState([])
  const [bogoGetDiscountType, setBogoGetDiscountType] = useState(BOGO_GET_DISCOUNT_TYPES.FREE)
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [bogoMode, setBogoMode] = useState('product') // 'product' | 'category' | 'mixed'

  const {
    createDiscountProfile,
    updateDiscountProfile,
    createBogoDiscount,
    updateBogoDiscount,
    linkDiscountToListings,
    isCreatingDiscount,
    isUpdatingDiscount,
    error: storeError
  } = useDiscountStore()

  // Form setup with Zod validation
  const form = useForm({
    resolver: zodResolver(discountFormSchema),
    defaultValues: discount || {
      discount_name: '',
      discount_code: '',
      description: '',
      discount_type: DISCOUNT_TYPES.PERCENTAGE,
      discount_value: '',
      max_discount_amount: '',
      applies_to: APPLIES_TO.ORDER,
      min_order_amount: '',
      max_uses_total: '',
      max_uses_per_customer: 1,
      eligible_user_types: [USER_TYPES.ALL],
      is_active: true,
      valid_from: '',
      valid_until: ''
    }
  })

  const discountType = form.watch('discount_type')
  const discountName = form.watch('discount_name')
  const appliesTo = form.watch('applies_to')

  // Reset form when discount changes (edit mode)
  useEffect(() => {
    if (discount) {
      form.reset(discount)
      // Pre-populate BOGO state
      if (discount.discount_type === DISCOUNT_TYPES.BOGO && discount.bogo_rule) {
        setBuyListingIds(discount.bogo_rule.buy_listing_ids || [])
        setGetListingIds(discount.bogo_rule.get_listing_ids || [])
        setBuyCategories(discount.bogo_rule.buy_categories || [])
        setGetCategories(discount.bogo_rule.get_categories || [])
        setBogoGetDiscountType(discount.bogo_rule.get_discount_type || BOGO_GET_DISCOUNT_TYPES.FREE)
        // Determine mode based on existing data
        const hasProductBuy = (discount.bogo_rule.buy_listing_ids || []).length > 0
        const hasCategoryBuy = (discount.bogo_rule.buy_categories || []).length > 0
        if (hasCategoryBuy && !hasProductBuy) {
          setBogoMode('category')
        } else if (hasCategoryBuy && hasProductBuy) {
          setBogoMode('mixed')
        } else {
          setBogoMode('product')
        }
      }
    }
  }, [discount, form])

  // Sync BOGO local state into form field so Zod refinement can validate it
  useEffect(() => {
    if (discountType !== DISCOUNT_TYPES.BOGO) return
    form.setValue('bogo_rule', {
      buy_listing_ids: buyListingIds,
      buy_categories: buyCategories,
      buy_quantity: form.getValues('bogo_rule.buy_quantity') || 1,
      get_listing_ids: getListingIds,
      get_categories: getCategories,
      get_quantity: form.getValues('bogo_rule.get_quantity') || 1,
      get_discount_type: bogoGetDiscountType,
      get_discount_value: bogoGetDiscountType === BOGO_GET_DISCOUNT_TYPES.FREE
        ? 100
        : (form.getValues('bogo_rule.get_discount_value') || 100),
      template_id: selectedTemplate?.id,
    }, { shouldValidate: false })
  }, [buyListingIds, buyCategories, getListingIds, getCategories, bogoGetDiscountType, discountType, selectedTemplate])

  // Auto-generate code from name
  const generateCode = () => {
    if (discountName && discountName.trim()) {
      const code = discountName
        .toUpperCase()
        .replace(/[^A-Z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 20)
      
      form.setValue('discount_code', code, { 
        shouldValidate: true,
        shouldDirty: true,
        shouldTouch: true 
      })
    }
  }

  // Set valid_from to current datetime
  const setValidFromNow = () => {
    const now = new Date()
    const formatted = now.toISOString().slice(0, 16)
    form.setValue('valid_from', formatted, {
      shouldValidate: true,
      shouldDirty: true
    })
  }

  // Apply BOGO template
  const applyBogoTemplate = (template) => {
    setSelectedTemplate(template)
    const { defaults } = template

    // Set quantities
    form.setValue('bogo_rule.buy_quantity', defaults.buy_quantity)
    form.setValue('bogo_rule.get_quantity', defaults.get_quantity)

    // Set discount type
    setBogoGetDiscountType(defaults.get_discount_type)
    if (defaults.get_discount_type === 'percentage') {
      form.setValue('bogo_rule.get_discount_value', defaults.get_discount_value)
    }

    // Set mode based on template
    if (defaults.use_categories === true) {
      setBogoMode('category')
      // Clear product selections for pure category mode
      setBuyListingIds([])
      setGetListingIds([])
    } else if (defaults.use_categories === 'get_only') {
      setBogoMode('mixed')
      // Keep buy products, clear get products (will use categories)
      setGetListingIds([])
      setGetCategories([])
    } else if (defaults.use_categories === 'buy_only') {
      setBogoMode('mixed')
      // Keep get products, clear buy products (will use categories)
      setBuyListingIds([])
      setBuyCategories([])
    } else {
      setBogoMode('product')
      // Clear category selections for pure product mode
      setBuyCategories([])
      setGetCategories([])
    }

    // Handle same_buy_get - UI will show option to use same selections
    if (defaults.same_buy_get) {
      // Clear get selections - UI will indicate "same as buy"
      setGetListingIds([])
      setGetCategories([])
    }
  }

  // Handle form submission
  const onSubmit = async (data) => {
    try {
      // BOGO path: composite create/update with bogo_rule
      if (data.discount_type === DISCOUNT_TYPES.BOGO) {
        // Validate: at least one buy condition
        if (buyListingIds.length === 0 && buyCategories.length === 0) {
          form.setError('bogo_rule', { message: "Please select at least one 'Buy' product or category" })
          return
        }
        // Validate: at least one get condition (or same-as-buy is used)
        const hasGetCondition = getListingIds.length > 0 || getCategories.length > 0
        const hasBuyCondition = buyListingIds.length > 0 || buyCategories.length > 0
        if (!hasGetCondition && !hasBuyCondition) {
          form.setError('bogo_rule', { message: "Please select at least one 'Get' product or category" })
          return
        }

        const bogoRuleData = {
          buy_listing_ids: buyListingIds,
          buy_categories: buyCategories,
          buy_quantity: data.bogo_rule?.buy_quantity || 1,
          get_listing_ids: getListingIds,
          get_categories: getCategories,
          get_quantity: data.bogo_rule?.get_quantity || 1,
          get_discount_type: bogoGetDiscountType,
          get_discount_value: bogoGetDiscountType === BOGO_GET_DISCOUNT_TYPES.FREE
            ? 100
            : (data.bogo_rule?.get_discount_value || 100),
        }

        const discountData = {
          ...data,
          shop_id: shopId,
          discount_code: data.discount_code || null,
          description: data.description || null,
          min_order_amount: data.min_order_amount || null,
          max_uses_total: data.max_uses_total || null,
          valid_from: data.valid_from || new Date().toISOString(),
          valid_until: data.valid_until || null,
        }

        let result
        if (mode === 'edit' && discount?.id) {
          result = await updateBogoDiscount(discount.id, discountData, bogoRuleData)
        } else {
          result = await createBogoDiscount(discountData, bogoRuleData)
          if (result.success) {
            setCreatedDiscount(result.data)
            setActiveTab('posters')
          }
        }

        if (result.success) {
          onSuccess?.(result.data)
        }
        return
      }

      // Non-BOGO path (existing logic)
      const discountData = {
        ...data,
        shop_id: shopId,
        discount_code: data.discount_code || null,
        description: data.description || null,
        max_discount_amount: data.max_discount_amount || null,
        min_order_amount: data.min_order_amount || null,
        max_uses_total: data.max_uses_total || null,
        valid_from: data.valid_from || new Date().toISOString(),
        valid_until: data.valid_until || null
      }

      let result

      if (mode === 'edit' && discount?.id) {
        result = await updateDiscountProfile(discount.id, discountData)
      } else {
        // CREATE mode
        result = await createDiscountProfile(discountData)
        if (result.success) {
          setCreatedDiscount(result.data)
          // Switch to poster tab after creation
          setActiveTab('posters')
        }

        // Link products if selected
        if (result.success && result.data?.id && data.applies_to === APPLIES_TO.ITEM && selectedListingIds.length > 0) {
          await linkDiscountToListings(result.data.id, selectedListingIds)
        }
      }

      if (result.success) {
        onSuccess?.(result.data)
      }

    } catch (error) {
      console.error('Form submission error:', error)
    }
  }

  const isLoading = isCreatingDiscount || isUpdatingDiscount || form.formState.isSubmitting

  // Determine if we can show posters
  const canShowPosters = (mode === 'edit' && discount?.id) || createdDiscount?.id
  const posterDiscountId = mode === 'edit' ? discount?.id : createdDiscount?.id
  const posterData = mode === 'edit' ? discount?.discount_poster : createdDiscount?.discount_poster

  return (
    <div className="space-y-6 mx-auto">
      {/* Header */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl flex items-center gap-2">
                <Tag className="h-6 w-6 text-primary" />
                {mode === 'edit' ? 'Edit Discount' : 'Create New Discount'}
              </CardTitle>
              <CardDescription className="mt-1">
                {mode === 'create' 
                  ? 'Set up promotional discounts and upload marketing posters'
                  : 'Update discount settings and manage promotional posters'
                }
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onCancel}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Error Display */}
      {storeError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{storeError}</AlertDescription>
        </Alert>
      )}

      {/* Tabbed Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="basic" className="flex items-center gap-2">
            <Percent className="h-4 w-4" />
            Discount Details
          </TabsTrigger>
          <TabsTrigger 
            value="posters" 
            className="flex items-center gap-2"
            disabled={!canShowPosters && mode === 'create'}
          >
            <Image className="h-4 w-4" />
            Marketing Posters
            {!canShowPosters && mode === 'create' && (
              <Badge variant="secondary" className="ml-2">Save First</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Discount Details Tab */}
        <TabsContent value="basic" className="mt-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Basic Information Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Tag className="h-5 w-5" />
                    Basic Information
                  </CardTitle>
                  <CardDescription>
                    Name and describe your discount offer
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Discount Name */}
                  <FormField
                    control={form.control}
                    name="discount_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount Name *</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Summer Sale 2024" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          A clear, descriptive name for internal use
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Discount Code */}
                  <FormField
                    control={form.control}
                    name="discount_code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount Code </FormLabel>
                        <div className="flex gap-2">
                          <FormControl>
                            <Input 
                              placeholder="SUMMER2024" 
                              className="uppercase font-mono"
                              {...field} 
                            />
                          </FormControl>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={generateCode}
                            disabled={!discountName || discountName.trim() === ''}
                          >
                            Generate
                          </Button>
                        </div>
                        <FormMessage />
                        <FormDescription>
                         First enter a name, then click "Generate" to create a code
                        </FormDescription>
                      </FormItem>
                    )}
                  />

                  {/* Description */}
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Describe this discount offer to customers..."
                            className="resize-none"
                            rows={3}
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Optional customer-facing description
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Discount Value Section */}
              <Card >
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Percent className="h-5 w-5" />
                    Discount Value & Rules
                  </CardTitle>
                  <CardDescription>
                    Configure discount amount and application rules
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4">
                    {/* Discount Type */}
                    <FormField
                      control={form.control}
                      name="discount_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Discount Type *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value={DISCOUNT_TYPES.PERCENTAGE}>
                                <div className="flex items-center gap-2">
                                  <Percent className="h-4 w-4" />
                                  Percentage Off
                                </div>
                              </SelectItem>
                              <SelectItem value={DISCOUNT_TYPES.FIXED}>
                                <div className="flex items-center gap-2">
                                  {currency} Fixed Amount Off
                                </div>
                              </SelectItem>
                              <SelectItem value={DISCOUNT_TYPES.FREE_SHIPPING}>
                                <div className="flex items-center gap-2">
                                  📦 Free Shipping
                                </div>
                              </SelectItem>
                              <SelectItem value={DISCOUNT_TYPES.BOGO}>
                                <div className="flex items-center gap-2">
                                  <Gift className="h-4 w-4" />
                                  Buy One Get One (BOGO)
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Discount Value */}
                    {discountType !== DISCOUNT_TYPES.FREE_SHIPPING && discountType !== DISCOUNT_TYPES.BOGO && (
                      <FormField
                        control={form.control}
                        name="discount_value"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Discount Value *</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input 
                                  type="number"
                                  step="0.01"
                                  placeholder={discountType === DISCOUNT_TYPES.PERCENTAGE ? '20' : '500'}
                                  {...field}
                                />
                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                  <Badge variant="secondary" className="text-xs">
                                    {discountType === DISCOUNT_TYPES.PERCENTAGE ? '%' : currency}
                                  </Badge>
                                </div>
                              </div>
                            </FormControl>
                            <FormDescription>
                              {discountType === DISCOUNT_TYPES.PERCENTAGE 
                                ? 'Enter percentage (0-100)'
                                : `Enter amount in ${shopUtils.currencyName || 'local currency'}`
                              }
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {/* Max Discount Amount (for percentage) */}
                    {discountType === DISCOUNT_TYPES.PERCENTAGE && (
                      <FormField
                        control={form.control}
                        name="max_discount_amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Maximum Discount Cap ({currency})</FormLabel>
                            <FormControl>
                              <Input 
                                type="number"
                                step="0.01"
                                placeholder="1000"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              Optional: Cap the maximum discount amount
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {/* Applies To - hidden for BOGO (auto-set to 'item') */}
                    {discountType !== DISCOUNT_TYPES.BOGO && (
                    <FormField
                      control={form.control}
                      name="applies_to"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Applies To *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select scope" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value={APPLIES_TO.ORDER}>🛒 Entire Order</SelectItem>
                              <SelectItem value={APPLIES_TO.ITEM}>📦 Specific Items</SelectItem>
                              <SelectItem value={APPLIES_TO.CATEGORY}>🏷️ Specific Categories</SelectItem>
                              <SelectItem value={APPLIES_TO.SHIPPING}>🚚 Shipping Only</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    )}

                    {/* Min Order Amount */}
                    <FormField
                      control={form.control}
                      name="min_order_amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum Order Amount ({currency})</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              step="0.01"
                              placeholder="500"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Optional: Minimum cart value required
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Product Selector - Show for ITEM type in create mode (non-BOGO) */}
                  {appliesTo === APPLIES_TO.ITEM && mode === 'create' && discountType !== DISCOUNT_TYPES.BOGO && (
                    <div className="space-y-2 p-4 border rounded-lg bg-muted/50">
                      <Label className="flex items-center gap-2 text-base">
                        <Package className="h-4 w-4" />
                        Link to Specific Products (Optional)
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Choose products to apply this discount. You can also link products later.
                      </p>
                      <ProductSelector
                        shopId={shopId}
                        selectedListingIds={selectedListingIds}
                        onSelectionChange={setSelectedListingIds}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* BOGO Configuration Card - shown only when discount type is BOGO */}
              {discountType === DISCOUNT_TYPES.BOGO && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Gift className="h-5 w-5 text-purple-600" />
                      BOGO Configuration
                    </CardTitle>
                    <CardDescription>
                      Choose a template or create a custom BOGO rule
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">

                    {/* BOGO Templates Selection */}
                    <div className="space-y-4">
                      <Label className="flex items-center gap-2 text-base font-semibold">
                        <Sparkles className="h-4 w-4 text-yellow-500" />
                        Quick Templates
                      </Label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {Object.values(BOGO_TEMPLATES).map((template) => (
                          <div
                            key={template.id}
                            onClick={() => applyBogoTemplate(template)}
                            className={`
                              p-3 rounded-lg border-2 cursor-pointer transition-all
                              ${selectedTemplate?.id === template.id
                                ? 'border-purple-500 bg-purple-50'
                                : 'border-gray-200 hover:border-purple-300 hover:bg-purple-50/50'
                              }
                            `}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              {template.id === 'same_category_free' || template.id === 'cross_category_free' ? (
                                <Tags className="h-4 w-4 text-purple-600" />
                              ) : template.id === 'product_to_category' || template.id === 'category_to_product' ? (
                                <ArrowRight className="h-4 w-4 text-purple-600" />
                              ) : (
                                <Gift className="h-4 w-4 text-purple-600" />
                              )}
                              <span className="text-sm font-medium">{template.label}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{template.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Mode Toggle */}
                    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                      <Label className="text-sm font-medium">Selection Mode:</Label>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={bogoMode === 'product' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => {
                            setBogoMode('product')
                            setBuyCategories([])
                            setGetCategories([])
                          }}
                        >
                          <Package className="h-4 w-4 mr-1" />
                          Products
                        </Button>
                        <Button
                          type="button"
                          variant={bogoMode === 'category' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => {
                            setBogoMode('category')
                            setBuyListingIds([])
                            setGetListingIds([])
                          }}
                        >
                          <Tags className="h-4 w-4 mr-1" />
                          Categories
                        </Button>
                        <Button
                          type="button"
                          variant={bogoMode === 'mixed' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setBogoMode('mixed')}
                        >
                          <ArrowRight className="h-4 w-4 mr-1" />
                          Mixed
                        </Button>
                      </div>
                    </div>

                    {/* Buy Section */}
                    <div className="space-y-3 p-4 border rounded-lg bg-blue-50/50">
                      <Label className="flex items-center gap-2 text-base font-semibold text-blue-800">
                        {bogoMode === 'category' ? <Tags className="h-4 w-4" /> : <Package className="h-4 w-4" />}
                        Buy {bogoMode === 'category' ? 'from Category' : bogoMode === 'mixed' ? 'Products/Categories' : 'Products'} *
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        {bogoMode === 'category'
                          ? 'Select the category/categories the customer must purchase from'
                          : bogoMode === 'mixed'
                          ? 'Select products or categories to trigger this offer'
                          : 'Select the product(s) the customer must purchase to trigger this offer'}
                      </p>

                      {/* Product selector for product/mixed mode */}
                      {(bogoMode === 'product' || bogoMode === 'mixed') && (
                        <div className="space-y-2">
                          {bogoMode === 'mixed' && <Label className="text-sm text-blue-700">Products:</Label>}
                          <ProductSelector
                            shopId={shopId}
                            selectedListingIds={buyListingIds}
                            onSelectionChange={setBuyListingIds}
                          />
                        </div>
                      )}

                      {/* Category selector for category/mixed mode */}
                      {(bogoMode === 'category' || bogoMode === 'mixed') && (
                        <div className="space-y-2">
                          {bogoMode === 'mixed' && <Label className="text-sm text-blue-700">Categories:</Label>}
                          <CategorySelector
                            selectedCategoryIds={buyCategories}
                            onSelectionChange={setBuyCategories}
                            label="Buy Categories"
                            placeholder="Search buy categories..."
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-3 mt-2">
                        <Label className="text-sm font-medium whitespace-nowrap">Buy Quantity</Label>
                        <Input
                          type="number"
                          min="1"
                          className="w-24"
                          value={form.watch('bogo_rule.buy_quantity') || 1}
                          onChange={(e) =>
                            form.setValue('bogo_rule.buy_quantity', parseInt(e.target.value) || 1)
                          }
                        />
                        <span className="text-sm text-muted-foreground">item(s) required</span>
                      </div>
                    </div>

                    {/* Get Section */}
                    <div className="space-y-3 p-4 border rounded-lg bg-green-50/50">
                      <Label className="flex items-center gap-2 text-base font-semibold text-green-800">
                        {bogoMode === 'category' ? <Tags className="h-4 w-4" /> : <Gift className="h-4 w-4" />}
                        Get {bogoMode === 'category' ? 'from Category' : bogoMode === 'mixed' ? 'Products/Categories' : 'Products'} (Free / Discounted)
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        {bogoMode === 'category'
                          ? 'Select category/categories to get free or discounted. Leave empty to use same as buy.'
                          : bogoMode === 'mixed'
                          ? 'Select products or categories to receive. Leave empty to use same as buy.'
                          : 'Select the product(s) the customer receives. Leave empty to use same as buy.'}
                      </p>

                      {/* Checkbox for same-as-buy */}
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="same-as-buy"
                          checked={
                            getListingIds.length === 0 &&
                            getCategories.length === 0 &&
                            (buyListingIds.length > 0 || buyCategories.length > 0)
                          }
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setGetListingIds([])
                              setGetCategories([])
                            }
                          }}
                        />
                        <Label htmlFor="same-as-buy" className="text-sm cursor-pointer">
                          Same as &quot;Buy&quot; selection (applies to cheapest item)
                        </Label>
                      </div>

                      {/* Product selector for product/mixed mode */}
                      {(bogoMode === 'product' || bogoMode === 'mixed') && (
                        <div className="space-y-2">
                          {bogoMode === 'mixed' && <Label className="text-sm text-green-700">Products:</Label>}
                          <ProductSelector
                            shopId={shopId}
                            selectedListingIds={getListingIds}
                            onSelectionChange={setGetListingIds}
                          />
                        </div>
                      )}

                      {/* Category selector for category/mixed mode */}
                      {(bogoMode === 'category' || bogoMode === 'mixed') && (
                        <div className="space-y-2">
                          {bogoMode === 'mixed' && <Label className="text-sm text-green-700">Categories:</Label>}
                          <CategorySelector
                            selectedCategoryIds={getCategories}
                            onSelectionChange={setGetCategories}
                            label="Get Categories"
                            placeholder="Search get categories..."
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-3 mt-2">
                        <Label className="text-sm font-medium whitespace-nowrap">Get Quantity</Label>
                        <Input
                          type="number"
                          min="1"
                          className="w-24"
                          value={form.watch('bogo_rule.get_quantity') || 1}
                          onChange={(e) =>
                            form.setValue('bogo_rule.get_quantity', parseInt(e.target.value) || 1)
                          }
                        />
                        <span className="text-sm text-muted-foreground">item(s) received</span>
                      </div>
                    </div>

                    {/* Get Discount Type */}
                    <div className="space-y-3 p-4 border rounded-lg">
                      <Label className="text-base font-semibold">Discount on &quot;Get&quot; Item</Label>
                      <Select
                        value={bogoGetDiscountType}
                        onValueChange={(val) => {
                          setBogoGetDiscountType(val)
                          if (val === BOGO_GET_DISCOUNT_TYPES.FREE) {
                            form.setValue('bogo_rule.get_discount_value', 100)
                          }
                        }}
                      >
                        <SelectTrigger className="w-64">
                          <SelectValue placeholder="Select discount type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={BOGO_GET_DISCOUNT_TYPES.FREE}>Free (100% Off)</SelectItem>
                          <SelectItem value={BOGO_GET_DISCOUNT_TYPES.PERCENTAGE}>Percentage Off</SelectItem>
                        </SelectContent>
                      </Select>

                      {bogoGetDiscountType === BOGO_GET_DISCOUNT_TYPES.PERCENTAGE && (
                        <div className="flex items-center gap-3 mt-3">
                          <Label className="text-sm font-medium whitespace-nowrap">Discount Percentage</Label>
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            placeholder="50"
                            className="w-24"
                            value={form.watch('bogo_rule.get_discount_value') || ''}
                            onChange={(e) =>
                              form.setValue('bogo_rule.get_discount_value', parseFloat(e.target.value) || 0)
                            }
                          />
                          <Badge variant="secondary">%</Badge>
                        </div>
                      )}
                    </div>

                    {/* BOGO validation error */}
                    {form.formState.errors.bogo_rule && (
                      <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          {form.formState.errors.bogo_rule.message}
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Usage Limits Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Usage Limits</CardTitle>
                  <CardDescription>
                    Control how many times this discount can be used
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4">
                    <FormField
                      control={form.control}
                      name="max_uses_total"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Usage Limit</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              placeholder="100"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Leave empty for unlimited uses
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="max_uses_per_customer"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Uses Per Customer</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              placeholder="1"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            How many times each customer can use this
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Advanced Settings (Collapsible) */}
              <Card>
                <CardHeader>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="flex items-center justify-between w-full p-0 hover:bg-transparent"
                  >
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-lg">Advanced Settings</CardTitle>
                      <Badge variant="outline">Optional</Badge>
                    </div>
                    {showAdvanced ? (
                      <ChevronUp className="h-5 w-5" />
                    ) : (
                      <ChevronDown className="h-5 w-5" />
                    )}
                  </Button>
                  {!showAdvanced && (
                    <CardDescription>
                      Date ranges, customer eligibility, and activation settings
                    </CardDescription>
                  )}
                </CardHeader>

                {showAdvanced && (
                  <CardContent className="space-y-4">
                    {/* Date Range */}
                    <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                      <h4 className="font-medium flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Active Date Range
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="valid_from"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Start Date & Time</FormLabel>
                              <div className="flex gap-2">
                                <FormControl>
                                  <Input 
                                    type="datetime-local"
                                    {...field}
                                  />
                                </FormControl>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={setValidFromNow}
                                >
                                  Now
                                </Button>
                              </div>
                              <FormDescription>
                                Leave empty for immediate effect
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="valid_until"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>End Date & Time</FormLabel>
                              <FormControl>
                                <Input 
                                  type="datetime-local"
                                  {...field}
                                />
                              </FormControl>
                              <FormDescription>
                                Leave empty for no expiration
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Eligible User Types */}
                    <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                      <h4 className="font-medium">Eligible Customer Types</h4>
                      <FormField
                        control={form.control}
                        name="eligible_user_types"
                        render={() => (
                          <FormItem>
                            <div className="space-y-3">
                              {Object.values(USER_TYPES).map((type) => (
                                <FormField
                                  key={type}
                                  control={form.control}
                                  name="eligible_user_types"
                                  render={({ field }) => {
                                    return (
                                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                        <FormControl>
                                          <Checkbox
                                            checked={field.value?.includes(type)}
                                            onCheckedChange={(checked) => {
                                              const updated = checked
                                                ? [...(field.value || []), type]
                                                : field.value?.filter(t => t !== type)
                                              field.onChange(updated.length ? updated : [USER_TYPES.ALL])
                                            }}
                                          />
                                        </FormControl>
                                        <FormLabel className="font-normal capitalize cursor-pointer">
                                          {type.replace('_', ' ')} Customers
                                        </FormLabel>
                                      </FormItem>
                                    )
                                  }}
                                />
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Active Status */}
                    <FormField
                      control={form.control}
                      name="is_active"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-lg">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="font-medium">
                              Activate Discount Immediately
                            </FormLabel>
                            <FormDescription>
                              Uncheck to create inactive discount (you can activate later)
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                )}
              </Card>

              {/* Form Actions */}
              <div className="flex items-center justify-between gap-3 p-4 border rounded-lg">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="flex items-center gap-2 min-w-[140px]"
                  size="lg"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {mode === 'edit' ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      {mode === 'edit' ? 'Update Discount' : 'Create Discount'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </TabsContent>

        {/* Marketing Posters Tab */}
        <TabsContent value="posters" className="mt-4">
          {canShowPosters ? (
            <PosterUpload
              discountId={posterDiscountId}
              existingPosters={posterData || []}
            />
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="max-w-md mx-auto space-y-4">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                    <Image className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold">Save Discount First</h3>
                  <p className="text-sm text-muted-foreground">
                    Create and save your discount first, then you can upload marketing posters to promote it.
                  </p>
                  <Button
                    onClick={() => setActiveTab('basic')}
                    variant="outline"
                  >
                    Go to Discount Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
