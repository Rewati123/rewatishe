"use client";

import { useState } from "react";
import { X, Calendar, Clock, MapPin, User, Video, Home } from "lucide-react";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default function BookingModal({ product, isOpen, onClose, onBook }) {
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [meetingPlatform, setMeetingPlatform] = useState("zoom");

  const isVirtual = product.is_online;

  const timeSlots = [
    "09:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "01:00 PM",
    "02:00 PM",
    "03:00 PM",
    "04:00 PM",
    "05:00 PM",
    "06:00 PM",
    "07:00 PM",
    "08:00 PM",
  ];

  const handleBook = () => {
    if (!selectedDate || !selectedTime) return;
    if (!isVirtual && !address) return;

    onBook({
      date: selectedDate,
      time: selectedTime,
      address: isVirtual ? null : address,
      meetingPlatform: isVirtual ? meetingPlatform : null,
      notes,
      serviceType: isVirtual ? "virtual" : "offline",
    });

    // Reset form
    setSelectedDate("");
    setSelectedTime("");
    setAddress("");
    setNotes("");
    setMeetingPlatform("zoom");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose} className="z-[9999]">
      <DialogContent className="sm:max-w-md top-0 translate-y-0 mt-4 mx-auto max-h-[95vh] overflow-hidden">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-lg font-semibold">
              Book Service
            </DialogTitle>
            <Badge
              variant={isVirtual ? "secondary" : "outline"}
              className={
                isVirtual
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : "bg-orange-50 text-orange-700 border-orange-200"
              }
            >
              {isVirtual ? "Virtual" : "Offline"}
            </Badge>
          </div>
          {/* <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-6 w-6 p-0"
          >
            <X className="h-4 w-4" />
          </Button> */}
        </DialogHeader>

        <ScrollArea className="max-h-[calc(95vh-120px)] pr-4">
          <div className="space-y-6 p-1">
            {/* Product Info */}
            <div className="space-y-2">
              <h3 className="font-medium text-sm">
                {require("@/lib/utils/text-case").toTitleCaseStrict(
                  product.title || ""
                )}
              </h3>
              <ShopCurrency
                currency={product.shops?.shop_currency || "INR"}
                price={product.sale_price || product.price}
                className="text-brand font-semibold"
              />
            </div>

            {/* Date Selection */}
            <div className="space-y-3">
              <Label htmlFor="booking-date" className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Select Date
              </Label>
              <Input
                id="booking-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full"
              />
            </div>

            {/* Time Selection */}
            <div className="space-y-3">
              <Label className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Select Time
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {timeSlots.map((time) => (
                  <Button
                    key={time}
                    type="button"
                    variant={selectedTime === time ? "default" : "outline"}
                    onClick={() => setSelectedTime(time)}
                    className="h-9 text-xs"
                  >
                    {time}
                  </Button>
                ))}
              </div>
            </div>

            {/* Virtual Meeting Platform or Address */}
            {isVirtual ? (
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Meeting Platform
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "zoom", label: "Zoom" },
                    { value: "google-meet", label: "Google Meet" },
                    { value: "teams", label: "Teams" },
                    { value: "skype", label: "Skype" },
                  ].map((platform) => (
                    <Button
                      key={platform.value}
                      type="button"
                      variant={
                        meetingPlatform === platform.value
                          ? "default"
                          : "outline"
                      }
                      onClick={() => setMeetingPlatform(platform.value)}
                      className="h-9 text-xs capitalize"
                    >
                      {platform.label}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Meeting link will be shared after booking confirmation
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <Label
                  htmlFor="service-address"
                  className="flex items-center gap-2"
                >
                  <Home className="w-4 h-4" />
                  Service Address
                </Label>
                <Textarea
                  id="service-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter your complete address where service is needed"
                  className="min-h-[80px] resize-none"
                />
              </div>
            )}

            {/* Special Instructions */}
            <div className="space-y-3">
              <Label
                htmlFor="special-notes"
                className="flex items-center gap-2"
              >
                <User className="w-4 h-4" />
                Special Instructions (Optional)
              </Label>
              <Textarea
                id="special-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special requirements or notes"
                className="min-h-[60px] resize-none"
              />
            </div>
          </div>
          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button
              onClick={handleBook}
              disabled={
                !selectedDate || !selectedTime || (!isVirtual && !address)
              }
              className="flex-1"
            >
              {isVirtual ? "Schedule Virtual Meeting" : "Book Home Service"}
            </Button>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
