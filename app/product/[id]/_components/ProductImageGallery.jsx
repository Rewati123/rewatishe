import { useState, memo, useRef } from "react";

const ProductImageGallery = memo(({ images, title, listingType }) => {
  const [selectedImage, setSelectedImage] = useState(0);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [touchStart, setTouchStart] = useState({ x: 0, y: 0 });
  const [touchStartTime, setTouchStartTime] = useState(0);
  const imageContainerRef = useRef(null);
  const carouselRef = useRef(null);

  const MIN_SCALE = 1;
  const MAX_SCALE = 4;
  const ZOOM_STEP = 0.5;

  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return "/placeholder.svg";
    return imageUrl.startsWith("http")
      ? imageUrl
      : `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${imageUrl}`;
  };

  const handleImageError = (e, imageUrl) => {
    if (imageUrl && !e.target.src.includes("cloudfront")) {
      const cloudPath =
        listingType === "service" ? "images/detailed/15" : "images/detailed/15";
      e.target.src = `https://dfasp73o8frrg.cloudfront.net/${cloudPath}/${imageUrl}`;
    } else {
      e.target.src = "/placeholder.svg";
    }
  };

  const handleZoomIn = (e) => {
    e?.stopPropagation();
    setScale((prevScale) => Math.min(prevScale + ZOOM_STEP, MAX_SCALE));
  };

  const handleZoomOut = (e) => {
    e?.stopPropagation();
    const newScale = Math.max(scale - ZOOM_STEP, MIN_SCALE);
    setScale(newScale);
    
    if (newScale === MIN_SCALE) {
      setPosition({ x: 0, y: 0 });
    }
  };

  const handleReset = () => {
    setScale(MIN_SCALE);
    setPosition({ x: 0, y: 0 });
  };

  // Mouse event handlers
  const handleMouseDown = (e) => {
    if (scale > MIN_SCALE) {
      e.preventDefault();
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging && scale > MIN_SCALE) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      
      setPosition({
        x: newX,
        y: newY,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  // Touch event handlers for swiping (carousel)
  const handleTouchStartForSwipe = (e) => {
    if (scale === MIN_SCALE) {
      setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
      setTouchStartTime(Date.now());
    }
  };

  const handleTouchEndForSwipe = (e) => {
    if (scale === MIN_SCALE) {
      const touchEnd = e.changedTouches[0];
      const diffX = touchStart.x - touchEnd.clientX;
      const diffY = touchStart.y - touchEnd.clientY;
      const timeDiff = Date.now() - touchStartTime;

      // Only process horizontal swipe if it's not a vertical drag
      if (Math.abs(diffX) > 50 && Math.abs(diffY) < 100 && timeDiff < 500) {
        if (diffX > 0) {
          setSelectedImage((prev) => (prev + 1) % images.length);
        } else {
          setSelectedImage((prev) => (prev - 1 + images.length) % images.length);
        }
      }
    }
  };

  // Touch event handlers for dragging (when zoomed)
  const handleTouchStartForDrag = (e) => {
    if (scale > MIN_SCALE) {
      e.preventDefault();
      setIsDragging(true);
      const touch = e.touches[0];
      setDragStart({
        x: touch.clientX - position.x,
        y: touch.clientY - position.y,
      });
    }
  };

  const handleTouchMoveForDrag = (e) => {
    if (isDragging && scale > MIN_SCALE) {
      e.preventDefault();
      const touch = e.touches[0];
      const newX = touch.clientX - dragStart.x;
      const newY = touch.clientY - dragStart.y;
      
      setPosition({
        x: newX,
        y: newY,
      });
    }
  };

  const handleTouchEndForDrag = () => {
    setIsDragging(false);
  };

  const handleThumbnailClick = (index) => {
    setSelectedImage(index);
    handleReset();
  };

  const handlePrevClick = () => {
    setSelectedImage((prev) => (prev - 1 + images.length) % images.length);
    handleReset();
  };

  const handleNextClick = () => {
    setSelectedImage((prev) => (prev + 1) % images.length);
    handleReset();
  };

  if (!images || images.length === 0) {
    return (
      <div className="flex flex-col">
        <div className="w-full max-w-2xl h-[500px] bg-gray-200 rounded-lg flex items-center justify-center">
          <span className="text-gray-500">No image available</span>
        </div>
      </div>
    );
  }

  const mainImageUrl = getImageUrl(images[selectedImage]?.image_url);
  const isZoomed = scale > MIN_SCALE;

  return (
    <div className="flex flex-col">
      {/* Main Image Container - Fixed dimensions */}
      <div 
        className="relative w-full max-w-2xl h-[500px] min-h-[500px] flex items-center justify-center rounded-lg overflow-hidden bg-gray-100 p-4"
        style={{ 
          maxHeight: '500px',
          isolation: 'isolate' // Creates a new stacking context
        }}
      >
        {/* Navigation Arrows - Very low z-index */}
        {images.length > 1 && !isZoomed && (
          <>
            <button
              onClick={handlePrevClick}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-pink-600 rounded-full p-2 shadow-lg border transition-colors"
              style={{ zIndex: 5 }}
              aria-label="Previous image"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={handleNextClick}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-pink-600 rounded-full p-2 shadow-lg border transition-colors"
              style={{ zIndex: 5 }}
              aria-label="Next image"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        <div
          ref={imageContainerRef}
          className={`relative w-full h-full overflow-hidden ${
            isDragging ? 'cursor-grabbing' : isZoomed ? 'cursor-grab' : 'cursor-default'
          }`}
          // Mouse events
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          // Touch events for swiping (when not zoomed)
          onTouchStart={isZoomed ? handleTouchStartForDrag : handleTouchStartForSwipe}
          onTouchMove={isZoomed ? handleTouchMoveForDrag : undefined}
          onTouchEnd={isZoomed ? handleTouchEndForDrag : handleTouchEndForSwipe}
          style={{ 
            touchAction: isZoomed ? 'none' : 'pan-y pinch-zoom',
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none',
            userSelect: 'none',
            zIndex: 1
          }}
        >
          <div
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 0.2s ease-out',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1
            }}
          >
            <img
              src={mainImageUrl}
              alt={title || "Product image"}
              className="object-contain pointer-events-none select-none"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
                transition: scale === MIN_SCALE ? 'opacity 0.5s ease-in-out' : 'none',
                WebkitTouchCallout: 'none',
              }}
              onError={(e) => handleImageError(e, images[selectedImage]?.image_url)}
              draggable={false}
            />
          </div>

          {/* Zoom Controls - Very low z-index */}
          <div 
            className="absolute bottom-3 right-3 flex flex-col gap-2"
            style={{ zIndex: 10 }}
          >
            <button
              onClick={handleZoomIn}
              disabled={scale >= MAX_SCALE}
              className="bg-white text-pink-600 rounded-full p-2 shadow-lg border hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7"
                />
              </svg>
            </button>
            <button
              onClick={handleZoomOut}
              disabled={scale <= MIN_SCALE}
              className="bg-white rounded-full text-pink-600 p-2 shadow-lg border hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM7 10h6"
                />
              </svg>
            </button>
            {isZoomed && (
              <button
                onClick={handleReset}
                className="bg-white text-pink-600 rounded-full p-2 shadow-lg border hover:bg-gray-50 transition-colors"
                title="Reset Zoom"
                aria-label="Reset Zoom"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            )}
          </div>

          {/* Zoom Level Indicator - Very low z-index */}
          {isZoomed && (
            <div 
              className="absolute top-3 left-3 bg-pink-600 bg-opacity-70 text-white text-xs px-3 py-1.5 rounded pointer-events-none"
              style={{ zIndex: 8 }}
            >
              {Math.round(scale * 100)}%
            </div>
          )}

          {/* Instruction Hint - Very low z-index */}
          {!isZoomed && images.length > 1 && (
            <div 
              className="absolute bottom-3 left-3 bg-pink-600 bg-opacity-70 text-white text-xs px-2 py-1 rounded pointer-events-none"
              style={{ zIndex: 8 }}
            >
              Swipe or click thumbnails
            </div>
          )}
          {isZoomed && (
            <div 
              className="absolute bottom-3 left-3 bg-pink-600 bg-opacity-70 text-white text-xs px-2 py-1 rounded pointer-events-none"
              style={{ zIndex: 8 }}
            >
              Drag to pan
            </div>
          )}
        </div>

        {/* Image Counter - Very low z-index */}
        {images.length > 1 && !isZoomed && (
          <div 
            className="absolute top-3 right-3 bg-pink-600 bg-opacity-70 text-white text-xs px-3 py-1.5 rounded pointer-events-none"
            style={{ zIndex: 8 }}
          >
            {selectedImage + 1} / {images.length}
          </div>
        )}
      </div>

      {/* Carousel Indicators */}
      {images.length > 1 && !isZoomed && (
        <div className="flex justify-center gap-2 py-3">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={() => handleThumbnailClick(index)}
              className={`h-2 rounded-full transition-all ${
                selectedImage === index
                  ? "bg-pink-600 w-6"
                  : "bg-gray-300 w-2 hover:bg-gray-400"
              }`}
              aria-label={`Go to image ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto py-2" ref={carouselRef}>
          {images.map((image, index) => {
            const thumbnailUrl = getImageUrl(image.image_url);
            return (
              <button
                key={image.id || index}
                className={`flex-shrink-0 w-24 h-24 flex items-center justify-center bg-gray-100 rounded-md overflow-hidden border-2 transition-all ${
                  selectedImage === index ? "border-pink-500 scale-105" : "border-gray-300"
                } hover:border-pink-400`}
                onClick={() => handleThumbnailClick(index)}
              >
                <div className="relative w-full h-full">
                  <img
                    src={thumbnailUrl}
                    alt={`${title} thumbnail ${index + 1}`}
                    className="object-contain w-full h-full"
                    onError={(e) => handleImageError(e, image.image_url)}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

ProductImageGallery.displayName = "ProductImageGallery";

export default ProductImageGallery;