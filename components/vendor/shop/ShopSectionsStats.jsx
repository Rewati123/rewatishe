"use client";

// components/shop/ShopSectionsStats.jsx
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, TrendingUp, AlertCircle, CheckCircle, DollarSign, Star } from 'lucide-react';
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';

// Configuration constants
const PERFORMANCE_THRESHOLDS = {
  excellent: 80,
  good: 60,
  poor: 0
};

const PERFORMANCE_CONFIG = {
  excellent: {
    color: 'text-green-600',
    variant: 'default'
  },
  good: {
    color: 'text-yellow-600',
    variant: 'secondary'
  },
  poor: {
    color: 'text-red-600',
    variant: 'destructive'
  }
};

const SKELETON_CARDS_COUNT = 4;

const ShopSectionsStats = ({ 
  sections = [], 
  isLoading = false, 
  currencyInfo,
  shopUtils,
  locale = 'en-US'
}) => {
  // Memoized statistics calculation
  const stats = React.useMemo(() => {
    if (!sections.length) {
      return {
        totalSections: 0,
        totalListings: 0,
        activeListings: 0,
        averageActiveRate: 0,
        topPerformingSection: null,
        sectionsWithoutItems: 0,
        totalValue: 0,
        averageValue: 0,
        featuredListings: 0
      };
    }

    const totalListings = sections.reduce((sum, section) => sum + (section.listing_count || 0), 0);
    const activeListings = sections.reduce((sum, section) => sum + (section.active_listing_count || 0), 0);
    const featuredListings = sections.reduce((sum, section) => sum + (section.featured_listing_count || 0), 0);
    const totalValue = sections.reduce((sum, section) => sum + (section.total_value || 0), 0);
    
    const averageActiveRate = totalListings > 0 ? (activeListings / totalListings) * 100 : 0;
    const averageValue = sections.length > 0 ? totalValue / sections.length : 0;
    
    // Find top performing section (highest active rate with fallback to total listings)
    const topPerformingSection = sections.reduce((top, section) => {
      if (!section.listing_count) return top;
      
      const currentRate = (section.active_listing_count / section.listing_count) * 100;
      const topRate = top && top.listing_count ? (top.active_listing_count / top.listing_count) * 100 : 0;
      
      // If rates are equal, prefer section with more total listings
      if (currentRate === topRate) {
        return section.listing_count > (top?.listing_count || 0) ? section : top;
      }
      
      return currentRate > topRate ? section : top;
    }, null);

    const sectionsWithoutItems = sections.filter(section => (section.listing_count || 0) === 0).length;

    return {
      totalSections: sections.length,
      totalListings,
      activeListings,
      averageActiveRate,
      topPerformingSection,
      sectionsWithoutItems,
      totalValue,
      averageValue,
      featuredListings
    };
  }, [sections]);

  // Memoized performance classification
  const getPerformanceLevel = React.useCallback((rate) => {
    if (rate >= PERFORMANCE_THRESHOLDS.excellent) return 'excellent';
    if (rate >= PERFORMANCE_THRESHOLDS.good) return 'good';
    return 'poor';
  }, []);

  const getPerformanceColor = React.useCallback((rate) => {
    const level = getPerformanceLevel(rate);
    return PERFORMANCE_CONFIG[level].color;
  }, [getPerformanceLevel]);

  const getPerformanceVariant = React.useCallback((rate) => {
    const level = getPerformanceLevel(rate);
    return PERFORMANCE_CONFIG[level].variant;
  }, [getPerformanceLevel]);

  // Format currency using shop currency
  const formatCurrency = React.useCallback((amount) => {
    if (!currencyInfo || !amount) return '0';
    return currencyInfo.formatAmount(amount);
  }, [currencyInfo]);

  // Format percentage
  const formatPercentage = React.useCallback((value) => {
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }).format(value / 100);
  }, [locale]);

  // Memoized stat cards configuration
  const statCards = React.useMemo(() => [
    {
      id: 'total-sections',
      title: 'Total Sections',
      icon: Package,
      value: stats.totalSections.toLocaleString(locale),
      subtitle: stats.sectionsWithoutItems > 0 ? (
        <span className="text-orange-600">
          {stats.sectionsWithoutItems} without items
        </span>
      ) : 'Shop organization'
    },
    {
      id: 'total-listings',
      title: 'Total Products',
      icon: Package,
      value: stats.totalListings.toLocaleString(locale),
      subtitle: 'Across all sections'
    },
    {
      id: 'active-listings',
      title: 'Active Products',
      icon: CheckCircle,
      value: stats.activeListings.toLocaleString(locale),
      valueClassName: 'text-green-600',
      subtitle: stats.totalListings > 0 ? (
        <span className={getPerformanceColor(stats.averageActiveRate)}>
          {formatPercentage(stats.averageActiveRate)} active rate
        </span>
      ) : 'Ready for sale'
    },
    {
      id: 'top-section',
      title: 'Top Section',
      icon: TrendingUp,
      value: stats.topPerformingSection?.section_name || 'No sections yet',
      valueClassName: stats.topPerformingSection ? 'text-lg' : 'text-sm text-muted-foreground',
      subtitle: stats.topPerformingSection ? (
        <Badge 
          variant={getPerformanceVariant(
            (stats.topPerformingSection.active_listing_count / 
             Math.max(stats.topPerformingSection.listing_count, 1)) * 100
          )}
          className="text-xs"
        >
          {stats.topPerformingSection.active_listing_count}/
          {stats.topPerformingSection.listing_count} Active
        </Badge>
      ) : null
    }
  ], [stats, locale, getPerformanceColor, getPerformanceVariant, formatPercentage]);

  // Add value-based cards if currency info is available and there's value data
  const valueCards = React.useMemo(() => {
    if (!currencyInfo || stats.totalValue === 0) return [];

    return [
      {
        id: 'total-value',
        title: 'Total Value',
        icon: DollarSign,
        value: formatCurrency(stats.totalValue),
        valueClassName: 'text-blue-600',
        subtitle: 'All sections combined'
      },
      {
        id: 'average-value',
        title: 'Avg Section Value',
        icon: TrendingUp,
        value: formatCurrency(stats.averageValue),
        subtitle: 'Per section'
      }
    ];
  }, [currencyInfo, stats.totalValue, stats.averageValue, formatCurrency]);

  // Add featured listings card if there are featured items
  const featuredCard = React.useMemo(() => {
    if (stats.featuredListings === 0) return null;

    return {
      id: 'featured-listings',
      title: formatHeading('Featured Products'),
      icon: Star,
      value: stats.featuredListings.toLocaleString(locale),
      valueClassName: 'text-purple-600',
      subtitle: 'Promoted items'
    };
  }, [stats.featuredListings, locale]);

  // Combine all cards
  const allCards = React.useMemo(() => {
    const cards = [...statCards, ...valueCards];
    if (featuredCard) cards.push(featuredCard);
    return cards;
  }, [statCards, valueCards, featuredCard]);

  // Loading skeleton
  const loadingSkeleton = React.useMemo(() => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {[...Array(SKELETON_CARDS_COUNT)].map((_, i) => (
        <Card key={i} className="animate-pulse">
          <CardHeader className="pb-2">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          </CardHeader>
          <CardContent>
            <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-full"></div>
          </CardContent>
        </Card>
      ))}
    </div>
  ), []);

  if (isLoading) {
    return loadingSkeleton;
  }

  // Determine grid columns based on number of cards
  const gridCols = allCards.length <= 4 ? 'lg:grid-cols-4' : 
                   allCards.length <= 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-4';

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 ${gridCols} gap-4 mb-6`}>
      {allCards.map(({ 
        id, 
        title, 
        icon: IconComponent, 
        value, 
        valueClassName = 'text-2xl font-bold', 
        subtitle 
      }) => (
        <Card key={id}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <IconComponent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`${valueClassName} ${!valueClassName.includes('text-') ? 'text-2xl font-bold' : ''} truncate`}>
              {value}
            </div>
            {subtitle && (
              <div className="text-xs text-muted-foreground mt-1">
                {typeof subtitle === 'string' ? subtitle : subtitle}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      {/* Currency Information Card */}
      {currencyInfo && (
        <Card className="md:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Currency</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currencyInfo.symbol}
            </div>
            <p className="text-xs text-muted-foreground">
              {currencyInfo.code} - Shop Currency
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default React.memo(ShopSectionsStats);
