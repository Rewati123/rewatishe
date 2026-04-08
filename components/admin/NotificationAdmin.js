"use client";

import { useState } from "react";
import {
  sendAdToGuestUsers,
  sendOfferToAllUsers,
} from "@/lib/oneSignalTargeting";

/**
 * Admin component for sending notifications to different user segments
 * This component provides an interface for marketing teams to send targeted notifications
 */
export default function NotificationAdmin() {
  const [adData, setAdData] = useState({
    title: "",
    message: "",
    url: "",
    imageUrl: "",
    category: "general",
  });

  const [offerData, setOfferData] = useState({
    title: "",
    message: "",
    url: "",
    imageUrl: "",
    discount: "",
    promoCode: "",
    expiresAt: "",
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSendAd = async () => {
    setLoading(true);
    setResult(null);

    try {
      const result = await sendAdToGuestUsers({
        title: adData.title,
        message: adData.message,
        url: adData.url,
        imageUrl: adData.imageUrl || undefined,
        metadata: {
          category: adData.category,
          campaignId: `ad_${Date.now()}`,
        },
      });

      setResult({
        type: "success",
        message: `Advertisement sent successfully! Recipients: ${
          result.recipients || "N/A"
        }`,
      });

      // Reset form
      setAdData({
        title: "",
        message: "",
        url: "",
        imageUrl: "",
        category: "general",
      });
    } catch (error) {
      setResult({
        type: "error",
        message: `Failed to send advertisement: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendOffer = async () => {
    setLoading(true);
    setResult(null);

    try {
      const result = await sendOfferToAllUsers({
        title: offerData.title,
        message: offerData.message,
        url: offerData.url,
        imageUrl: offerData.imageUrl || undefined,
        metadata: {
          discount: offerData.discount,
          promoCode: offerData.promoCode,
          expiresAt: offerData.expiresAt,
        },
      });

      setResult({
        type: "success",
        message: `Offer sent successfully! Recipients: ${
          result.recipients || "N/A"
        }`,
      });

      // Reset form
      setOfferData({
        title: "",
        message: "",
        url: "",
        imageUrl: "",
        discount: "",
        promoCode: "",
        expiresAt: "",
      });
    } catch (error) {
      setResult({
        type: "error",
        message: `Failed to send offer: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">
        📢 Notification Management
      </h1>

      {/* Result Message */}
      {result && (
        <div
          className={`p-4 rounded-lg ${
            result.type === "success"
              ? "bg-green-100 text-green-800 border border-green-200"
              : "bg-red-100 text-red-800 border border-red-200"
          }`}
        >
          {result.message}
        </div>
      )}

      {/* Send Advertisement to Guest Users */}
      <div className="bg-white p-6 rounded-lg shadow-md border">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          🎯 Send Advertisement to Guest Users
        </h2>
        <p className="text-gray-600 mb-4">
          Target visitors who haven't signed up yet with promotional content and
          special offers.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <input
            type="text"
            placeholder="Advertisement Title"
            value={adData.title}
            onChange={(e) => setAdData({ ...adData, title: e.target.value })}
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <input
            type="text"
            placeholder="Landing Page URL"
            value={adData.url}
            onChange={(e) => setAdData({ ...adData, url: e.target.value })}
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <textarea
          placeholder="Advertisement Message"
          value={adData.message}
          onChange={(e) => setAdData({ ...adData, message: e.target.value })}
          rows={3}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-4"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <input
            type="url"
            placeholder="Image URL (optional)"
            value={adData.imageUrl}
            onChange={(e) => setAdData({ ...adData, imageUrl: e.target.value })}
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <select
            value={adData.category}
            onChange={(e) => setAdData({ ...adData, category: e.target.value })}
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="general">General</option>
            <option value="fashion">Fashion</option>
            <option value="electronics">Electronics</option>
            <option value="home">Home & Garden</option>
            <option value="sports">Sports</option>
          </select>
        </div>

        <button
          onClick={handleSendAd}
          disabled={loading || !adData.title || !adData.message || !adData.url}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? "Sending..." : "Send Advertisement to Guests"}
        </button>
      </div>

      {/* Send Offer to All Users */}
      <div className="bg-white p-6 rounded-lg shadow-md border">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          🎁 Send Offer to All Users
        </h2>
        <p className="text-gray-600 mb-4">
          Send promotional offers to both authenticated users and guest users.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <input
            type="text"
            placeholder="Offer Title"
            value={offerData.title}
            onChange={(e) =>
              setOfferData({ ...offerData, title: e.target.value })
            }
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
          <input
            type="text"
            placeholder="Offer URL"
            value={offerData.url}
            onChange={(e) =>
              setOfferData({ ...offerData, url: e.target.value })
            }
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>

        <textarea
          placeholder="Offer Message"
          value={offerData.message}
          onChange={(e) =>
            setOfferData({ ...offerData, message: e.target.value })
          }
          rows={3}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent mb-4"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <input
            type="text"
            placeholder="Discount (e.g., 20%)"
            value={offerData.discount}
            onChange={(e) =>
              setOfferData({ ...offerData, discount: e.target.value })
            }
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
          <input
            type="text"
            placeholder="Promo Code"
            value={offerData.promoCode}
            onChange={(e) =>
              setOfferData({ ...offerData, promoCode: e.target.value })
            }
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
          <input
            type="datetime-local"
            value={offerData.expiresAt}
            onChange={(e) =>
              setOfferData({ ...offerData, expiresAt: e.target.value })
            }
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>

        <input
          type="url"
          placeholder="Offer Image URL (optional)"
          value={offerData.imageUrl}
          onChange={(e) =>
            setOfferData({ ...offerData, imageUrl: e.target.value })
          }
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent mb-4"
        />

        <button
          onClick={handleSendOffer}
          disabled={
            loading || !offerData.title || !offerData.message || !offerData.url
          }
          className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? "Sending..." : "Send Offer to All Users"}
        </button>
      </div>

      {/* User Segments Info */}
      <div className="bg-gray-50 p-6 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 mb-3">
          📊 User Segments
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-white p-4 rounded border">
            <h4 className="font-medium text-blue-600 mb-2">Guest Users</h4>
            <ul className="text-gray-600 space-y-1">
              <li>• Receive advertisements and promotions</li>
              <li>• Tagged with user_type: "guest"</li>
              <li>• No personal information stored</li>
              <li>• Focus on conversion and engagement</li>
            </ul>
          </div>
          <div className="bg-white p-4 rounded border">
            <h4 className="font-medium text-green-600 mb-2">
              Authenticated Users
            </h4>
            <ul className="text-gray-600 space-y-1">
              <li>• Receive personalized notifications</li>
              <li>• Order updates and account information</li>
              <li>• Tagged with user_type: "authenticated"</li>
              <li>• Also receive offers and promotions</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
