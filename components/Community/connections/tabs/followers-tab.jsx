"use client"

import UserCardGrid from "../user-card-grid"

/**
 * Tab content for followers list
 * Shows users who are following the current user
 */
export default function FollowersTab({
  followers = [],
  loading = false,
  onFollow,
  onClick
}) {
  return (
    <UserCardGrid
      users={followers}
      loading={loading}
      emptyMessage="You don't have any followers yet"
      onFollow={onFollow}
      onClick={onClick}
    />
  )
}
