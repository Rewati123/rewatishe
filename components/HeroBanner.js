"use client";

import { HeroSlider } from "@/components/HeroSlider";
import { useSlides } from "@/hooks/use-slides";

export function HeroBanner({ type = "home" }) {
  const { slides, loading, error } = useSlides(type);

  if (loading) {
    return (
      <div className="h-48 xs:h-56 sm:h-64 md:h-72 lg:h-80 bg-gray-200 animate-pulse rounded-lg mx-2 xs:mx-3 sm:mx-4 my-2 xs:my-3 sm:my-4"></div>
    );
  }

  if (error) {
    return (
      <div className="h-48 xs:h-56 sm:h-64 md:h-72 lg:h-80 bg-gray-100 flex items-center justify-center mx-2 xs:mx-3 sm:mx-4 my-2 xs:my-3 sm:my-4 rounded-lg">
        <p className="text-gray-500 text-sm xs:text-base">
          Unable to load slides
        </p>
      </div>
    );
  }

  if (slides.length > 0) {
    return (
      <HeroSlider
        slides={slides.map((slide) => ({ ...slide, id: Number(slide.id) }))}
      />
    );
  }

  return (
    <div className="h-48 xs:h-56 sm:h-64 md:h-72 lg:h-80 bg-gradient-to-r from-brand to-brand-700 flex items-center justify-center mx-2 xs:mx-3 sm:mx-4 my-2 xs:my-3 sm:my-4 rounded-lg">
      <div className="text-center text-white px-4">
        <h1 className="text-xl xs:text-2xl sm:text-3xl md:text-4xl font-bold mb-2">
          Welcome to SHEconomy
        </h1>
        <p className="text-sm xs:text-base sm:text-lg md:text-xl">
          Your platform for women's social commerce
        </p>
      </div>
    </div>
  );
}
