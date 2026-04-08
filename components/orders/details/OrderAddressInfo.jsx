import { MapPin, Mail, Phone, User } from "lucide-react";

export default function OrderAddressInfo({ order, shippingAddress: shippingProp, billingAddress: billingProp }) {
  // Support being passed either a full `order` object or explicit addresses
  const shippingAddress = shippingProp || order?.shipping_address || order?.shippingAddress || order?.shipping || {};
  const billingAddress = billingProp || order?.billing_address || order?.billingAddress || order?.billing || {};

  const formatAddress = (address) => {
    if (!address || Object.keys(address || {}).length === 0) {
      return "No address provided";
    }

    // Normalize common address field names
    const line1 = address.address_line1 || address.line_1 || address.shipping_street || address.delivery_street || address.street || address.line1;
    const line2 = address.address_line2 || address.line_2 || address.line2 || address.unit || address.apartment;
    const city = address.city || address.shipping_city || address.delivery_city || address.town;
    const state = address.state || address.shipping_state || address.delivery_state || address.region;
    const postal = address.postal_code || address.shipping_postal_code || address.delivery_postal_code || address.postcode || address.zip;
    const country = address.country || address.shipping_country || address.delivery_country;

    const parts = [line1, line2, city, [state, postal].filter(Boolean).join(" "), country].filter(Boolean);

    return parts.join(", ");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Shipping Address */}
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-brand" />
          <h2 className="text-lg font-semibold text-gray-900">
            Shipping Address
          </h2>
        </div>

        {shippingAddress && Object.keys(shippingAddress).length > 0 ? (
          <div className="space-y-3">
            {/* Name */}
            {(shippingAddress.first_name || shippingAddress.last_name) && (
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600">Name</div>
                  <div className="font-medium text-gray-900">
                    {[shippingAddress.first_name, shippingAddress.last_name]
                      .filter(Boolean)
                      .join(" ")}
                  </div>
                </div>
              </div>
            )}

            {/* Address */}
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Address</div>
                <div className="text-gray-900">
                  {formatAddress(shippingAddress)}
                </div>
              </div>
            </div>

            {/* Phone */}
            {shippingAddress.phone && (
              <div className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600">Phone</div>
                  <div className="text-gray-900">{shippingAddress.phone}</div>
                </div>
              </div>
            )}

            {/* Email */}
            {shippingAddress.email && (
              <div className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600">Email</div>
                  <div className="text-gray-900">{shippingAddress.email}</div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">No shipping address provided</p>
        )}
      </div>

      {/* Billing Address */}
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-brand" />
          <h2 className="text-lg font-semibold text-gray-900">
            Billing Address
          </h2>
        </div>

        {billingAddress && Object.keys(billingAddress).length > 0 ? (
          <div className="space-y-3">
            {/* Name */}
            {(billingAddress.first_name || billingAddress.last_name) && (
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600">Name</div>
                  <div className="font-medium text-gray-900">
                    {[billingAddress.first_name, billingAddress.last_name]
                      .filter(Boolean)
                      .join(" ")}
                  </div>
                </div>
              </div>
            )}

            {/* Address */}
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
              <div>
                <div className="text-sm text-gray-600">Address</div>
                <div className="text-gray-900">
                  {formatAddress(billingAddress)}
                </div>
              </div>
            </div>

            {/* Phone */}
            {billingAddress.phone && (
              <div className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600">Phone</div>
                  <div className="text-gray-900">{billingAddress.phone}</div>
                </div>
              </div>
            )}

            {/* Email */}
            {billingAddress.email && (
              <div className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm text-gray-600">Email</div>
                  <div className="text-gray-900">{billingAddress.email}</div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">
            Same as shipping address or not provided
          </p>
        )}
      </div>
    </div>
  );
}
