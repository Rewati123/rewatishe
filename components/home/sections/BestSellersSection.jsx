'use client';

import { memo, useState } from 'react';
import ProductCard from '@/components/home/ProductCard';
import SectionHeader from '@/components/home/SectionHeader';
import OptimizedSectionWrapper, { sectionLoaders } from './OptimizedSectionWrapper';
import { useWindowSize } from '@/hooks/useWindowSize';
import { formatHeading } from '@/lib/utils/case-converter';

// Memoized BestSellers Content Component
const BestSellersContent = memo(function BestSellersContent({ data, activeVariant }) {
  const { width } = useWindowSize();
  const listings = data || [];
  
  // Responsive items per view
  const itemsPerView = width < 640 ? 2 : width < 1024 ? 3 : 4;
  const [currentIndex, setCurrentIndex] = useState(0);

  const maxIndex = Math.max(0, listings.length - itemsPerView);
  const nextSlide = () => setCurrentIndex(prev => Math.min(prev + 1, maxIndex));
  const prevSlide = () => setCurrentIndex(prev => Math.max(prev - 1, 0));

  if (!listings || listings.length === 0) {
    return null;
  }

  return (
    <section className="mb-12">
      <div className="px-4">
        <SectionHeader
          title={formatHeading("Best Sellers")}
          subtitle="Discover our most popular products loved by customers"
          viewAllLink="/commerce?filter=bestsellers"
          showNavigation={listings.length > itemsPerView}
          onNext={nextSlide}
          onPrev={prevSlide}
          canGoNext={currentIndex < maxIndex}
          canGoPrev={currentIndex > 0}
        />

        <div className="overflow-hidden">
          <div 
            className="flex transition-transform duration-300 ease-in-out"
            style={{ transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)` }}
          >
            {listings.map((listing) => (
              <div 
                key={listing.id} 
                className="flex-shrink-0 px-2"
                style={{ width: `${100 / itemsPerView}%` }}
              >
                <ProductCard listing={listing} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});

// Main component with optimization wrapper
export default function BestSellersSection({ activeVariant }) {
  return (
    <OptimizedSectionWrapper
      sectionName="bestSellers"
      dataLoader={sectionLoaders.bestSellers}
      priority="high"
      eager={true} // Load immediately as it's above the fold
      className="mb-12"
    >
      <BestSellersContent activeVariant={activeVariant} />
    </OptimizedSectionWrapper>
  );
}
