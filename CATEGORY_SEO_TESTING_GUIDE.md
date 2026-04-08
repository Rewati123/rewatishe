# Quick SEO Testing Guide for Category Pages

## Test URLs (Examples)

Replace with actual category slugs from your database:

1. **Wedding Services**

   ```
   http://localhost:3000/category/wedding-and-event-management-services
   ```

2. **Astrology Services**

   ```
   http://localhost:3000/category/astrology-vastu-and-devotional-services
   ```

3. **Sports & Books**
   ```
   http://localhost:3000/category/sports-books-and-more
   ```

## Quick Local Test

### 1. View Page Source

1. Open category page in browser
2. Right-click → "View Page Source"
3. Search for these tags:

**Basic Meta Tags:**

```html
<title>Category Name | SHEconomy</title>
<meta name="description" content="..." />
<meta name="keywords" content="..." />
<link rel="canonical" href="https://www.sheconomy.in/category/slug" />
```

**Open Graph (Facebook):**

```html
<meta property="og:title" content="..." />
<meta property="og:description" content="..." />
<meta property="og:image" content="..." />
<meta property="og:url" content="..." />
<meta property="og:site_name" content="SHEconomy" />
<meta property="og:type" content="website" />
```

**Twitter Cards:**

```html
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="..." />
<meta name="twitter:description" content="..." />
<meta name="twitter:image" content="..." />
<meta name="twitter:creator" content="@sheconomy" />
```

**JSON-LD Structured Data:**

```html
<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": "Category Name",
    ...
  }
</script>
```

### 2. Browser DevTools Test

**Chrome:**

1. Press F12
2. Go to "Elements" tab
3. Ctrl+F to search for:
   - `og:title`
   - `twitter:card`
   - `application/ld+json`

### 3. Test in Production (After Deployment)

#### Facebook Sharing Debugger

1. Go to: https://developers.facebook.com/tools/debug/
2. Enter your category URL
3. Click "Debug"
4. Check:
   - ✅ Title appears correctly
   - ✅ Description appears
   - ✅ Image loads (1200x630 recommended)
   - ✅ No errors or warnings

#### Twitter Card Validator

1. Go to: https://cards-dev.twitter.com/validator
2. Enter your category URL
3. Check preview card displays correctly

#### Google Rich Results Test

1. Go to: https://search.google.com/test/rich-results
2. Enter your category URL
3. Check for "CollectionPage" structured data
4. Verify no errors

#### LinkedIn Post Inspector

1. Go to: https://www.linkedin.com/post-inspector/
2. Enter your category URL
3. Check preview

## Testing Checklist

- [ ] Page title includes category name
- [ ] Meta description is present and relevant
- [ ] Keywords are populated (if available in DB)
- [ ] Canonical URL is correct
- [ ] Open Graph tags present
- [ ] OG image loads correctly
- [ ] Twitter Card tags present
- [ ] JSON-LD structured data present
- [ ] No console errors
- [ ] Robot tags allow indexing

## Sample Database Query to Test

Test with categories that have different data completeness:

```sql
-- Category with full SEO data
SELECT
  category,
  seo_name,
  meta_title,
  meta_description,
  meta_keywords,
  og_image,
  category_image_url,
  category_meta
FROM categories
WHERE category_id = '1'
AND status = 'A';

-- Category with minimal data (tests fallbacks)
SELECT
  category,
  seo_name,
  meta_title,
  meta_description,
  category_image_url
FROM categories
WHERE category_id = '10'
AND status = 'A';
```

## Expected Results

### Fully Populated Category

```html
Title: Wedding & Event Management Services | SHEconomy Description: Custom meta
description from DB Keywords: wedding event management services Image: Specific
OG image or category image
```

### Minimal Data Category

```html
Title: Category Name | SHEconomy Description: Browse Category Name products and
services on SHEconomy Keywords: (from category_meta fallback or empty) Image:
category_image_url or default
```

## Common Issues & Fixes

### Issue: Meta tags not showing

**Fix:** Check if layout.js is in correct directory: `app/category/[slug]/layout.js`

### Issue: Old cached data showing

**Fix:** Clear Next.js cache:

```bash
npm run build
# or during development
rm -rf .next
```

### Issue: Images not loading in social previews

**Fix:**

1. Ensure image URLs are absolute (https://)
2. Check image size (min 200x200, recommended 1200x630)
3. Verify CORS headers allow social media crawlers

### Issue: Structured data errors

**Fix:**

1. Validate JSON-LD syntax
2. Ensure all required fields are present
3. Check URL format (must be absolute)

## Browser Extension for Quick Testing

Install these Chrome extensions:

1. **META SEO inspector** - View all meta tags
2. **OpenGraph Preview** - Preview OG tags
3. **Twitter Card Preview** - Preview Twitter cards

## Production Deployment Checklist

Before going live:

- [ ] Test on staging environment
- [ ] Verify all category types work
- [ ] Test with categories having missing data
- [ ] Check social media previews
- [ ] Run Google Rich Results Test
- [ ] Verify mobile rendering
- [ ] Check page load performance
- [ ] Test with real social media shares

## Monitoring After Launch

1. **Google Search Console**

   - Monitor impressions and clicks
   - Check for crawl errors
   - Review enhancement reports

2. **Social Media Analytics**

   - Track share engagement
   - Monitor click-through rates
   - Check preview appearance

3. **Performance**
   - Monitor page load times
   - Check Core Web Vitals
   - Verify no SEO-related errors

---

**Last Updated:** December 31, 2025
