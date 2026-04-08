# Phone and Email Verification Feature - Implementation Guide

## Overview

This feature implements phone and email verification during the checkout process using Twilio for SMS OTP and OneSignal for email OTP.

## Features

- **Conditional Editing**: Users can only update phone/email if not already verified
- **OTP Verification**: Real-time verification with 6-digit OTP codes
- **Rate Limiting**: 60-second cooldown between OTP requests
- **Security**: Maximum 5 verification attempts per OTP
- **User Experience**: Auto-send OTP, auto-advance input fields, paste support

## Architecture

### Database Tables

#### 1. `phone_otp` (already exists)

- Stores phone verification OTPs
- 10-minute expiration
- Max 5 attempts
- Auto-cleanup on verification

#### 2. `email_otp` (new - migration: 008_create_email_otp_table.sql)

```sql
CREATE TABLE public.email_otp (
  id UUID PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '10 minutes'),
  verified BOOLEAN DEFAULT false,
  attempts INTEGER DEFAULT 0,
  CONSTRAINT max_attempts CHECK (attempts <= 5)
);
```

### API Routes

#### 1. Phone OTP Routes

**POST /api/otp/send-phone**

- Validates phone number format (E.164)
- Checks if phone is already verified
- Implements rate limiting (60s)
- Sends SMS via Twilio
- Returns success/error response

**POST /api/otp/verify-phone**

- Validates OTP code (6 digits)
- Checks expiration and attempts
- Updates `profiles.phone` and `profiles.phone_verified`
- Marks OTP as verified

#### 2. Email OTP Routes

**POST /api/otp/send-email**

- Validates email format
- Checks if email is already verified
- Implements rate limiting (60s)
- Sends email via OneSignal
- Uses custom HTML email template

**POST /api/otp/verify-email**

- Validates OTP code (6 digits)
- Checks expiration and attempts
- Updates `profiles.email` and `profiles.email_verified`
- Marks OTP as verified

### Components

#### 1. OTPVerificationDialog.jsx

**Location**: `components/verification/OTPVerificationDialog.jsx`

**Props**:

- `open` (boolean): Dialog visibility
- `onOpenChange` (function): Close handler
- `type` ('phone'|'email'): Verification type
- `value` (string): Phone/email to verify
- `onSuccess` (function): Success callback
- `onSendOTP` (function): Send OTP callback

**Features**:

- 6 separate input fields for OTP
- Auto-focus and auto-advance
- Paste support (Ctrl+V)
- 60-second countdown timer
- Resend functionality
- Attempt counter
- Real-time validation
- Success/error states

#### 2. ShippingStep.jsx (Updated)

**Location**: `components/checkout/ShippingStep.jsx`

**New Props**:

- `hasVerifiedPhone` (boolean): Phone verification status
- `hasVerifiedEmail` (boolean): Email verification status
- `onPhoneVerified` (function): Phone verified callback
- `onEmailVerified` (function): Email verified callback

**Changes**:

- Disabled inputs for verified fields
- "Verify" button for unverified fields
- Verification status indicators
- Integration with OTP dialogs

### Configuration

#### Environment Variables

Add to `.env`:

```bash
# Twilio (already configured)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number

# OneSignal (add your REST API key)
NEXT_PUBLIC_ONESIGNAL_APP_ID=d73ae4bf-ef39-4e2c-b30f-00734d13d3b0
ONESIGNAL_REST_API_KEY=your-onesignal-rest-api-key-here
```

#### Database Migration

Run the new email OTP migration:

```bash
# Using Supabase CLI
supabase db push

# Or run the SQL directly in Supabase Dashboard
# File: supabase/migrations/008_create_email_otp_table.sql
```

## User Flow

### Phone Verification Flow

1. User enters phone number in checkout
2. If not verified, "Verify" button appears
3. User clicks "Verify"
4. OTP dialog opens
5. SMS with 6-digit code sent via Twilio
6. User enters OTP code
7. Auto-verification on 6th digit
8. Success → Phone saved to `profiles.phone` with `phone_verified=true`
9. Input becomes disabled

### Email Verification Flow

1. User enters email in checkout
2. If not verified, "Verify" button appears
3. User clicks "Verify"
4. OTP dialog opens
5. Email with 6-digit code sent via OneSignal
6. User enters OTP code
7. Auto-verification on 6th digit
8. Success → Email saved to `profiles.email` with `email_verified=true`
9. Input becomes disabled

## Security Features

### Rate Limiting

- 60-second cooldown between OTP requests per user
- Prevents spam and abuse

### Attempt Limiting

- Maximum 5 verification attempts per OTP
- Requires new OTP request after 5 failed attempts

### Expiration

- OTPs expire after 10 minutes
- Automatic cleanup of expired/verified OTPs

### Verification Lock

- Once verified, phone/email cannot be changed
- Protects user account integrity

## Error Handling

### Common Errors

- **Invalid format**: Phone/email validation
- **Already verified**: Cannot change verified contact
- **Rate limited**: Too many requests
- **Expired OTP**: Code too old
- **Max attempts**: Too many wrong codes
- **Invalid OTP**: Wrong code entered

### User Feedback

- Toast notifications for all actions
- Inline error messages
- Attempt counter display
- Success indicators

## Testing

### Test Phone OTP

1. Use valid E.164 format: +[country][number]
2. Example: +919876543210 (India)
3. Check Twilio logs for delivery status

### Test Email OTP

1. Use valid email address
2. Check email inbox (may take 1-2 minutes)
3. Check OneSignal dashboard for delivery status

### Test Cases

- ✅ Send OTP with valid phone/email
- ✅ Verify with correct OTP
- ✅ Reject invalid OTP format
- ✅ Reject expired OTP
- ✅ Enforce max attempts
- ✅ Rate limiting works
- ✅ Cannot edit verified fields
- ✅ Auto-verification on 6 digits
- ✅ Paste functionality
- ✅ Resend after timeout

## Troubleshooting

### Twilio Issues

**Problem**: SMS not received

- Check phone number format (must be E.164)
- Verify Twilio account balance
- Check Twilio logs in dashboard
- Ensure phone can receive SMS

### OneSignal Issues

**Problem**: Email not received

- Check spam/junk folder
- Verify OneSignal REST API key
- Check OneSignal delivery logs
- Ensure email is valid

### Database Issues

**Problem**: OTP not saved

- Check Supabase logs
- Verify RLS policies are correct
- Ensure user is authenticated

## Maintenance

### Cleanup Tasks

Run periodically to clean up old OTPs:

```sql
-- Clean expired phone OTPs
SELECT public.cleanup_expired_otp();

-- Clean expired email OTPs
SELECT public.cleanup_expired_email_otp();
```

### Monitoring

- Monitor Twilio usage and costs
- Monitor OneSignal email delivery rates
- Track verification success rates
- Review failed verification attempts

## Code Quality

### Best Practices Implemented

- ✅ No hardcoded values
- ✅ Environment variable configuration
- ✅ Proper error handling
- ✅ Input validation
- ✅ Security checks
- ✅ Clean component structure
- ✅ Reusable dialog component
- ✅ Type-safe props
- ✅ Proper state management
- ✅ Accessibility considerations

### Code Organization

```
app/
  api/
    otp/
      send-phone/route.js      # Phone OTP sending
      verify-phone/route.js    # Phone OTP verification
      send-email/route.js      # Email OTP sending
      verify-email/route.js    # Email OTP verification

components/
  checkout/
    ShippingStep.jsx           # Updated with verification
  verification/
    OTPVerificationDialog.jsx  # Reusable OTP dialog

supabase/
  migrations/
    007_create_otp_table.sql   # Phone OTP table
    008_create_email_otp_table.sql  # Email OTP table
```

## Dependencies

### New Packages

- `twilio`: SMS sending via Twilio API

### Existing Packages Used

- `@radix-ui/react-dialog`: Dialog component
- `lucide-react`: Icons
- `next`: API routes
- Supabase client libraries

## Future Enhancements

### Potential Improvements

1. **Resend limit**: Limit total OTP resends per day
2. **IP tracking**: Track and limit by IP address
3. **Device fingerprinting**: Prevent automated abuse
4. **SMS templates**: Customizable SMS messages
5. **Email templates**: More template options
6. **Multi-language**: Localized OTP messages
7. **Analytics**: Track verification rates
8. **Backup methods**: Alternative verification (call, WhatsApp)

## Support

### Getting Help

- Check Twilio documentation: https://www.twilio.com/docs
- Check OneSignal documentation: https://documentation.onesignal.com/
- Review Supabase RLS policies
- Check browser console for errors
- Review API response errors

### Contact

For issues or questions, contact the development team.

---

**Last Updated**: November 5, 2025
**Version**: 1.0.0
**Author**: Development Team
