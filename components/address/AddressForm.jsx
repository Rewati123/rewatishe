'use client';

import { useState, useEffect, useCallback, useMemo, memo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area'; // Add this import
import { MapPin, Loader2, HelpCircle } from 'lucide-react';

import { useAddressActions } from '@/stores/addressStore';
import { ADDRESS_TYPES } from '@/lib/services/shared/address-service';
import { 
  convertToFormData, 
  convertFromFormData,
  getAddressTypeLabel,
  INDIAN_STATES 
} from '@/lib/utils/address-utils';
import { 
  addressFormSchema, 
  validateAddressForm, 
  validateAddressField 
} from '@/lib/schemas/address-schema';
import { useGooglePlaces } from '@/hooks/useGooglePlaces';
import {
  extractLocationFromAddress,
  parseAddressComponents,
  buildAddressLine,
  extractStreetAddress,
  getCityFromComponents,
  getStateFromComponents,
  isValidPostalCode,
} from '@/lib/utils/google-places-utils';

// Memoize the initial form data outside component to prevent recreation
const INITIAL_FORM_DATA = {
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  addressType: 'home',
  isDefault: false,
  addressLabel: '',
};

const AddressForm = memo(({ address = null, open, onClose, onSuccess }) => {
  const isEditing = useMemo(() => Boolean(address), [address]);
  const { createAddress, updateAddress } = useAddressActions();
  const { 
    loading: placesLoading, 
    fetchPlaceDetails, 
    debouncedAutocomplete,
    debouncedPostalCodeSearch 
  } = useGooglePlaces();

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState({});
  
  // Autocomplete states
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedFromAutocomplete, setSelectedFromAutocomplete] = useState(false);
  const [postalCodeAutoFilled, setPostalCodeAutoFilled] = useState(false);
  const inputRef = useRef(null);

  // Only run when address changes and we're in editing mode
  useEffect(() => {
    if (address && isEditing && open) {
      const convertedData = convertToFormData(address);
      setFormData(convertedData);
      setErrors({});
      setTouched({});
    }
  }, [address?.id, isEditing, open]);

  // Reset form when opening for new address
  useEffect(() => {
    if (open && !isEditing) {
      setFormData(INITIAL_FORM_DATA);
      setErrors({});
      setTouched({});
      setSuggestions([]);
      setShowSuggestions(false);
      setSelectedFromAutocomplete(false);
      setPostalCodeAutoFilled(false);
    }
  }, [open, isEditing]);

  /**
   * Handle autocomplete search
   */
  const handleAutocompleteSearch = useCallback((input) => {
    if (!input || input.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    debouncedAutocomplete(input, null, (results) => {
      setSuggestions(results);
      setShowSuggestions(results.length > 0);
    });
  }, [debouncedAutocomplete]);

  /**
   * Handle place selection from autocomplete
   */
  const handlePlaceSelect = useCallback(async (suggestion) => {
    if (!suggestion?.placePrediction?.placeId) {
      return;
    }

    setShowSuggestions(false);
    setSelectedFromAutocomplete(true);

    const placeDetails = await fetchPlaceDetails(suggestion.placePrediction.placeId);
    
    if (!placeDetails) {
      return;
    }

    // Parse address components
    const components = parseAddressComponents(placeDetails.addressComponents);
    const { country, state, city } = extractLocationFromAddress(placeDetails.formattedAddress);

    // Extract full street address from formatted address
    const streetAddress = extractStreetAddress(placeDetails.formattedAddress);
    
    // Fallback: use buildAddressLine if extractStreetAddress returns empty
    const addressLine = streetAddress || buildAddressLine(components, placeDetails.formattedAddress);
    
    // Update form with place details
    setFormData(prev => ({
      ...prev,
      addressLine1: addressLine,
      city: getCityFromComponents(components, city),
      state: getStateFromComponents(components, state),
      country: components.country || country || prev.country || '',
      postalCode: components.postalCode || prev.postalCode,
    }));

    // Clear errors for auto-filled fields
    setErrors(prev => ({
      ...prev,
      addressLine1: null,
      city: null,
      state: null,
      country: null,
      postalCode: components.postalCode ? null : prev.postalCode,
    }));
  }, [fetchPlaceDetails]);

  /**
   * Handle postal code change with auto-fill
   */
  const handlePostalCodeChange = useCallback((value) => {
    setFormData(prev => ({ ...prev, postalCode: value }));
    setPostalCodeAutoFilled(false);

    // Validate field in real-time if touched
    if (touched.postalCode) {
      const validation = validateAddressField('postalCode', value, formData.country);
      setErrors(prev => ({
        ...prev,
        postalCode: validation.isValid ? null : validation.error
      }));
    }

    // Only auto-fill if user hasn't selected from autocomplete and value looks like a postal code
    if (
      !selectedFromAutocomplete &&
      value.length >= 5 &&
      (isValidPostalCode(value, formData.country) || isValidPostalCode(value))
    ) {
      debouncedPostalCodeSearch(value, async (placeData) => {
        // Check if we got valid data and haven't already auto-filled
        if (!placeData || !placeData.formattedAddress || postalCodeAutoFilled) {
          return;
        }

        const { country, state, city } = extractLocationFromAddress(placeData.formattedAddress);

        // Only auto-fill if we got valid data and fields are empty
        if (country || state || city) {
          setFormData(prev => ({
            ...prev,
            city: prev.city || city,
            state: prev.state || state,
            country: country || prev.country || '',
          }));

          setPostalCodeAutoFilled(true);

          // Clear errors for auto-filled fields
          setErrors(prev => ({
            ...prev,
            city: city ? null : prev.city,
            state: state ? null : prev.state,
            country: country ? null : prev.country,
          }));
        }
      });
    }
  }, [touched.postalCode, selectedFromAutocomplete, postalCodeAutoFilled, formData.country, debouncedPostalCodeSearch]);

  /**
   * Handle address line 1 change with autocomplete
   */
  const handleAddressLine1Change = useCallback((value) => {
    setFormData(prev => ({ ...prev, addressLine1: value }));
    
    // Reset autocomplete selection flag when user types
    if (selectedFromAutocomplete && value !== formData.addressLine1) {
      setSelectedFromAutocomplete(false);
    }

    // Validate field in real-time if touched
    if (touched.addressLine1) {
      const validation = validateAddressField('addressLine1', value);
      setErrors(prev => ({
        ...prev,
        addressLine1: validation.isValid ? null : validation.error
      }));
    }

    // Trigger autocomplete search
    handleAutocompleteSearch(value);
  }, [touched.addressLine1, selectedFromAutocomplete, formData.addressLine1, handleAutocompleteSearch]);

  // Optimized input change handler with real-time validation
  const handleInputChange = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Validate field in real-time if it was touched before
    if (touched[field]) {
      const validation = validateAddressField(field, value);
      setErrors(prev => ({
        ...prev,
        [field]: validation.isValid ? null : validation.error
      }));
    }
  }, [touched]);

  // Handle blur event to mark field as touched and validate
  const handleBlur = useCallback((field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    
    const value = formData[field];
    const validation = validateAddressField(field, value);
    setErrors(prev => ({
      ...prev,
      [field]: validation.isValid ? null : validation.error
    }));
  }, [formData]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    // Mark all fields as touched on submit
    const allFields = [
      'addressLine1', 'addressLine2', 'city', 'state', 
      'postalCode', 'addressType', 'addressLabel'
    ];
    const newTouched = allFields.reduce((acc, field) => {
      acc[field] = true;
      return acc;
    }, {});
    setTouched(newTouched);

    // Validate entire form
    const validation = validateAddressForm(formData);
    
    if (!validation.success) {
      setErrors(validation.errors);
      return;
    }

    setLoading(true);

    try {
      const addressData = convertFromFormData(validation.data);
      let response;

      if (isEditing) {
        response = await updateAddress(address.id, addressData);
      } else {
        response = await createAddress(addressData);
      }

      if (response.success) {
        const message = isEditing 
          ? 'Address updated successfully' 
          : 'Address created successfully';
        onSuccess?.(message);
      }
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  }, [formData, isEditing, address?.id, updateAddress, createAddress, onSuccess]);

  // Stable close handler
  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  // Memoize dialog title and description
  const dialogContent = useMemo(() => ({
    title: isEditing ? 'Edit Address' : 'Add New Address',
    description: isEditing 
      ? 'Update your address information' 
      : 'Add a new address for shipping, billing, or personal use'
  }), [isEditing]);

  // Memoize address type options
  const addressTypeOptions = useMemo(() => 
    Object.values(ADDRESS_TYPES).map((type) => (
      <SelectItem key={type} value={type}>
        {getAddressTypeLabel(type)}
      </SelectItem>
    )), []
  );

  // Memoize state options
  const stateOptions = useMemo(() => 
    INDIAN_STATES.map((state) => (
      <SelectItem key={state} value={state}>
        {state}
      </SelectItem>
    )), []
  );

  // Memoize button text
  const buttonText = useMemo(() => {
    if (loading) return 'Saving...';
    return isEditing ? 'Update Address' : 'Add Address';
  }, [loading, isEditing]);

  // Dynamic postal code placeholder
  const postalCodePlaceholder = useMemo(() => {
    const placeholders = {
      'India': '110001',
      'USA': '10001',
      'UK': 'SW1A 1AA',
      'Canada': 'M5H 2N2',
    };
    return placeholders[formData.country] || 'Postal Code';
  }, [formData.country]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{dialogContent.title}</DialogTitle>
          <DialogDescription>{dialogContent.description}</DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 overflow-y-auto p-4">
          <form onSubmit={handleSubmit} className="space-y-6 p-2">
            {/* Address Type */}
            <div className="space-y-2">
              <Label htmlFor="addressType">Address Type</Label>
              <Select
                value={formData.addressType}
                onValueChange={(value) => handleInputChange('addressType', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select address type" />
                </SelectTrigger>
                <SelectContent>
                  {addressTypeOptions}
                </SelectContent>
              </Select>
            </div>

            {/* Address Label */}
            <div className="space-y-2">
              <Label htmlFor="addressLabel">Address Label (Optional)</Label>
              <Input
                id="addressLabel"
                placeholder="e.g., Home, Office, Parents House"
                value={formData.addressLabel}
                onChange={(e) => handleInputChange('addressLabel', e.target.value)}
                aiEnabled={false}
                onBlur={() => handleBlur('addressLabel')}
                className={errors.addressLabel ? 'border-destructive' : ''}
              />
              {errors.addressLabel && (
                <p className="text-sm text-destructive mt-1">{errors.addressLabel}</p>
              )}
            </div>

            {/* Address Line 1 with Autocomplete */}
            <div className="space-y-2">
              <Label htmlFor="addressLine1">Address Line 1 *</Label>
              <div className="relative">
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    ref={inputRef}
                    id="addressLine1"
                    placeholder="Start typing your address..."
                    value={formData.addressLine1}
                    onChange={(e) => handleAddressLine1Change(e.target.value)}
                    aiEnabled={false}
                    onBlur={() => {
                      handleBlur('addressLine1');
                      // Delay hiding suggestions to allow click
                      setTimeout(() => setShowSuggestions(false), 200);
                    }}
                    onFocus={() => {
                      if (suggestions.length > 0) {
                        setShowSuggestions(true);
                      }
                    }}
                    className={`pl-10 ${errors.addressLine1 ? 'border-destructive' : ''}`}
                    autoComplete="off"
                  />
                  {placesLoading && (
                    <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>
                
                {/* Autocomplete Suggestions */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {suggestions.map((suggestion, index) => (
                      <div
                        key={suggestion.placePrediction?.placeId || index}
                        className="px-4 py-2 hover:bg-accent cursor-pointer transition-colors"
                        onClick={() => handlePlaceSelect(suggestion)}
                      >
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 mt-1 text-muted-foreground flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              {suggestion.placePrediction?.text?.text || 'Unknown place'}
                            </p>
                            {suggestion.placePrediction?.structuredFormat && (
                              <p className="text-xs text-muted-foreground truncate">
                                {suggestion.placePrediction.structuredFormat.secondaryText?.text}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {errors.addressLine1 && (
                <p className="text-sm text-destructive mt-1">{errors.addressLine1}</p>
              )}
              {selectedFromAutocomplete && (
                <p className="text-xs text-muted-foreground">
                  Address auto-filled from Google Places
                </p>
              )}
            </div>

            {/* Address Line 2 */}
            <div className="space-y-2">
              <Label htmlFor="addressLine2">Address Line 2 (Optional)</Label>
              <Input
                id="addressLine2"
                placeholder="Area, Landmark"
                value={formData.addressLine2}
                onChange={(e) => handleInputChange('addressLine2', e.target.value)}
                aiEnabled={false}
                onBlur={() => handleBlur('addressLine2')}
                className={errors.addressLine2 ? 'border-destructive' : ''}
              />
              {errors.addressLine2 && (
                <p className="text-sm text-destructive mt-1">{errors.addressLine2}</p>
              )}
            </div>

            {/* Postal Code and City */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="postalCode">Postal Code *</Label>
                <Input
                  id="postalCode"
                  placeholder={postalCodePlaceholder}
                  value={formData.postalCode}
                  onChange={(e) => handlePostalCodeChange(e.target.value)}
                  aiEnabled={false}
                  onBlur={() => handleBlur('postalCode')}
                  className={errors.postalCode ? 'border-destructive' : ''}
                />
                {errors.postalCode && (
                  <p className="text-sm text-destructive mt-1">{errors.postalCode}</p>
                )}
                {postalCodeAutoFilled && (
                  <p className="text-xs text-muted-foreground">
                    Location auto-filled based on postal code
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  placeholder="City"
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  aiEnabled={false}
                  onBlur={() => handleBlur('city')}
                  className={errors.city ? 'border-destructive' : ''}
                />
                {errors.city && (
                  <p className="text-sm text-destructive mt-1">{errors.city}</p>
                )}
              </div>
            </div>

            {/* State and Country */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="state">State *</Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p>Enter postal code first to auto-fill state for other countries</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                {formData.country === 'India' ? (
                  <Select
                    value={formData.state}
                    onValueChange={(value) => handleInputChange('state', value)}
                  >
                    <SelectTrigger 
                      className={errors.state ? 'border-destructive' : ''}
                      onBlur={() => handleBlur('state')}
                    >
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {stateOptions}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="state"
                    placeholder="State/Province"
                    value={formData.state}
                    onChange={(e) => handleInputChange('state', e.target.value)}
                    aiEnabled={false}
                    onBlur={() => handleBlur('state')}
                    className={errors.state ? 'border-destructive' : ''}
                    disabled={selectedFromAutocomplete || postalCodeAutoFilled}
                  />
                )}
                {errors.state && (
                  <p className="text-sm text-destructive mt-1">{errors.state}</p>
                )}
                {(selectedFromAutocomplete || postalCodeAutoFilled) && formData.country !== 'India' && formData.state && (
                  <p className="text-xs text-muted-foreground">
                    State auto-filled from location data
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="country">Country</Label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p>To select other countries, enter postal code first for auto-fill</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => handleInputChange('country', e.target.value)}
                  aiEnabled={false}
                  disabled={selectedFromAutocomplete || postalCodeAutoFilled}
                />
                {(selectedFromAutocomplete || postalCodeAutoFilled) && (
                  <p className="text-xs text-muted-foreground">
                    Country auto-filled from location data
                  </p>
                )}
              </div>
            </div>

            {/* Default Address Checkbox */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isDefault"
                checked={formData.isDefault}
                onCheckedChange={(checked) => handleInputChange('isDefault', checked)}
              />
              <Label htmlFor="isDefault" className="text-sm">
                Set as default {getAddressTypeLabel(formData.addressType).toLowerCase()} address
              </Label>
            </div>

            {/* Form Actions */}
            <div className="flex flex-col sm:flex-row gap-4 pt-6 pb-4">
              <Button type="submit" disabled={loading} className="flex-1">
                {buttonText}
              </Button>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
});

AddressForm.displayName = 'AddressForm';

export default AddressForm;