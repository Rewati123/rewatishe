import { Phone, Mail, Globe, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ContactDetails({ shop }) {
  const hasContactInfo = shop.email || shop.phoneNumber || shop.websiteUrl;

  if (!hasContactInfo) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-lg">
          <Phone className="w-5 h-5 mr-2 text-blue-600" />
          Contact Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {shop.email && (
          <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <Mail className="w-4 h-4 text-gray-600 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
                Email
              </p>
              <p className="text-sm font-medium truncate">{shop.email}</p>
            </div>
          </div>
        )}

        {shop.phoneNumber && (
          <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <Phone className="w-4 h-4 text-gray-600 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
                Phone
              </p>
              <p className="text-sm font-medium">{shop.phoneNumber}</p>
            </div>
          </div>
        )}

        {shop.websiteUrl && (
          <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <Globe className="w-4 h-4 text-gray-600 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
                Website
              </p>
              <a
                href={shop.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-blue-600 hover:text-blue-800 flex items-center group"
              >
                Visit Website
                <ExternalLink className="w-3 h-3 ml-1 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
