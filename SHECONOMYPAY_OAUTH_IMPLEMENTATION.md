# SheconomyPay OAuth Implementation Guide

## Overview

SheconomyPay has been implemented as the default and recommended payment provider for women entrepreneurs on the SHEconomy platform. It now supports OAuth 2.0 authentication flow just like other payment providers (Razorpay, PayPal, Stripe, Cashfree).

## Features Implemented

### 1. **UI Updates**

- ✅ SheconomyPay shows with distinctive styling (purple gradient border)
- ✅ "Recommended" badge displayed on the card
- ✅ Special gradient button styling (purple to pink)
- ✅ Listed first in all provider lists
- ✅ "Connect Account" button is active (not "Coming Soon")
- ✅ Quick Setup section features SheconomyPay by default

### 2. **OAuth Routes Created**

Two new API routes have been created following the same pattern as other payment providers:

#### Start Route: `/api/oauth/sheconomypay/start`

- Initiates the OAuth flow
- Validates shop_id and configuration
- Generates secure state parameter for CSRF protection
- Redirects to SheconomyPay's authorization page

#### Callback Route: `/api/oauth/sheconomypay/callback`

- Handles the OAuth callback
- Exchanges authorization code for access token
- Fetches merchant profile information
- Stores the connection in the database
- Redirects back to payment settings with success status

### 3. **Component Updates**

Updated the following components to support SheconomyPay:

- **PaymentConnectionModal.js** - Added SheconomyPay to OAuth providers list
- **PaymentProviderCard.js** - Special styling and "Recommended" badge
- **PaymentSettingsPage.js** - Quick Setup defaults to SheconomyPay
- **payment-utils.js** - Set `isOAuth: true` for SheconomyPay

## Environment Variables Required

Add these environment variables to your `.env.local` file:

```env
# SheconomyPay OAuth Configuration
SHECONOMYPAY_CLIENT_ID=your_client_id_here
SHECONOMYPAY_CLIENT_SECRET=your_client_secret_here
SHECONOMYPAY_REDIRECT_URI=http://localhost:3000/api/oauth/sheconomypay/callback

# SheconomyPay API URLs (Optional - defaults provided)
SHECONOMYPAY_OAUTH_URL=https://auth.sheconomypay.com/authorize
SHECONOMYPAY_TOKEN_URL=https://auth.sheconomypay.com/token
SHECONOMYPAY_API_URL=https://api.sheconomypay.com
```

### Production Environment Variables

For production, update the redirect URI:

```env
SHECONOMYPAY_REDIRECT_URI=https://your-domain.com/api/oauth/sheconomypay/callback
```

## How It Works

### User Connection Flow:

1. Vendor clicks "Connect Account" on SheconomyPay card
2. System redirects to `/api/oauth/sheconomypay/start` with shop_id
3. Start route generates secure state and redirects to SheconomyPay OAuth page
4. User logs in to SheconomyPay and authorizes the connection
5. SheconomyPay redirects to `/api/oauth/sheconomypay/callback` with authorization code
6. Callback route exchanges code for access token
7. System fetches merchant profile information
8. Connection is saved to database with tokens
9. User is redirected back to payment settings with success message

### Security Features:

- ✅ OAuth 2.0 standard protocol
- ✅ CSRF protection via state parameter
- ✅ State expiration (10 minutes)
- ✅ Secure token exchange with client secret
- ✅ Access tokens stored encrypted in database
- ✅ Refresh token support for token renewal

## Database Schema

The connection is stored in the `payment_accounts` table with the following structure:

```sql
{
  shop_id: uuid,
  provider: 'sheconomypay',
  account_id: string (merchant_id),
  is_active: true,
  status: 'connected',
  account_info: {
    merchant_id: string,
    account_name: string,
    email: string,
    phone: string,
    business_type: string,
    currency: string
  },
  credentials: {
    access_token: string (encrypted),
    refresh_token: string (encrypted),
    expires_at: timestamp
  },
  connected_at: timestamp,
  updated_at: timestamp
}
```

## Testing

### Local Testing Steps:

1. Set up environment variables in `.env.local`
2. Start the development server: `npm run dev`
3. Navigate to vendor payment settings
4. Click "Connect Account" on SheconomyPay
5. Complete the OAuth flow on SheconomyPay's site
6. Verify connection appears as "Connected"

### Required for Testing:

- SheconomyPay test/sandbox account
- Client ID and Client Secret from SheconomyPay developer console
- Local redirect URI whitelisted in SheconomyPay dashboard

## API Endpoints Summary

### SheconomyPay OAuth Endpoints (Your App)

- `GET /api/oauth/sheconomypay/start?shop_id={shopId}&return_url={returnUrl}`
- `GET /api/oauth/sheconomypay/callback?code={code}&state={state}`

### SheconomyPay External Endpoints (Their Service)

- `GET https://auth.sheconomypay.com/authorize` - Authorization page
- `POST https://auth.sheconomypay.com/token` - Token exchange
- `GET https://api.sheconomypay.com/v1/merchant/profile` - Merchant info

## UI Differences

SheconomyPay has special styling to make it stand out:

- **Border**: 2px purple border (border-purple-500)
- **Badge**: "Recommended" badge with gradient background
- **Button**: Gradient button (purple to pink)
- **Position**: Always listed first
- **Quick Setup**: Featured in the quick setup card

## Next Steps

1. **Get Credentials**: Register your app with SheconomyPay to get Client ID and Secret
2. **Configure Environment**: Add the environment variables
3. **Whitelist Redirect URI**: Add your callback URL to SheconomyPay dashboard
4. **Test Connection**: Try connecting a test account
5. **Production Setup**: Update environment variables for production domain

## Troubleshooting

### Common Issues:

**"OAuth not configured for SheconomyPay"**

- Solution: Add SHECONOMYPAY_CLIENT_ID and SHECONOMYPAY_REDIRECT_URI to .env.local

**"Invalid callback"**

- Solution: Ensure redirect URI in .env matches the one registered in SheconomyPay

**"Token exchange failed"**

- Solution: Verify SHECONOMYPAY_CLIENT_SECRET is correct

**Connection not showing as connected**

- Solution: Check browser console and server logs for errors

## Files Modified/Created

### Created:

- `app/api/oauth/sheconomypay/start/route.js` - OAuth start endpoint
- `app/api/oauth/sheconomypay/callback/route.js` - OAuth callback endpoint
- `SHECONOMYPAY_OAUTH_IMPLEMENTATION.md` - This documentation

### Modified:

- `lib/utils/payment-utils.js` - Set isOAuth: true
- `components/vendor/payment-settings/PaymentProviderCard.js` - Added special styling
- `components/vendor/payment-settings/PaymentSettingsPage.js` - Quick setup defaults
- `components/vendor/payment-settings/PaymentConnectionModal.js` - OAuth provider list

## Support

For questions or issues with SheconomyPay integration:

- Check SheconomyPay developer documentation
- Verify all environment variables are set correctly
- Review server logs for detailed error messages
- Ensure database migrations are up to date

---

**Note**: This implementation follows the same OAuth pattern used for Razorpay, PayPal, Stripe, and Cashfree, ensuring consistency across all payment providers.
