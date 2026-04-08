"use client"

import { Package } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { SectionHeader, Skeleton, EmptyState, RankedItem } from "./ui-primitives"
import { formatCount } from "@/lib/utils/dashboard-utils"

/**
 * TopCartProductsCard — ranked list of products most added to carts.
 *
 * @param {object}  props
 * @param {Array}   props.products   [{ listingId, title, quantity }]
 * @param {boolean} props.loading
 */
export default function TopCartProductsCard({ products = [], loading }) {
  const visible = products.slice(0, 5)
  const maxQty  = visible[0]?.quantity || 1

  return (
    <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
      <SectionHeader
        icon={Package}
        title="Most Added to Cart"
        description="Products with highest cart volume"
      />

      <CardContent className="px-3 pb-3 sm:px-4 sm:pb-4 lg:px-5 lg:pb-5">
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState message="No cart activity recorded yet." />
        ) : (
          <div className="space-y-0.5">
            {visible.map((item, index) => (
              <RankedItem
                key={item.listingId}
                index={index}
                title={item.title}
                barWidth={(item.quantity / maxQty) * 100}
                barColor="#a78bfa"
                badge={`${formatCount(item.quantity)} in carts`}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}