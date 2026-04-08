# Quick Setup Guide - Phone & Email Verification

## Prerequisites

✅ Twilio account with verified phone number
✅ OneSignal account with email enabled
✅ Supabase project running

## Setup Steps

### 1. Get OneSignal REST API Key

1. Go to https://onesignal.com/
2. Login to your account
3. Select your app: **Sheconomy** (d73ae4bf-ef39-4e2c-b30f-00734d13d3b0)
4. Go to **Settings** → **Keys & IDs**
5. Copy your **REST API Key**

### 2. Update Environment Variables

Edit `.env` file:

```bash
# Already configured - verify these are correct
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number

# Add this - replace with your actual key
ONESIGNAL_REST_API_KEY=your-actual-rest-api-key-here
```

### 3. Run Database Migration

```bash
# Option 1: Using Supabase CLI
supabase db push

# Option 2: Run SQL manually in Supabase Dashboard
# Go to SQL Editor and run:
# supabase/migrations/008_create_email_otp_table.sql
```

### 4. Install Dependencies

```bash
npm install
# Twilio package already installed
```

### 5. Test the Feature

#### Test Phone Verification:

1. Go to checkout page
2. Enter phone: +919876543210 (or your test number)
3. Click "Verify" button
4. Check your phone for SMS
5. Enter 6-digit code
6. ✅ Success!

#### Test Email Verification:

1. Go to checkout page
2. Enter email: your-email@example.com
3. Click "Verify" button
4. Check your email inbox (and spam folder)
5. Enter 6-digit code
6. ✅ Success!

## Verification Checklist

### Before Testing:

- [ ] OneSignal REST API key added to .env
- [ ] Database migration run successfully
- [ ] npm install completed
- [ ] Development server restarted

### Test Items:

- [ ] Phone OTP sends successfully
- [ ] Phone OTP verifies correctly
- [ ] Email OTP sends successfully
- [ ] Email OTP verifies correctly
- [ ] Verified fields become disabled
- [ ] "Verified" badge shows after success
- [ ] Cannot edit verified phone/email
- [ ] Rate limiting works (60s cooldown)
- [ ] Max attempts enforced (5 attempts)
- [ ] Expired OTP rejected
- [ ] Invalid OTP format rejected

## Common Issues

### SMS Not Received

**Solution**:

- Check Twilio account balance
- Verify phone number format: +[country code][number]
- Check Twilio logs: https://console.twilio.com/

### Email Not Received

**Solution**:

- Check spam/junk folder
- Verify ONESIGNAL_REST_API_KEY is correct
- Check OneSignal delivery logs
- Wait 1-2 minutes (email can be delayed)

### "Authentication required" Error

**Solution**:

- Make sure user is logged in
- Check Supabase session is valid
- Restart development server

### Database Error

**Solution**:

- Run migration: `supabase db push`
- Check Supabase dashboard for errors
- Verify RLS policies are enabled

## Quick Commands

```bash
# Start development server
npm run dev

# Run database migration
supabase db push

# Check Supabase status
supabase status

# View Supabase logs
supabase logs

# Restart development server
# Ctrl+C then npm run dev
```

## File Changes Summary

### New Files:

- ✅ `app/api/otp/send-phone/route.js`
- ✅ `app/api/otp/verify-phone/route.js`
- ✅ `app/api/otp/send-email/route.js`
- ✅ `app/api/otp/verify-email/route.js`
- ✅ `components/verification/OTPVerificationDialog.jsx`
- ✅ `supabase/migrations/008_create_email_otp_table.sql`
- ✅ `PHONE_EMAIL_VERIFICATION_FEATURE.md`

### Updated Files:

- ✅ `components/checkout/ShippingStep.jsx`
- ✅ `app/checkout/page.js`
- ✅ `.env`
- ✅ `package.json` (twilio dependency)

## Next Steps

1. **Get OneSignal REST API Key** (most important!)
2. Add it to `.env`
3. Run migration
4. Restart dev server
5. Test on checkout page

## Need Help?

Check these resources:

- Full documentation: `PHONE_EMAIL_VERIFICATION_FEATURE.md`
- Twilio docs: https://www.twilio.com/docs
- OneSignal docs: https://documentation.onesignal.com/
- Supabase docs: https://supabase.com/docs

---

**Ready to test?** Start with getting your OneSignal REST API key! 🚀
