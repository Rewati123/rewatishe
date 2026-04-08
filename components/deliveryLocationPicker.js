"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MapPin, ChevronDown, Check, Search, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

export function DeliveryLocationPicker({ className }) {
  const [open, setOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [searchValue, setSearchValue] = useState("");
  const [customPincode, setCustomPincode] = useState("");
  const [showPincodeInput, setShowPincodeInput] = useState(false);
  const [userLocations, setUserLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [addErrors, setAddErrors] = useState({});
  const [addForm, setAddForm] = useState({
    name: '',
    phone: '',
    pincode: '',
    city: '',
    state: '',
    country: 'India',
    address_line: '',
    address_line_2: '',
    label: 'home', // home | office | other
    is_default: false,
  });

  const validateAddForm = () => {
    const errs = {};
    if (!addForm.name.trim()) errs.name = 'Name is required';
    if (!addForm.pincode || addForm.pincode.length !== 6) errs.pincode = 'Valid 6-digit pincode required';
    if (!addForm.city.trim()) errs.city = 'City is required';
    if (!addForm.state.trim()) errs.state = 'State is required';
    setAddErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveDeliveryLocation = async () => {
    if (!validateAddForm()) return;
    setSavingLocation(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.id) {
        setAddErrors({ general: 'Please sign in to save delivery location' });
        setSavingLocation(false);
        return;
      }

      if (addForm.is_default) {
        await supabase.from('delivery_locations').update({ is_default: false }).eq('user_id', user.id);
      }

      const payload = {
        user_id: user.id,
        label: addForm.label,
        name: addForm.name,
        full_name: addForm.name,
        phone: addForm.phone || null,
        pincode: addForm.pincode,
        city: addForm.city,
        state: addForm.state,
        country: addForm.country,
        address_line: addForm.address_line || null,
        address_line_2: addForm.address_line_2 || null,
        address_type: addForm.label === 'office' ? 'work' : 'home',
        is_default: !!addForm.is_default,
      };

      const { data: inserted, error } = await supabase
        .from('delivery_locations')
        .insert(payload)
        .select('*')
        .single();

      if (error) {
        setAddErrors({ general: error.message || 'Failed to save address' });
        setSavingLocation(false);
        return;
      }

      const formatted = {
        id: inserted.id,
        name: inserted.name || `${inserted.address_line || ''}, ${inserted.city}`.trim(),
        pincode: inserted.pincode,
        state: inserted.state,
        city: inserted.city,
        type: 'saved',
      };

      setUserLocations(prev => [formatted, ...prev]);
      setSelectedLocation(formatted);
      setShowAddModal(false);
      setOpen(false);
    } catch (e) {
      setAddErrors({ general: 'Unexpected error, please try again' });
    } finally {
      setSavingLocation(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    // Load cached detected location (if any)
    try {
      const cached = typeof window !== 'undefined' ? localStorage.getItem('detected_location') : null;
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.name) {
          setSelectedLocation({ ...parsed, type: parsed.type || 'geo' });
        }
      }
    } catch {}

    const fetchData = async () => {
      if (!mounted) return;
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !mounted) return;

        const { data: locations } = await supabase
          .from("delivery_locations")
          .select("*")
          .eq("user_id", user.id)
          .order("is_default", { ascending: false })
          .limit(10);

        if (!mounted) return;

        const formattedLocations =
          locations?.map((loc) => ({
            id: loc.id,
            name: loc.name || `${loc.address_line}, ${loc.city}`,
            pincode: loc.pincode,
            state: loc.state,
            city: loc.city,
            type: "saved",
          })) || [];

        setUserLocations(formattedLocations);

        if (!selectedLocation && formattedLocations.length > 0) {
          setSelectedLocation(formattedLocations[0]);
        }
      } catch (error) {
        console.error("Error fetching locations:", error);
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, []);

  const reverseGeocode = async (lat, lon) => {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json'
      }
    });
    if (!res.ok) throw new Error('Failed to reverse geocode');
    const data = await res.json();
    const addr = data.address || {};
    const city = addr.city || addr.town || addr.village || addr.hamlet || '';
    const state = addr.state || '';
    const country = addr.country || '';
    const pincode = addr.postcode || '';
    const name = [city, state].filter(Boolean).join(', ') || (addr.state_district || state || 'Current location');
    return { id: `geo-${lat},${lon}`, name, pincode, state, city, country, type: 'geo', lat, lon };
  };

  const ensureSavedDetectedLocation = async (loc) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.id) return null;

      // Try find existing similar location
      const { data: existing, error: findErr } = await supabase
        .from('delivery_locations')
        .select('*')
        .eq('user_id', user.id)
        .eq('pincode', loc.pincode || '')
        .eq('city', loc.city || '')
        .limit(1)
        .maybeSingle();

      if (findErr) {
        console.warn('Find delivery location error', findErr);
      }

      if (existing) {
        return existing;
      }

      const payload = {
        user_id: user.id,
        label: 'other',
        name: loc.name || 'Current Location',
        full_name: loc.name || null,
        pincode: loc.pincode || '',
        city: loc.city || '',
        state: loc.state || null,
        country: (loc.country || 'India'),
        address_line: null,
        address_line_2: null,
        address_type: 'home',
        is_default: false,
      };

      const { data: inserted, error } = await supabase
        .from('delivery_locations')
        .insert(payload)
        .select('*')
        .single();

      if (error) {
        console.error('Save delivery location failed', error);
        return null;
      }

      return inserted;
    } catch (e) {
      console.error('ensureSavedDetectedLocation error', e);
      return null;
    }
  };

  const detectCurrentLocation = () => {
    setGeoError("");
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Geolocation not supported');
      return;
    }
    setGeoLoading(true);
    try {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const loc = await reverseGeocode(latitude, longitude);
          setSelectedLocation(loc);
          try {
            localStorage.setItem('detected_location', JSON.stringify(loc));
          } catch {}

          // Persist to DB for signed-in users
          const saved = await ensureSavedDetectedLocation(loc);
          if (saved) {
            setUserLocations((prev) => {
              const exists = prev.some((l) => l.id === saved.id);
              const formatted = {
                id: saved.id,
                name: saved.name || loc.name,
                pincode: saved.pincode || loc.pincode,
                state: saved.state || loc.state,
                city: saved.city || loc.city,
                type: 'saved',
              };
              return exists ? prev : [formatted, ...prev];
            });
          }

          setOpen(false);
        } catch (e) {
          setGeoError('Failed to detect location');
        } finally {
          setGeoLoading(false);
        }
      }, (err) => {
        setGeoError(err?.message || 'Permission denied');
        setGeoLoading(false);
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    } catch (e) {
      setGeoError('Geolocation error');
      setGeoLoading(false);
    }
  };

  // Auto-detect once per session if nothing selected yet
  useEffect(() => {
    try {
      const already = typeof window !== 'undefined' ? sessionStorage.getItem('geo_attempted') : '1';
      if (!selectedLocation && !already) {
        sessionStorage.setItem('geo_attempted', '1');
        detectCurrentLocation();
      }
    } catch {}
  }, [selectedLocation]);

  const filteredLocations = userLocations.filter((location) => {
    const searchTerm = searchValue.toLowerCase();
    return (
      location.name.toLowerCase().includes(searchTerm) ||
      location.pincode.includes(searchTerm) ||
      location.state.toLowerCase().includes(searchTerm) ||
      location.city.toLowerCase().includes(searchTerm)
    );
  });

  const handleLocationSelect = (location) => {
    setSelectedLocation(location);
    setOpen(false);
    setSearchValue("");
    setShowPincodeInput(false);
    setCustomPincode("");
  };

  const handlePincodeSubmit = () => {
    if (customPincode.length === 6) {
      const customLocation = {
        id: `custom-${customPincode}`,
        name: `${customPincode} Area`,
        pincode: customPincode,
        state: "India",
        type: "pincode",
      };
      setSelectedLocation(customLocation);
      setOpen(false);
      setShowPincodeInput(false);
      setCustomPincode("");
      setSearchValue("");
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && customPincode.length === 6) {
      handlePincodeSubmit();
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "flex items-center gap-2 px-3 hover:bg-muted/50 transition-all duration-200",
            "h-12 py-2 xl:h-9 xl:py-1 text-sm",
            "w-full xl:w-auto xl:max-w-[200px]",
            className
          )}
        >
          <MapPin className="h-4 w-4 text-[#D21361] flex-shrink-0" />
          <div className="flex flex-col items-start min-w-0 flex-1">
            <span className="text-xs xl:text-xs text-muted-foreground leading-none">
              Deliver to
            </span>
            <span className="font-medium text-foreground leading-none mt-1 xl:mt-0.5 xl:truncate text-sm xl:text-sm">
              {selectedLocation
                ? selectedLocation.type === "pincode"
                  ? selectedLocation.pincode
                  : selectedLocation.name.split(",")[0]
                : "Select location"}
            </span>
          </div>
          <ChevronDown className="h-3 w-3 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-80 p-0 xl:w-80 lg:w-[calc(100vw-2rem)] md:w-[calc(100vw-2rem)] sm:w-[calc(100vw-1rem)]"
        side="bottom"
        align="start"
        sideOffset={4}
        alignOffset={0}
      >
        <Command>
          <div className="flex items-center border-b px-3" cmdk-input-wrapper="">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Input
              placeholder="Search city or pincode..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>

          <CommandList className="max-h-[300px]">
            {/* Quick actions */}
            <div className="p-2 border-b grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddModal(true)}
                className="w-full justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add address
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={detectCurrentLocation}
                disabled={geoLoading}
                className="w-full justify-center gap-2"
              >
                <MapPin className="h-4 w-4" />
                {geoLoading ? 'Detecting…' : 'Use current location'}
              </Button>
              {geoError && (
                <div className="col-span-2 text-xs text-red-600 text-center">{geoError}</div>
              )}
            </div>

            <CommandEmpty>
              <div className="py-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">
                  {userLocations.length === 0
                    ? "No saved locations. Add a location by entering your pincode."
                    : "No location found."}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPincodeInput(true)}
                  className="gap-2"
                >
                  <MapPin className="h-4 w-4" />
                  Enter Pincode
                </Button>
              </div>
            </CommandEmpty>

            {showPincodeInput && (
              <div className="p-3 border-b">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Enter your pincode:
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="6-digit pincode"
                      value={customPincode}
                      onChange={(e) =>
                        setCustomPincode(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      onKeyPress={handleKeyPress}
                      className="flex-1"
                    />
                    <Button
                      size="sm"
                      onClick={handlePincodeSubmit}
                      disabled={customPincode.length !== 6}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <CommandGroup
              heading={userLocations.length > 0 ? "Your Saved Locations" : "Locations"}
            >
              {filteredLocations.map((location) => (
                <CommandItem
                  key={location.id}
                  value={`${location.name} ${location.pincode}`}
                  onSelect={() => handleLocationSelect(location)}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <div className="font-medium">{location.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {location.pincode} • {location.state}
                    </div>
                  </div>
                  <Check
                    className={cn(
                      "ml-auto h-4 w-4",
                      selectedLocation?.id === location.id
                        ? "opacity-100"
                        : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>

            {!showPincodeInput && filteredLocations.length > 0 && (
              <div className="border-t p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPincodeInput(true)}
                  className="w-full justify-center gap-2 text-[#D21361] hover:text-[#B8114E] hover:bg-pink-50"
                >
                  <MapPin className="h-4 w-4" />
                  Can't find your location? Enter pincode
                </Button>
              </div>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
      </Popover>

      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add delivery location</DialogTitle>
            <DialogDescription>Save a new delivery address for faster checkout.</DialogDescription>
          </DialogHeader>

          {addErrors.general && (
            <div className="text-sm text-red-600">{addErrors.general}</div>
          )}

          <div className="grid grid-cols-1 gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Name</Label>
                <Input value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} />
                {addErrors.name && <p className="text-xs text-red-600">{addErrors.name}</p>}
              </div>
              <div>
                <Label>Phone (optional)</Label>
                <Input value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value.replace(/\D/g, '').slice(0, 15) })} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Pincode</Label>
                <Input value={addForm.pincode} onChange={(e) => setAddForm({ ...addForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} />
                {addErrors.pincode && <p className="text-xs text-red-600">{addErrors.pincode}</p>}
              </div>
              <div>
                <Label>State</Label>
                <Input value={addForm.state} onChange={(e) => setAddForm({ ...addForm, state: e.target.value })} />
                {addErrors.state && <p className="text-xs text-red-600">{addErrors.state}</p>}
              </div>
            </div>

            <div>
              <Label>City</Label>
              <Input value={addForm.city} onChange={(e) => setAddForm({ ...addForm, city: e.target.value })} />
              {addErrors.city && <p className="text-xs text-red-600">{addErrors.city}</p>}
            </div>

            <div>
              <Label>Address line</Label>
              <Input value={addForm.address_line} onChange={(e) => setAddForm({ ...addForm, address_line: e.target.value })} />
            </div>
            <div>
              <Label>Landmark (optional)</Label>
              <Input value={addForm.address_line_2} onChange={(e) => setAddForm({ ...addForm, address_line_2: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Label</Label>
                <Select value={addForm.label} onValueChange={(v) => setAddForm({ ...addForm, label: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="home">Home</SelectItem>
                    <SelectItem value="office">Office</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2">
                  <Checkbox checked={addForm.is_default} onCheckedChange={(c) => setAddForm({ ...addForm, is_default: !!c })} />
                  <span className="text-sm">Set as default</span>
                </label>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button onClick={handleSaveDeliveryLocation} disabled={savingLocation} className="flex-1">{savingLocation ? 'Saving…' : 'Save'}</Button>
              <Button variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default DeliveryLocationPicker;
