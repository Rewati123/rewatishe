"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import html2pdf from "html2pdf.js";
import useAuthStore from "@/stores/authStore";
import useShopStore from "@/stores/shopStore";
import MessageModal from "@/components/Community/profile/MessageModal";
import ProfileDeleteModal from "@/components/Community/profile/ProfileDeleteModal";
import ShopDeleteConfirmation from "@/components/vendor/shop/ShopDeleteConfirmation";
import { useRouter } from "next/navigation";
export default function ResourceModal({ isOpen, onClose, pdfRef, profile, ...props }) {
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showProfileDeleteModal, setShowProfileDeleteModal] = useState(false);
  const [showShopDeleteModal, setShowShopDeleteModal] = useState(false);
  
  const { currentShop, getMyShop } = useShopStore();
  const router = useRouter();
  // Format date helper
const formatDate = (isoDateString) => {
  if (!isoDateString) return "";
  const date = new Date(isoDateString);
  const options = { year: "numeric", month: "long" }; // Example: July 2025
  return date.toLocaleDateString("en-US", options);
};

  const handleDeleteProfile = async () => {
    try {
      // First check if user has a shop
      const shopResult = await getMyShop(profile?.id);
      
      if (shopResult.success && shopResult.data) {
        // User has a shop, show shop delete modal first
        setShowShopDeleteModal(true);
      } else {
        // User doesn't have a shop, show profile delete modal directly
        setShowProfileDeleteModal(true);
      }
    } catch (error) {
      console.error('Error checking shop status:', error);
      // If there's an error checking shop status, show profile delete modal anyway
      setShowProfileDeleteModal(true);
    }
  };

  const handleShopDeleteSuccess = () => {
    // After shop is successfully deleted, show profile delete modal
    setShowShopDeleteModal(false);
    setShowProfileDeleteModal(true);
  };

  const handleDownloadPDF = () => {
    if (!pdfRef?.current) return;

    const element = pdfRef.current;

    const opt = {
      margin: 0.5,
      filename: `${profile?.full_name || "user-profile"}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
    };

    html2pdf()
      .set(opt)
      .from(element)
      .save()
      .then(() => {
        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
        }, 3000);
      });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg w-96 p-4">
        {/* Header */}
        <div className="flex justify-between items-center border-b pb-2">
          <h2 className="text-lg font-semibold">Resources</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-4 space-y-3">
        <button
  className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
  onClick={() => setShowMessageModal(true)}
>
  📩 Send profile in a message
</button>

          <button
            onClick={handleDownloadPDF}
            className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
          >
            📄 Save to PDF
          </button>
         <button
      onClick={() => router.push("/community/my-items/saved-posts")}
      className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
    >
      💾 Saved items
    </button>
      <button
  onClick={() => router.push(`/community/recent-activity/all/${profile?.id}`)}
  className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
>
  📊 Activity
</button>
          <button
            className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
            onClick={() => setShowAboutModal(true)}
          >
            ℹ️ About this profile
          </button>
          
          {/* Profile Delete Button */}
          <button
            className="w-full text-left p-3 border rounded-lg hover:bg-red-50 text-red-600 border-red-200"
            onClick={handleDeleteProfile}
          >
            🗑️ Delete profile
          </button>
        </div>

        {/* About This Profile Modal */}
        {showAboutModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
            <div className="bg-white rounded-lg shadow-lg max-w-sm w-full p-6 relative">
              {/* Close button */}
              <button
                className="absolute top-4 right-4 text-gray-600 hover:text-gray-800 text-xl"
                onClick={() => setShowAboutModal(false)}
              >
                &times;
              </button>

              {/* Modal content */}
              <h2 className="text-lg font-semibold mb-4 text-gray-800">
                About this profile
              </h2>

              <div className="mb-4">
                <h3 className="font-bold text-gray-900">
                  {profile?.full_name || "Unknown User"}
                </h3>
                <p className="text-sm text-gray-500">
                  Joined {formatDate(profile?.created_at) || "Unknown date"}
                </p>
                <p className="text-sm text-gray-900">Contact information</p>
                <p className="text-sm text-gray-400 mb-1">
                  Updated over {formatDate(profile?.updated_at) || "Unknown date"}
                </p>
                <p className="text-sm text-gray-900">Profile photo</p>
                <p className="text-sm text-gray-400">
                  Updated over {formatDate(profile?.updated_at) || "Unknown date"}
                </p>
              </div>

              <hr className="my-3" />

              <div className="mb-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-gray-800 flex items-center">
                    Verifications <span className="ml-2">✅</span>
                  </p>
                  <a
                    href="#"
                    className="text-blue-600 text-sm hover:underline"
                  >
                    Learn how members verify information
                  </a>
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 mt-3">
                <p className="text-sm font-medium text-gray-800">
                  Add a verification badge
                </p>
                <p className="text-xs text-gray-500 mb-2">
                  Verified members get 50% more engagement on average
                </p>
                <button className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">
                  Verify now
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Success Message */}
        {showSuccess && (
          <div className="mt-4 text-green-600 text-sm">
            ✅ PDF downloaded successfully!
          </div>
        )}
      </div>

      {/* Shop Delete Confirmation Modal */}
      {showShopDeleteModal && currentShop && (
        <ShopDeleteConfirmation
          shop={currentShop}
          isOpen={showShopDeleteModal}
          onClose={() => setShowShopDeleteModal(false)}
          onSuccess={handleShopDeleteSuccess}
        />
      )}

      {/* Profile Delete Modal */}
      {showProfileDeleteModal && (
        <ProfileDeleteModal
          profile={profile}
          isOpen={showProfileDeleteModal}
          onClose={() => setShowProfileDeleteModal(false)}
        />
      )}

      {/* Message Modal */}
      {showMessageModal && (
        <MessageModal onClose={() => setShowMessageModal(false)} />
      )}
    </div>
  );
}
