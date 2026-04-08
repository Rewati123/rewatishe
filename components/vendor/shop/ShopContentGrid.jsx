import ContactDetails from "./components/ContactDetails";
import LocationCard from "./components/LocationCard";
import CategoriesCard from "./components/CategoriesCard";
import BusinessDetails from "./components/BusinessDetails";
import AdditionalInfo from "./components/AdditionalInfo";
import SocialMedia from "./components/SocialMedia";

export default function ShopContentGrid({ shop }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column - Contact & Location */}
      <div className="lg:col-span-1 space-y-6">
        <ContactDetails shop={shop} />
        <LocationCard shop={shop} />
      </div>

      {/* Middle Column - Categories & Business Info */}
      <div className="lg:col-span-1 space-y-6">
        <CategoriesCard shop={shop} />
        <BusinessDetails shop={shop} />
        <AdditionalInfo shop={shop} />
      </div>

      {/* Right Column - Social Media */}
      <div className="lg:col-span-1">
        <SocialMedia shop={shop} />
      </div>
    </div>
  );
}
