"use client";

import { useState, useEffect } from "react";
import { Star, X, Camera, Loader2, Check, Truck, Package, Heart, Shield, Video } from "lucide-react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

export default function OrderReviewModal({
  orderId,
  productId,
  shopId,
  productName,
  productImage,
  onClose,
  onSuccess,
}) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  
  // Additional ratings
  const [qualityRating, setQualityRating] = useState(0);
  const [valueRating, setValueRating] = useState(0);
  const [shippingRating, setShippingRating] = useState(0);
  const [serviceRating, setServiceRating] = useState(0);
  
  const [hoverQuality, setHoverQuality] = useState(0);
  const [hoverValue, setHoverValue] = useState(0);
  const [hoverShipping, setHoverShipping] = useState(0);
  const [hoverService, setHoverService] = useState(0);
  
  const [reviewText, setReviewText] = useState("");
  const [reviewTitle, setReviewTitle] = useState("");
  const [images, setImages] = useState([]);
  const [video, setVideo] = useState(null);
  const [mediaType, setMediaType] = useState(null); // 'image' or 'video'
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submissionStep, setSubmissionStep] = useState("form");
  const [validationErrors, setValidationErrors] = useState({});
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);

  // Get current user on mount
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) {
        console.error("Error getting user:", error);
      } else {
        setCurrentUser(user);
        console.log("Current user:", user?.id);
      }
    };
    
    getCurrentUser();
  }, []);

  // Debug props on mount
  useEffect(() => {
    console.group("🔍 OrderReviewModal Props");
    console.log("orderId:", orderId, "| type:", typeof orderId, "| value:", orderId);
    console.log("listing_id:", productId, "| type:", typeof productId, "| value:", productId);
    console.log("shopId:", shopId, "| type:", typeof shopId, "| value:", shopId);
    console.log("productName:", productName);
    console.log("productImage:", productImage);
    console.groupEnd();
  }, [orderId, productId, shopId, productName, productImage]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      images.forEach(img => {
        if (img.preview) URL.revokeObjectURL(img.preview);
      });
      if (video?.preview) URL.revokeObjectURL(video.preview);
    };
  }, [images, video]);

  const handleImageUpload = (e) => {
    // Agar pehle se video hai to clear karo
    if (mediaType === 'video') {
      if (video?.preview) URL.revokeObjectURL(video.preview);
      setVideo(null);
    }
    
    const files = Array.from(e.target.files);
    const remainingSlots = 5 - images.length;
    
    if (remainingSlots <= 0) {
      alert("You can only upload up to 5 images");
      return;
    }

    const validFiles = files.slice(0, remainingSlots).filter(file => {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        alert(`${file.name} is not a valid image type. Please use JPG, PNG, or WebP.`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} is too large. Maximum size is 5MB.`);
        return false;
      }
      return true;
    });

    const newImages = validFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      name: file.name,
    }));

    setImages([...images, ...newImages]);
    setMediaType('image');
  };

  const handleVideoUpload = (e) => {
    // Agar pehle se images hain to clear karo
    if (images.length > 0) {
      images.forEach(img => URL.revokeObjectURL(img.preview));
      setImages([]);
    }
    
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate video
    const validTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
    if (!validTypes.includes(file.type)) {
      alert("Please upload a valid video file (MP4, WebM, or MOV)");
      return;
    }
    
    if (file.size > 50 * 1024 * 1024) { // 50MB max for video
      alert("Video is too large. Maximum size is 50MB.");
      return;
    }
    
    setVideo({
      file,
      preview: URL.createObjectURL(file),
      name: file.name,
      type: file.type
    });
    setMediaType('video');
  };

  const removeImage = (indexToRemove) => {
    URL.revokeObjectURL(images[indexToRemove].preview);
    const newImages = images.filter((_, index) => index !== indexToRemove);
    setImages(newImages);
    if (newImages.length === 0) {
      setMediaType(null);
    }
  };

  const removeVideo = () => {
    if (video?.preview) URL.revokeObjectURL(video.preview);
    setVideo(null);
    setMediaType(null);
  };

  // Function to upload media to Supabase storage
  const uploadMediaToStorage = async () => {
    if (!mediaType) return { images: [], videos: [] };

    const bucketName = 'listing-review';
    const folderPath = `reviews/${orderId}/${productId}`;
    const uploadedImages = [];
    const uploadedVideos = [];

    try {
      if (mediaType === 'image') {
        // Upload images
        for (let i = 0; i < images.length; i++) {
          const img = images[i];
          const fileExt = img.file.name.split('.').pop();
          const fileName = `image_${Date.now()}_${i}.${fileExt}`;
          const filePath = `${folderPath}/${fileName}`;

          setUploadProgress(Math.round(((i + 1) / images.length) * 50)); // 0-50% for images

          const { data, error } = await supabase.storage
            .from(bucketName)
            .upload(filePath, img.file, {
              cacheControl: '3600',
              upsert: false
            });

          if (error) {
            console.error("Upload error:", error);
            throw error;
          }

          const { data: { publicUrl } } = supabase.storage
            .from(bucketName)
            .getPublicUrl(filePath);

          uploadedImages.push(publicUrl);
          console.log(`Image ${i + 1} uploaded:`, publicUrl);
        }
      } 
      else if (mediaType === 'video') {
        // Upload video
        setUploadProgress(75); // 75% for video
        
        const fileExt = video.file.name.split('.').pop();
        const fileName = `video_${Date.now()}.${fileExt}`;
        const filePath = `${folderPath}/${fileName}`;

        const { data, error } = await supabase.storage
          .from(bucketName)
          .upload(filePath, video.file, {
            cacheControl: '3600',
            upsert: false
          });

        if (error) {
          console.error("Upload error:", error);
          throw error;
        }

        const { data: { publicUrl } } = supabase.storage
          .from(bucketName)
          .getPublicUrl(filePath);

        uploadedVideos.push(publicUrl);
        console.log("Video uploaded:", publicUrl);
      }

      setUploadProgress(100);
      return { images: uploadedImages, videos: uploadedVideos };
      
    } catch (error) {
      console.error("Error uploading media:", error);
      throw new Error("Failed to upload media");
    } finally {
      setUploadProgress(0);
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (rating === 0) {
      errors.rating = "Please select an overall rating";
    }
    
    if (!orderId) {
      errors.orderId = "Order ID is missing";
    }
    
    if (!productId) {
      errors.listingId = "Listing ID is missing";
    }
    
    if (!shopId) {
      errors.shopId = "Shop ID is missing";
    }

    if (!currentUser) {
      errors.auth = "You must be logged in to submit a review";
    }

    if (reviewText.trim().length < 10) {
      errors.reviewText = "Review must be at least 10 characters";
    }

    if (reviewText.trim().length > 2000) {
      errors.reviewText = "Review must be less than 2000 characters";
    }

    if (reviewTitle.trim() && (reviewTitle.trim().length < 3 || reviewTitle.trim().length > 200)) {
      errors.reviewTitle = "Title must be between 3 and 200 characters";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Check if user has already reviewed this item
  const checkExistingReview = async () => {
    try {
      const { data, error } = await supabase
        .from('listing_reviews')
        .select('id')
        .eq('listing_id', productId)
        .eq('reviewer_id', currentUser?.id)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    } catch (error) {
      console.error("Error checking existing review:", error);
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setSubmissionStep("submitting");
    setValidationErrors({});

    try {
      // Check if user already reviewed this item
      const hasExistingReview = await checkExistingReview();
      if (hasExistingReview) {
        throw new Error("You have already reviewed this item");
      }

      let uploadedImages = [];
      let uploadedVideos = [];

      // Upload media if any
      if (mediaType) {
        console.log("Uploading media...");
        const mediaUrls = await uploadMediaToStorage();
        uploadedImages = mediaUrls.images;
        uploadedVideos = mediaUrls.videos;
        console.log("Media uploaded:", { uploadedImages, uploadedVideos });
      }

      // Prepare review data matching your listing_reviews table schema
      const reviewData = {
        listing_id: String(productId),
        reviewer_id: currentUser?.id,
        order_id: String(orderId),
        rating: Number(rating),
        title: reviewTitle.trim() || null,
        review_text: reviewText.trim(),
        quality_rating: qualityRating > 0 ? Number(qualityRating) : null,
        value_rating: valueRating > 0 ? Number(valueRating) : null,
        shipping_rating: shippingRating > 0 ? Number(shippingRating) : null,
        service_rating: serviceRating > 0 ? Number(serviceRating) : null,
        is_verified_purchase: true,
        review_type: 'listing',
        review_status: 'pending',
        helpful_count: 0,
        not_helpful_count: 0,
        reply_count: 0,
        review_images: uploadedImages,
        review_videos: uploadedVideos,
        analytics_data: {},
        review_metadata: {
          is_anonymous: Boolean(isAnonymous),
          shop_id: String(shopId),
          source: 'order_review',
          media_type: mediaType
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      console.log("Inserting review data:", reviewData);

      // Direct insert into listing_reviews table
      const { data, error } = await supabase
        .from('listing_reviews')
        .insert([reviewData])
        .select()
        .single();

      if (error) {
        console.error("Insert error:", error);
        
        // Handle specific error cases
        if (error.code === '23505') { // Unique violation
          throw new Error("You have already reviewed this item");
        } else if (error.code === '42501') { // RLS violation
          throw new Error("You don't have permission to submit a review");
        } else {
          throw new Error(error.message || "Failed to submit review");
        }
      }

      console.log("Review inserted successfully:", data);
      setSubmissionStep("success");
      
      setTimeout(() => {
        if (onSuccess) onSuccess(data);
        if (onClose) onClose();
      }, 2000);

    } catch (error) {
      console.error("Review submission error:", error);
      setValidationErrors({ submit: error.message });
      setSubmissionStep("form");
    }
  };

  // Rating component helper
  const RatingStars = ({ value, hover, setValue, setHover, label, icon: Icon }) => (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-gray-500" />}
        <label className="text-sm font-medium text-gray-700">{label}</label>
      </div>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setValue(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            className="focus:outline-none transition-transform hover:scale-110"
            disabled={submissionStep === "submitting"}
          >
            <Star
              className={`w-6 h-6 ${
                star <= (hover || value)
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );

  // Success View
  if (submissionStep === "success") {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Thank You!
          </h2>
          <p className="text-gray-600 mb-4">
            Your review has been submitted successfully.
          </p>
          <p className="text-sm text-gray-500">
            Closing automatically...
          </p>
        </div>
      </div>
    );
  }

  // Main Form View
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Write a Review
            </h2>
            <p className="text-sm text-gray-500 mt-1">{productName || "Product"}</p>
          </div>
          <button
            onClick={onClose}
            disabled={submissionStep === "submitting"}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          {/* Product Preview */}
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="w-16 h-16 bg-white rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
              {productImage ? (
                <Image
                  src={productImage}
                  alt={productName || "Product"}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  No img
                </div>
              )}
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-gray-900">{productName || "Product"}</h3>
              <p className="text-sm text-gray-500">Order #{orderId?.slice(0, 8)}</p>
            </div>
          </div>

          {/* Overall Rating */}
          <div className="border-b border-gray-200 pb-6">
            <RatingStars
              value={rating}
              hover={hoverRating}
              setValue={setRating}
              setHover={setHoverRating}
              label="Overall Rating"
              icon={Star}
            />
            {validationErrors.rating && (
              <p className="text-sm text-red-500 mt-2">{validationErrors.rating}</p>
            )}
          </div>

          {/* Detailed Ratings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-gray-200 pb-6">
            <RatingStars
              value={qualityRating}
              hover={hoverQuality}
              setValue={setQualityRating}
              setHover={setHoverQuality}
              label="Quality"
              icon={Package}
            />
            
            <RatingStars
              value={valueRating}
              hover={hoverValue}
              setValue={setValueRating}
              setHover={setHoverValue}
              label="Value for Money"
              icon={Heart}
            />
            
            <RatingStars
              value={shippingRating}
              hover={hoverShipping}
              setValue={setShippingRating}
              setHover={setHoverShipping}
              label="Shipping & Packaging"
              icon={Truck}
            />
            
            <RatingStars
              value={serviceRating}
              hover={hoverService}
              setValue={setServiceRating}
              setHover={setHoverService}
              label="Seller Service"
              icon={Shield}
            />
          </div>

          {/* Review Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Review Title (Optional)
            </label>
            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand/20 focus:border-brand"
              placeholder="Summarize your experience..."
              disabled={submissionStep === "submitting"}
              maxLength={200}
            />
            <div className="flex justify-end text-xs text-gray-500 mt-1">
              {reviewTitle.length}/200
            </div>
            {validationErrors.reviewTitle && (
              <p className="text-sm text-red-500 mt-1">{validationErrors.reviewTitle}</p>
            )}
          </div>

          {/* Review Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Review <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              placeholder="What did you like or dislike? How was the quality? Share your experience... (minimum 10 characters)"
              disabled={submissionStep === "submitting"}
              maxLength={2000}
            />
            <div className="flex justify-between text-xs mt-1">
              <span className={reviewText.trim().length < 10 ? "text-red-500" : "text-gray-500"}>
                {reviewText.trim().length}/10 minimum
              </span>
              <span className="text-gray-500">
                {reviewText.length}/2000
              </span>
            </div>
            {validationErrors.reviewText && (
              <p className="text-sm text-red-500 mt-1">{validationErrors.reviewText}</p>
            )}
          </div>

          {/* Media Upload - Either Images OR Video */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Add Media (Optional - Choose either photos or a video)
            </label>
            
            {/* Media Type Selection */}
            {!mediaType && (
              <div className="flex gap-4 mb-4">
                <label className="flex-1 border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-brand/50 transition-colors text-center">
                  <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <span className="text-sm text-gray-600">Upload Photos</span>
                  <span className="text-xs text-gray-500 block mt-1">Max 5 images, 5MB each</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/jpg,image/webp"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={submissionStep === "submitting"}
                  />
                </label>
                
                <label className="flex-1 border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-brand/50 transition-colors text-center">
                  <Video className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <span className="text-sm text-gray-600">Upload Video</span>
                  <span className="text-xs text-gray-500 block mt-1">MP4, WebM, MOV (Max 50MB)</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={handleVideoUpload}
                    className="hidden"
                    disabled={submissionStep === "submitting"}
                  />
                </label>
              </div>
            )}

            {/* Images Preview */}
            {mediaType === 'image' && images.length > 0 && (
              <div className="mt-3">
                <div className="flex flex-wrap gap-3">
                  {images.map((img, index) => (
                    <div key={`image-${index}-${img.name}`} className="relative group">
                      <img
                        src={img.preview}
                        alt={`Review ${index + 1}`}
                        className="w-20 h-20 object-cover rounded-lg border border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        disabled={submissionStep === "submitting"}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  
                  {images.length < 5 && (
                    <label className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-brand/50 transition-colors">
                      <Camera className="w-6 h-6 text-gray-400" />
                      <span className="text-xs text-gray-500 mt-1">Add More</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/jpg,image/webp"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={submissionStep === "submitting"}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* Video Preview */}
            {mediaType === 'video' && video && (
              <div className="mt-3">
                <div className="relative inline-block">
                  <video 
                    src={video.preview} 
                    controls 
                    className="max-h-60 rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={removeVideo}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    disabled={submissionStep === "submitting"}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">{video.name}</p>
              </div>
            )}

            {/* Upload Progress Bar */}
            {uploadProgress > 0 && (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Uploading media...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-brand transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Clear Media Button */}
            {mediaType && (
              <button
                type="button"
                onClick={() => {
                  if (mediaType === 'image') {
                    images.forEach(img => URL.revokeObjectURL(img.preview));
                    setImages([]);
                  } else {
                    if (video?.preview) URL.revokeObjectURL(video.preview);
                    setVideo(null);
                  }
                  setMediaType(null);
                }}
                className="mt-2 text-sm text-red-600 hover:text-red-700"
                disabled={submissionStep === "submitting"}
              >
                Clear and choose different media type
              </button>
            )}
          </div>

          {/* Anonymous Option */}
          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
            <input
              type="checkbox"
              id="anonymous"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="rounded border-gray-300 text-brand focus:ring-brand"
              disabled={submissionStep === "submitting"}
            />
            <label htmlFor="anonymous" className="text-sm text-gray-700">
              Post this review anonymously (your name won't be shown)
            </label>
          </div>

          {/* Error Message */}
          {validationErrors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{validationErrors.submit}</p>
            </div>
          )}

          {/* Auth Error */}
          {validationErrors.auth && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-700">{validationErrors.auth}</p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={submissionStep === "submitting"}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={rating === 0 || reviewText.trim().length < 10 || submissionStep === "submitting" || !currentUser}
              className="flex-1 px-4 py-2 bg-brand text-white rounded-lg hover:bg-brand/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submissionStep === "submitting" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {uploadProgress > 0 ? `Uploading ${uploadProgress}%` : "Submitting..."}
                </>
              ) : (
                "Submit Review"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}