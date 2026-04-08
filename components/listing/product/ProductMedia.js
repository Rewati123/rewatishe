"use client";

import Image from "next/image";

export function ProductMedia({ images }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
      {images?.map((image) => (
        <div
          key={image.id}
          className="relative aspect-square rounded-lg overflow-hidden border"
        >
          <Image
            src={image.image_url}
            alt={image.alt_text || "Product image"}
            fill
            className="object-cover"
          />
          {image.is_primary && (
            <div className="absolute top-2 left-2 bg-primary text-primary-foreground px-2 py-1 rounded text-xs">
              Primary
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
