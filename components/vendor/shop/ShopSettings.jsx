// app/components/shop/ShopSettings.jsx
"use client";

import { useState } from "react";
import {
  Settings,
  Clock,
  MapPin,
  Bell,
  CreditCard,
  Users,
} from "lucide-react";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

// Direct imports
import ShopHoursEditor from "./ShopHoursEditor";
import AddressManager from "@/components/address/AddressManager";

// Configuration of tabs
const TABS = [
  {
    id: "hours",
    label: "Shop Hours",
    icon: Clock,
    description: "Configure your shop's operating hours.",
  },
  {
    id: "addresses",
    label: "Addresses",
    icon: MapPin,
    description: "Manage business and shipping addresses.",
  },
  // {
  //   id: "notifications",
  //   label: "Notifications",
  //   icon: Bell,
  //   description: "Configure notification preferences.",
  //   disabled: true,
  // },
];

// Header component
const SettingsHeader = () => (
  <div className="mb-6">
    <div className="flex items-center mb-2">
      <Settings className="w-6 h-6 mr-2 text-primary" />
      <h2 className="text-2xl font-bold">Shop Settings</h2>
    </div>
    <p className="text-gray-600">
      Configure your shop preferences and business settings.
    </p>
  </div>
);

// Coming Soon placeholder
const ComingSoon = ({ title, description, icon: Icon }) => (
  <Card className="text-center">
    <CardContent className="py-12 flex flex-col items-center space-y-4">
      <div className="bg-muted rounded-full p-4">
        <Icon className="w-6 h-6 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs">{description}</p>
      <span className="inline-block bg-orange-100 text-orange-800 px-3 py-1 text-xs font-medium rounded-full">
        Coming Soon
      </span>
    </CardContent>
  </Card>
);

// Shop Hours panel
const HoursPanel = ({ shop }) => (
  <Card>
    <CardHeader>
      <CardTitle className="flex items-center">
        <Clock className="w-5 h-5 mr-2" />
        Operating Hours
      </CardTitle>
      <CardDescription>
        Set your shop's business hours and availability.
      </CardDescription>
    </CardHeader>
    <CardContent>
      <ShopHoursEditor shop={shop} />
    </CardContent>
  </Card>
);

// Address panel
const AddressesPanel = () => (
  <Card>
    <CardContent className="space-y-4 mt-5">
      <AddressManager className="space-y-4" />
    </CardContent>
  </Card>
);

// Main component
const ShopSettings = ({ shop }) => {
  const [activeTab, setActiveTab] = useState(TABS[0].id);

  const handleTabChange = (value) => {
    setActiveTab(value);
  };

  return (
    <div className="space-y-6">
      <SettingsHeader />

      {/* Settings Tabs - Following your exact pattern */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-6"
      >
        {/* Tab List - Using grid layout like your main component */}
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5">
          {TABS.map(({ id, label, icon: Icon, disabled }) => (
            <TabsTrigger
              key={id}
              value={id}
              disabled={disabled}
              className="flex items-center"
            >
              <Icon className="w-4 h-4 mr-2" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Tab Content */}
        {TABS.map(({ id, label, description, icon, disabled }) => (
          <TabsContent key={id} value={id} className="space-y-6">
            {disabled ? (
              <ComingSoon title={label} description={description} icon={icon} />
            ) : id === "hours" ? (
              <HoursPanel shop={shop} />
            ) : id === "addresses" ? (
              <AddressesPanel />
            ) : null}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default ShopSettings;
