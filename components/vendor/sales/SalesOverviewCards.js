/**
 * Sales Overview Cards Component
 * Displays key sales metrics in card format
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  DollarSign,
  Users,
  RotateCcw,
  Package,
  Percent,
} from "lucide-react";
import useShopStore from "@/stores/shopStore";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";

export default function SalesOverviewCards({ salesSummary, loading }) {
  const { currentShop } = useShopStore();
  const shopUtils = getCurrentShopUtils(currentShop);
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(8)].map((_, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                <Skeleton className="h-4 w-20" />
              </CardTitle>
              <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!salesSummary) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="flex items-center justify-center h-32">
            <p className="text-gray-500 text-sm">No sales data available</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return shopUtils.formatAmount(amount, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  const formatNumber = (number) => {
    return new Intl.NumberFormat("en-IN").format(number);
  };

  const formatPercentage = (percentage) => {
    return `${Number(percentage).toFixed(1)}%`;
  };

  // Calculate growth indicators (if previous period data is available)
  const getGrowthIndicator = (current, previous) => {
    if (!previous || previous === 0) return null;

    const growth = ((current - previous) / previous) * 100;
    const isPositive = growth > 0;

    return {
      value: Math.abs(growth).toFixed(1),
      isPositive,
      icon: isPositive ? TrendingUp : TrendingDown,
      color: isPositive ? "text-green-600" : "text-red-600",
    };
  };

  const cards = [
    {
      title: "Total Revenue",
      value: formatCurrency(salesSummary.totalRevenue || 0),
      icon: DollarSign,
      iconColor: "text-green-600",
      bgColor: "bg-green-50",
      description: "Total sales revenue",
      growth: getGrowthIndicator(
        salesSummary.totalRevenue,
        salesSummary.previousRevenue
      ),
    },
    {
      title: "Total Orders",
      value: formatNumber(salesSummary.totalOrders || 0),
      icon: ShoppingCart,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-50",
      description: "Number of completed orders",
      growth: getGrowthIndicator(
        salesSummary.totalOrders,
        salesSummary.previousOrders
      ),
    },
    {
      title: "Average Order Value",
      value: formatCurrency(salesSummary.averageOrderValue || 0),
      icon: Package,
      iconColor: "text-purple-600",
      bgColor: "bg-purple-50",
      description: "Average revenue per order",
      growth: getGrowthIndicator(
        salesSummary.averageOrderValue,
        salesSummary.previousAOV
      ),
    },
    {
      title: "Total Tax",
      value: formatCurrency(salesSummary.totalTax || 0),
      icon: Percent,
      iconColor: "text-indigo-600",
      bgColor: "bg-indigo-50",
      description: "Total tax collected",
      growth: getGrowthIndicator(
        salesSummary.totalTax,
        salesSummary.previousTax
      ),
    },
    {
      title: "Units Sold",
      value: formatNumber(salesSummary.totalUnits || 0),
      icon: Package,
      iconColor: "text-orange-600",
      bgColor: "bg-orange-50",
      description: "Total products sold",
      growth: getGrowthIndicator(
        salesSummary.totalUnitsSold,
        salesSummary.previousUnits
      ),
    },
    {
      title: "Return Rate",
      value: formatPercentage(salesSummary.returnRate || 0),
      icon: RotateCcw,
      iconColor: "text-red-600",
      bgColor: "bg-red-50",
      description: "Percentage of returned orders",
      growth: getGrowthIndicator(
        salesSummary.returnRate,
        salesSummary.previousReturnRate
      ),
      isInverted: true, // Lower is better for return rate
    },
    {
      title: "Refund Rate",
      value: formatPercentage(salesSummary.refundRate || 0),
      icon: Percent,
      iconColor: "text-yellow-600",
      bgColor: "bg-yellow-50",
      description: "Percentage of refunded orders",
      growth: getGrowthIndicator(
        salesSummary.refundRate,
        salesSummary.previousRefundRate
      ),
      isInverted: true, // Lower is better for refund rate
    },
    {
      title: "COD Orders",
      value: formatPercentage(salesSummary.codPercentage || 0),
      icon: Percent,
      iconColor: "text-gray-600",
      bgColor: "bg-gray-50",
      description: "Cash on delivery orders",
      growth: getGrowthIndicator(
        salesSummary.codPercentage,
        salesSummary.previousCOD
      ),
    },
  ];

  console.log("Sales Summary:", salesSummary);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => {
        const IconComponent = card.icon;
        const growth = card.growth;

        return (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                {card.title}
              </CardTitle>
              <div className={`p-2 rounded-full ${card.bgColor}`}>
                <IconComponent className={`h-4 w-4 ${card.iconColor}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline justify-between">
                <div className="text-2xl font-bold text-gray-900">
                  {card.value}
                </div>

                {growth && (
                  <div
                    className={`flex items-center space-x-1 text-sm ${
                      card.isInverted
                        ? growth.isPositive
                          ? "text-red-600"
                          : "text-green-600"
                        : growth.color
                    }`}
                  >
                    {card.isInverted ? (
                      growth.isPositive ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )
                    ) : (
                      <growth.icon className="h-3 w-3" />
                    )}
                    <span className="font-medium">{growth.value}%</span>
                  </div>
                )}
              </div>

              <p className="text-xs text-gray-500 mt-1">{card.description}</p>

              {growth && (
                <p className="text-xs text-gray-400 mt-1">
                  vs. previous period
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
