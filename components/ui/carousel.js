'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import { cn } from '@/lib/utils';

export function Carousel({
  children,
  className,
  showArrows = true,
  showDots = false,
  spacing = 'gap-4',
  autoplay = false,
  autoplayDelay = 3000,
  loop = false
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop,
    align: 'start',
    containScroll: 'trimSnaps'
  });

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
  }, [emblaApi, onSelect]);

  // Auto-play functionality
  useEffect(() => {
    if (!emblaApi || !autoplay) return;

    const autoplayInterval = setInterval(() => {
      if (emblaApi.canScrollNext()) {
        emblaApi.scrollNext();
      } else if (loop) {
        emblaApi.scrollTo(0);
      }
    }, autoplayDelay);

    return () => clearInterval(autoplayInterval);
  }, [emblaApi, autoplay, autoplayDelay, loop]);

  return (
    <div className={cn('relative', className)}>
      {/* Previous Arrow */}
      {showArrows && canScrollPrev && (
        <button
          onClick={scrollPrev}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg rounded-full p-2 hover:bg-gray-50 transition-colors border"
          aria-label="Previous slide"
        >
          <ChevronLeft className="h-5 w-5 text-gray-600" />
        </button>
      )}

      {/* Next Arrow */}
      {showArrows && canScrollNext && (
        <button
          onClick={scrollNext}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg rounded-full p-2 hover:bg-gray-50 transition-colors border"
          aria-label="Next slide"
        >
          <ChevronRight className="h-5 w-5 text-gray-600" />
        </button>
      )}

      {/* Carousel Container */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className={cn('flex', spacing)}>
          {children}
        </div>
      </div>

      {/* Dots Indicator */}
      {showDots && emblaApi && (
        <div className="flex justify-center mt-4 space-x-2">
          {Array.from({ length: emblaApi.scrollSnapList().length }).map((_, index) => (
            <button
              key={index}
              onClick={() => emblaApi.scrollTo(index)}
              className={cn(
                'w-2 h-2 rounded-full transition-colors',
                emblaApi.selectedScrollSnap() === index
                  ? 'bg-brand'
                  : 'bg-gray-300 hover:bg-gray-400'
              )}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Helper component for responsive carousel items
export function CarouselItem({
  children,
  className,
  basis = {
    mobile: '1/2',
    tablet: '1/3', 
    desktop: '1/4',
    large: '1/6'
  }
}) {
  const getBasisClasses = () => {
    const classes = [];
    if (basis.mobile) classes.push(`basis-${basis.mobile}`);
    if (basis.tablet) classes.push(`md:basis-${basis.tablet}`);
    if (basis.desktop) classes.push(`lg:basis-${basis.desktop}`);
    if (basis.large) classes.push(`xl:basis-${basis.large}`);
    return classes.join(' ');
  };

  return (
    <div className={cn('flex-none', getBasisClasses(), className)}>
      {children}
    </div>
  );
}

// Specific carousel for product grids (Amazon-like style)
export function ProductCarousel({
  products,
  renderProduct,
  title,
  viewAllLink,
  icon: Icon,
  showViewAll = true,
  className,
  showArrows = true,
  showDots = false,
  autoplay = false,
  autoplayDelay = 3000,
  loop = false,
  spacing = "gap-3 md:gap-4"
}) {
  if (!products || products.length === 0) return null;

  return (
    <section className={cn('space-y-4', className)}>
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-6 h-6 text-brand" />}
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">{title}</h2>
        </div>
        {showViewAll && viewAllLink && (
          <a
            href={viewAllLink}
            className="text-brand hover:text-brand-600 font-medium text-sm md:text-base hover:underline"
          >
            View All
          </a>
        )}
      </div>

      {/* Carousel */}
      <Carousel
        showArrows={showArrows}
        showDots={showDots}
        autoplay={autoplay}
        autoplayDelay={autoplayDelay}
        loop={loop}
        spacing={spacing}
        className="px-8 md:px-12"
      >
        {products.map((product, index) => (
          <CarouselItem
            key={product.id || index}
            basis={{
              mobile: '1/2',
              tablet: '1/3',
              desktop: '1/4',
              large: '1/6'
            }}
          >
            {renderProduct(product)}
          </CarouselItem>
        ))}
      </Carousel>
    </section>
  );
}

// Specific carousel for shop grids
export function ShopCarousel({
  shops,
  renderShop,
  title,
  viewAllLink,
  icon: Icon,
  showViewAll = true,
  className,
  showArrows = true,
  showDots = false,
  autoplay = false,
  autoplayDelay = 3000,
  loop = false,
  spacing = "gap-3 md:gap-4"
}) {
  if (!shops || shops.length === 0) return null;

  return (
    <section className={cn('space-y-4', className)}>
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-6 h-6 text-brand" />}
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">{title}</h2>
        </div>
        {showViewAll && viewAllLink && (
          <a
            href={viewAllLink}
            className="text-brand hover:text-brand-600 font-medium text-sm md:text-base hover:underline"
          >
            View All
          </a>
        )}
      </div>

      {/* Carousel */}
      <Carousel
        showArrows={showArrows}
        showDots={showDots}
        autoplay={autoplay}
        autoplayDelay={autoplayDelay}
        loop={loop}
        spacing={spacing}
        className="px-8 md:px-12"
      >
        {shops.map((shop, index) => (
          <CarouselItem
            key={shop.id || index}
            basis={{
              mobile: '1/1',
              tablet: '1/2',
              desktop: '1/3',
              large: '1/4'
            }}
          >
            {renderShop(shop)}
          </CarouselItem>
        ))}
      </Carousel>
    </section>
  );
}
