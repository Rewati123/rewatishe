# Vendor Delivery Management - Quick Start Guide

## 🚀 Quick Setup (5 Minutes)

### Step 1: Run Database Migration

```bash
# Option 1: Using Supabase CLI (Recommended)
supabase db push

# Option 2: Manual SQL execution
# Copy the SQL from: supabase/migrations/20260207000001_create_shipping_tables.sql
# Run it in your Supabase SQL editor
```

### Step 2: Verify Tables Created

Go to Supabase Dashboard → Table Editor and verify these tables exist:

- ✅ shipping_providers
- ✅ shiprocket_config
- ✅ custom_shipping_partners
- ✅ shipping_rates
- ✅ shipping_orders
- ✅ shipping_webhooks_log

### Step 3: Access the Page

Navigate to: **`/vendor/delivery`**

The page is already added to the sidebar in [VendorHeader.js](e:\sheconomy\components\layout\VendorHeader.js)

## 📋 Testing Checklist

### Test Shiprocket Integration

1. **Navigate to `/vendor/delivery`**
2. **Click "Connect Shiprocket Account"**
3. **Enter Shiprocket credentials:**
   - Email: Your Shiprocket account email
   - Password: Your Shiprocket password
4. **Verify connection success**
5. **Check displayed information:**
   - Company ID
   - Email
   - Pickup location status

### Test Custom Shipping Partner

1. **Click "Add Partner" button**
2. **Fill in partner details:**
   - Partner Name (required)
   - Contact Person
   - Phone Number
   - Email
   - Website
   - Tracking URL Template
3. **Add pickup address**
4. **Click "Add Partner"**
5. **Verify partner appears in list**

## 🔧 Configuration Steps

### For Shiprocket Users

If you don't have a Shiprocket account:

1. Go to https://www.shiprocket.in/
2. Sign up for an account
3. Complete KYC verification
4. Get your credentials
5. Come back and connect

### For Custom Partner Users

Prepare this information:

- Partner company name
- Contact person details
- Phone and email
- Pickup address
- Tracking URL format (e.g., `https://track.example.com/?awb={TRACKING_NUMBER}`)

## 🎯 What Works Now

### ✅ Implemented Features

- [x] Shiprocket account connection
- [x] Connection status checking
- [x] Disconnect Shiprocket
- [x] Add custom shipping partners
- [x] View all partners
- [x] Secure data storage with RLS
- [x] Mobile responsive design
- [x] Real-time status updates

### ⏳ Coming Soon

- [ ] Edit custom partners
- [ ] Delete custom partners
- [ ] Shipping rate configuration
- [ ] Order integration
- [ ] Automatic shipment creation
- [ ] Tracking updates via webhooks

## 🔍 Verify Installation

### Check 1: Database Tables

```sql
-- Run in Supabase SQL Editor
SELECT table_name
FROM information_schema.tables
WHERE table_name LIKE 'shipping%';
```

Should return 6 tables.

### Check 2: API Endpoints

Test these endpoints (requires authentication):

- GET `/api/vendor/shipping/shiprocket/status`
- GET `/api/vendor/shipping/providers`
- GET `/api/vendor/shipping/custom/list`

### Check 3: Page Access

- URL: `/vendor/delivery`
- Should load without errors
- Should show provider cards

## 📱 Mobile Testing

Test on these screen sizes:

- Mobile: 375px - 767px
- Tablet: 768px - 1023px
- Desktop: 1024px+

## 🐛 Common Issues

### Issue: Tables not found

**Solution:** Run the migration script

```bash
supabase db push
```

### Issue: Unauthorized error

**Solution:** Make sure you're logged in and have a shop created

### Issue: Shiprocket connection fails

**Solution:**

- Verify credentials are correct
- Check if Shiprocket API is accessible
- Look at browser console for errors

### Issue: Custom partner not saving

**Solution:**

- Check browser console for errors
- Verify all required fields are filled
- Check Supabase logs for database errors

## 📊 Database Structure Quick Reference

```
shops (existing)
  ↓
shipping_providers (shiprocket or custom)
  ↓
  ├─→ shiprocket_config (if type = shiprocket)
  └─→ custom_shipping_partners (if type = custom)
  ↓
shipping_rates (optional, for custom rates)
  ↓
orders (existing)
  ↓
shipping_orders (links order to shipment)
```

## 🔐 Security Notes

1. **RLS Enabled**: Vendors can only see their own shipping data
2. **Authentication Required**: All endpoints require valid session
3. **Shop Verification**: Must have active shop to access
4. **Token Security**: Shiprocket tokens stored securely

## 📈 Next Development Steps

1. **Week 1:**
   - Implement edit/delete for custom partners
   - Add shipping rate management UI

2. **Week 2:**
   - Integrate with order creation flow
   - Auto-create shipments for new orders

3. **Week 3:**
   - Setup Shiprocket webhooks
   - Auto-update order status

4. **Week 4:**
   - Add bulk operations
   - Implement analytics dashboard

## 💡 Tips

1. **Start with Shiprocket** if you're already using it - it's the quickest setup
2. **Add custom partners** for specific courier services you work with
3. **Test with sample data** before going live
4. **Check Shiprocket dashboard** to verify API calls are working

## 🆘 Need Help?

1. Check the main documentation: `VENDOR_DELIVERY_MANAGEMENT_IMPLEMENTATION.md`
2. Review API logs in Supabase Dashboard
3. Check browser console for frontend errors
4. Test API endpoints directly using Postman/Thunder Client

## ✨ Pro Tips

- **Backup your database** before running migrations
- **Test on staging** environment first
- **Use Shiprocket sandbox** for testing (if available)
- **Monitor API rate limits** for Shiprocket
- **Keep Shiprocket token fresh** (expires in 10 days)

---

**Ready to go!** 🚀

Navigate to `/vendor/delivery` and start managing your shipping providers!
