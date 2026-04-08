import { Globe, ExternalLink, Instagram, Facebook, Twitter, Linkedin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const socialIcons = {
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
  linkedin: Linkedin,
};

export default function SocialMedia({ shop }) {
  if (!shop.socialLinks || Object.keys(shop.socialLinks).length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center text-lg">
          <Globe className="w-5 h-5 mr-2 text-blue-600" />
          Social Media
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Object.entries(shop.socialLinks).map(([platform, url]) => {
            if (!url) return null;

            const IconComponent = socialIcons[platform];

            return (
              <a
                key={platform}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-4 border-2 border-gray-100 rounded-xl hover:border-blue-200 hover:bg-blue-50 transition-all duration-200 group"
              >
                <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-blue-100 transition-colors">
                  {IconComponent ? (
                    <IconComponent className="w-5 h-5 text-gray-600 group-hover:text-blue-600" />
                  ) : (
                    <Globe className="w-5 h-5 text-gray-600 group-hover:text-blue-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 capitalize group-hover:text-blue-900">
                    {platform}
                  </div>
                  <div className="text-sm text-gray-500 truncate group-hover:text-blue-600">
                    {url.replace(/^https?:\/\//, "")}
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
              </a>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
