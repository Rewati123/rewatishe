/**
 * Shiprocket API Integration Service
 * Handles all Shiprocket API interactions
 */

const SHIPROCKET_BASE_URL = "https://apiv2.shiprocket.in/v1/external";

export class ShiprocketService {
  /**
   * Login to Shiprocket and get API token
   */
  static async login(email, password) {
    try {
      const response = await fetch(`${SHIPROCKET_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            `Shiprocket login failed: ${response.status}`,
        );
      }

      return {
        token: data.token,
        id: data.id,
        email: data.email,
        company_id: data.company_id,
        first_name: data.first_name,
        last_name: data.last_name,
      };
    } catch (error) {
      console.error("Shiprocket login error:", error);
      throw new Error(`Shiprocket authentication failed: ${error.message}`);
    }
  }

  /**
   * Get company profile information
   */
  static async getProfile(token) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/settings/company/profile`,
      token,
    );
  }

  /**
   * Get pickup locations
   */
  static async getPickupLocations(token) {
    const data = await this._makeRequest(
      `${SHIPROCKET_BASE_URL}/settings/company/pickup`,
      token,
    );
    return data.data?.shipping_address || [];
  }

  /**
   * Get available channels
   */
  static async getChannels(token) {
    const data = await this._makeRequest(
      `${SHIPROCKET_BASE_URL}/channels`,
      token,
    );
    return data.data || [];
  }

  /**
   * Create order in Shiprocket
   */
  static async createOrder(token, orderData) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/orders/create/adhoc`,
      token,
      "POST",
      orderData,
    );
  }

  /**
   * Get shipping rates/courier serviceability
   */
  static async getShippingRates(token, params) {
    const queryString = new URLSearchParams(params).toString();
    const data = await this._makeRequest(
      `${SHIPROCKET_BASE_URL}/courier/serviceability?${queryString}`,
      token,
    );
    return data.data?.available_courier_companies || [];
  }

  /**
   * Track shipment
   */
  static async trackShipment(token, shipmentId) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/courier/track/shipment/${shipmentId}`,
      token,
    );
  }

  /**
   * Generate AWB (Air Waybill) for shipment
   */
  static async generateAWB(token, shipmentId, courierId) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/courier/assign/awb`,
      token,
      "POST",
      { shipment_id: shipmentId, courier_id: courierId },
    );
  }

  /**
   * Request pickup
   */
  static async requestPickup(token, shipmentIds) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/courier/generate/pickup`,
      token,
      "POST",
      { shipment_id: shipmentIds },
    );
  }

  /**
   * Generate shipping labels
   */
  static async generateLabels(token, shipmentIds) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/courier/generate/label`,
      token,
      "POST",
      { shipment_id: shipmentIds },
    );
  }

  /**
   * Generate manifest
   */
  static async generateManifest(token, shipmentIds) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/manifests/generate`,
      token,
      "POST",
      { shipment_id: shipmentIds },
    );
  }

  /**
   * Cancel shipment
   */
  static async cancelShipment(token, awbCodes) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/orders/cancel/shipment/awbs`,
      token,
      "POST",
      { awbs: Array.isArray(awbCodes) ? awbCodes : [awbCodes] },
    );
  }

  /**
   * Get order details
   */
  static async getOrderDetails(token, orderId) {
    return this._makeRequest(
      `${SHIPROCKET_BASE_URL}/orders/show/${orderId}`,
      token,
    );
  }

  /**
   * Verify token validity
   */
  static async verifyToken(token) {
    try {
      await this.getProfile(token);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Helper method to make authenticated requests
   * @private
   */
  static async _makeRequest(url, token, method = "GET", body = null) {
    try {
      const options = {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      };

      if (
        body &&
        (method === "POST" || method === "PUT" || method === "PATCH")
      ) {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(url, options);
      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.message ||
          data.error ||
          `Request failed with status ${response.status}`;
        console.error(`Shiprocket API Response [${response.status}]:`, {
          url,
          status: response.status,
          statusText: response.statusText,
          data: data,
        });
        throw new Error(errorMessage);
      }

      return data;
    } catch (error) {
      console.error(`Shiprocket API error [${method} ${url}]:`, error);
      throw error;
    }
  }
}

export default ShiprocketService;
