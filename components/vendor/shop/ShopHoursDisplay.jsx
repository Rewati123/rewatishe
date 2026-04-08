import { Clock, Info, Home, Globe } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ShopHoursDisplay({ formattedHours, showGuide = true }) {
  // Check if formattedHours is empty object or null/undefined
  if (!formattedHours || Object.keys(formattedHours).length === 0) {
    return (
      <div className="space-y-4">
        <div className="text-center py-8">
          <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Hours Set</h3>
          <p className="text-gray-600 mb-4">
            Set your service hours for home visits and online services
          </p>
        </div>
        
        {showGuide && (
          <Alert className="border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800">
              <strong>Good news!</strong> If you don't set specific hours, your shop will show as "Available" by default. 
              You can always update these hours later to match your actual service schedule.
            </AlertDescription>
          </Alert>
        )}
      </div>
    );
  }

  const daysOfWeek = [
    { key: "monday", label: "Monday" },
    { key: "tuesday", label: "Tuesday" },
    { key: "wednesday", label: "Wednesday" },
    { key: "thursday", label: "Thursday" },
    { key: "friday", label: "Friday" },
    { key: "saturday", label: "Saturday" },
    { key: "sunday", label: "Sunday" },
  ];

  return (
    <div className="space-y-4">
      {/* Service Hours Display */}
      <div className="space-y-2">
        {daysOfWeek.map(({ key, label }) => {
          const hours = formattedHours[key] || "Available";
          const isAvailable = hours && hours.toLowerCase() !== "closed";
          
          return (
            <div
              key={key}
              className="flex justify-between items-center py-3 px-4 rounded-lg border border-gray-100 hover:border-gray-200 transition-colors odd:bg-gray-50/50"
            >
              <span className="font-medium text-gray-900">{label}</span>
              <span
                className={`font-medium px-3 py-1 rounded-full text-xs border ${
                  isAvailable
                    ? "text-green-600 bg-green-50 border-green-200"
                    : "text-gray-500 bg-gray-50 border-gray-200"
                }`}
              >
                {hours}
              </span>
            </div>
          );
        })}
      </div>

      {/* Service Info */}
      {showGuide && (
  <Alert className="border-blue-200 bg-blue-50">
    <Info className="h-4 w-4 text-blue-600" />
    <AlertDescription className="text-blue-800">
      <strong>Service Hours:</strong> These hours apply to both home visits and online consultations. 
      If not set, services show as "Available" by default and can be updated anytime.
    </AlertDescription>
  </Alert>
)}

    </div>
  );
}
