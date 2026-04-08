'use client';

import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from 'lucide-react';

const PromoBanner = ({
  banners = [
    {
      id: 1,
      title: "Special Offer!",
      description: "Get 50% off on all women's products",
      buttonText: "Shop Now",
      gradient: "from-brand to-brand-700",
      onButtonClick: () => {}
    },
    {
      id: 2,
      title: "New Arrivals!",
      description: "Discover the latest fashion trends",
      buttonText: "Explore",
      gradient: "from-purple-500 to-purple-700",
      onButtonClick: () => {}
    },
    {
      id: 3,
      title: "Free Shipping!",
      description: "Free delivery on orders above ₹999",
      buttonText: "Order Now",
      gradient: "from-green-500 to-green-700",
      onButtonClick: () => {}
    }
  ],
  autoSlide = true,
  autoSlideInterval = 5000,
  showNavigation = true,
  showIndicators = true
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-slide functionality
  useEffect(() => {
    if (!autoSlide || banners.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) =>
        prevIndex === banners.length - 1 ? 0 : prevIndex + 1
      );
    }, autoSlideInterval);

    return () => clearInterval(interval);
  }, [autoSlide, autoSlideInterval, banners.length]);

  const nextSlide = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === banners.length - 1 ? 0 : prevIndex + 1
    );
  };

  const prevSlide = () => {
    setCurrentIndex((prevIndex) =>
      prevIndex === 0 ? banners.length - 1 : prevIndex - 1
    );
  };

  const goToSlide = (index) => {
    setCurrentIndex(index);
  };

  // If only one banner or no banners, render simple version
  if (banners.length <= 1) {
    const banner = banners[0] || {
      title: "Special Offer!",
      description: "Get 50% off on all women's products",
      buttonText: "Shop Now",
      gradient: "from-brand to-brand-700",
      onButtonClick: () => {}
    };

    return (
      <div className="w-full px-4 pb-6">
        <div className={`bg-gradient-to-r ${banner.gradient} rounded-lg p-6 text-white`}>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            {/* Text Section */}
            <div>
              <h2 className="text-xl md:text-2xl font-bold mb-2">{banner.title}</h2>
              <p className="text-base md:text-lg">{banner.description}</p>
            </div>

            {/* Button Section */}
            <button
              onClick={banner.onButtonClick}
              className="bg-white text-brand px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition"
            >
              {banner.buttonText}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-4 pb-6">
      <div className="relative overflow-hidden rounded-lg">
        {/* Banners Carousel */}
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {banners.map((banner) => (
            <div
              key={banner.id}
              className={`w-full flex-shrink-0 bg-gradient-to-r ${banner.gradient} p-6 text-white`}
            >
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                {/* Text Section */}
                <div>
                  <h2 className="text-xl md:text-2xl font-bold mb-2">{banner.title}</h2>
                  <p className="text-base md:text-lg">{banner.description}</p>
                </div>

                {/* Button Section */}
                <button
                  onClick={banner.onButtonClick}
                  className="bg-white text-brand px-4 md:px-6 py-2 md:py-3 rounded-lg font-semibold hover:bg-gray-100 transition"
                >
                  {banner.buttonText}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        {showNavigation && (
          <>
            <button
              onClick={prevSlide}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-2 rounded-full transition-all duration-200"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-2 rounded-full transition-all duration-200"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Indicators */}
        {showIndicators && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`w-3 h-3 rounded-full transition-all duration-200 ${
                  index === currentIndex
                    ? 'bg-white'
                    : 'bg-white bg-opacity-50 hover:bg-opacity-75'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PromoBanner;
