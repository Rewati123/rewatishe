"use client";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ProgramSettings({ formData, onChange }) {
  const handleFieldChange = (field, value) => {
    onChange({ ...formData, [field]: value });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Program Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Featured Toggle */}
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="featured">Featured Program</Label>
            <p className="text-sm text-gray-500">
              Show this program in featured section
            </p>
          </div>
          <Switch
            id="featured"
            checked={formData.featured}
            onCheckedChange={(checked) => handleFieldChange("featured", checked)}
          />
        </div>

        {/* Published Toggle */}
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="published">Publish Program</Label>
            <p className="text-sm text-gray-500">
              Make this program visible to users
            </p>
          </div>
          <Switch
            id="published"
            checked={!!formData.published_at}
            onCheckedChange={(checked) =>
              handleFieldChange(
                "published_at",
                checked ? new Date().toISOString() : null
              )
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}
