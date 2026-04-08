"use client"

import UserCardGrid from "../user-card-grid"

/**
 * Tab content for pending connection invitations
 * Shows users who have sent connection requests
 */
export default function InvitationsTab({
  invitations = [],
  loading = false,
  onConnect,
  onClick
}) {
  return (
    <UserCardGrid
      users={invitations}
      loading={loading}
      emptyMessage="No pending invitations"
      onConnect={onConnect}
      onClick={onClick}
    />
  )
}
