"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  User,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  ShieldOff,
  Hash,
  Activity,
} from "lucide-react";

/**
 * UserInfoCard
 * Displays full user profile information.
 * Props:
 *   user – full user object from /api/admin/users/[id]
 */
export default function UserInfoCard({ user }) {
  if (!user) return null;

  const isVendor = user.role === "V";
  const isActive = user.account_status === "active";

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <User className="h-4 w-4 text-muted-foreground" />
          Profile Information
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Avatar placeholder + name */}
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-muted text-xl font-bold uppercase">
            {(user.full_name || user.username || "?")[0]}
          </div>
          <div>
            <p className="text-lg font-semibold">{user.full_name || "—"}</p>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Badge variant={isActive ? "default" : "destructive"} className="text-xs">
                {user.account_status}
              </Badge>
              {isVendor && (
                <Badge variant="secondary" className="text-xs">
                  Vendor
                </Badge>
              )}
              {user.role && (
                <Badge variant="outline" className="text-xs">
                  Role: {user.role}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <Separator />

        {/* Detail grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
          <DetailItem icon={<Hash />} label="User ID" value={user.id} mono />
          <DetailItem icon={<Mail />} label="Email" value={user.email || "—"} />
          <DetailItem icon={<Phone />} label="Phone" value={user.phone || "—"} />
          <DetailItem
            icon={<Calendar />}
            label="Joined"
            value={user.created_at ? new Date(user.created_at).toLocaleString() : "—"}
          />
          <DetailItem
            icon={<Activity />}
            label="Last Active"
            value={user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : "—"}
          />
          <DetailItem
            icon={user.email_verified ? <ShieldCheck className="text-green-500" /> : <ShieldOff className="text-red-400" />}
            label="Email Verified"
            value={user.email_verified ? "Verified" : "Not Verified"}
          />
        </div>

        {/* Bio if available */}
        {user.bio && (
          <>
            <Separator />
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Bio</p>
              <p className="text-sm leading-relaxed">{user.bio}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DetailItem({ icon, label, value, mono = false }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground [&>svg]:h-4 [&>svg]:w-4">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`truncate font-medium ${mono ? "font-mono text-xs" : ""}`}>{value}</p>
      </div>
    </div>
  );
}