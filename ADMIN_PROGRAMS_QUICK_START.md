# Admin Programs - Quick Start Guide

## 🚀 Getting Started (5 Minutes)

### Step 1: Setup Storage (One-time)

Run this in Supabase SQL Editor:

```bash
# Navigate to Supabase Dashboard > SQL Editor
# Copy and paste content from: supabase/storage-setup.sql
# Click "Run"
```

### Step 2: Create Your First Category

1. Go to: `http://localhost:3000/admin/programs/categories`
2. Click "Add Category"
3. Enter:
   - Name: "Motivation"
   - Description: "Motivational content for entrepreneurs"
   - Upload thumbnail (optional)
4. Click "Create Category" ✅

### Step 3: Create Your First Program

1. Go to: `http://localhost:3000/admin/programs`
2. Click "Add New Program"
3. Fill in:
   - **Title**: "Morning Motivation"
   - **Description**: "Start your day with positive energy"
   - **Duration**: "10 minutes"
   - **Category**: Select "Motivation"
   - **Language**: English
   - **Media Type**: Audio
4. Upload Files:
   - Thumbnail image (required)
   - Audio file (required for audio type)
5. Add Tags: "motivation", "morning", "energy"
6. Toggle switches:
   - ✅ Featured (optional)
   - ✅ Publish (to make visible)
7. Click "Create Program" ✅

### Step 4: Manage Your Programs

From `/admin/programs` you can:

- ⭐ **Star icon** - Toggle featured status
- ✅ **Checkmark icon** - Publish/unpublish
- ✏️ **Edit icon** - Modify program
- 🗑️ **Trash icon** - Delete program

## 📁 File Structure

```
app/admin/programs/
├── page.js                    # Programs list (main dashboard)
├── new/
│   └── page.js               # Create new program
├── [id]/
│   └── edit/
│       └── page.js           # Edit existing program
└── categories/
    └── page.js               # Category management

supabase/
├── migrations/
│   └── 097_create_program_system.sql  # Database schema
└── storage-setup.sql         # Storage buckets setup
```

## 🎯 Key Features at a Glance

### Programs Dashboard (`/admin/programs`)

```
┌─────────────────────────────────────────┐
│  📊 Statistics Cards                     │
│  Total | Audio | Video | Published      │
├─────────────────────────────────────────┤
│  🔍 Filters                             │
│  Search | Category | Type | Language    │
├─────────────────────────────────────────┤
│  📋 Programs Table                      │
│  View, Edit, Delete, Toggle Features    │
└─────────────────────────────────────────┘
```

### Create/Edit Form

```
┌─────────────────────────────────────────┐
│  📝 Basic Information                    │
│  Title, Description, Duration, Category  │
├─────────────────────────────────────────┤
│  📁 Media Upload                         │
│  Thumbnail, Audio/Video Files            │
├─────────────────────────────────────────┤
│  ⚙️ Settings                             │
│  Featured, Published                     │
└─────────────────────────────────────────┘
```

## 💡 Pro Tips

### For Best Performance:

- **Images**: Use 1200x630px, optimized JPG/PNG
- **Audio**: Use MP3 format, 128-320kbps
- **Video**: Use MP4 format, H.264 codec
- **Duration**: Be specific (e.g., "15 minutes" not "short")

### Workflow Tips:

1. **Create categories first** - Makes program creation faster
2. **Use tags wisely** - Helps with search and organization
3. **Start as draft** - Test before publishing
4. **Feature strategically** - Only highlight best content
5. **Monitor stats** - Use filters to find popular content

### Common Patterns:

```javascript
// Audio Program
Type: Audio
Files: thumbnail.jpg + audio.mp3
Use case: Podcasts, voice notes, music

// Video Program
Type: Video
Files: thumbnail.jpg + video.mp4
Use case: Tutorials, interviews, vlogs
```

## 🔄 Typical Workflows

### Daily Content Upload:

```
1. Prepare files (thumbnail + media)
2. Create category (if new)
3. Fill program form
4. Upload files
5. Add tags
6. Publish
7. ✅ Done! Toast notification confirms
```

### Batch Category Setup:

```
1. Go to Categories page
2. Create: Motivation
3. Create: Business Tips
4. Create: Health & Wellness
5. Create: Success Stories
6. ✅ All categories ready!
```

### Editing Published Content:

```
1. Find program in list
2. Click Edit icon
3. Modify details
4. Upload new files (optional)
5. Click Update
6. ✅ Changes live immediately
```

## 📊 Understanding Statistics

### Dashboard Metrics:

- **Total Programs** - All programs (draft + published)
- **Audio** - Programs with media_type='audio'
- **Video** - Programs with media_type='video'
- **Published** - Programs with published_at set
- **Featured** - Programs with featured=true

### Program Stats:

- **Views** - Tracked automatically when played
- **Likes** - From reaction system
- **Comments** - From comment system

## 🎨 UI Indicators

### Badges:

- 🟢 **Published** - Green badge (visible to users)
- ⚪ **Draft** - Gray badge (not visible)
- ⭐ **Featured** - Yellow badge (highlighted)
- 🔵 **Audio** - Blue badge
- 🔴 **Video** - Red badge

### Icons:

- ⭐ Star - Featured toggle
- ✅ Checkmark - Publish toggle
- ✏️ Edit - Modify program
- 🗑️ Trash - Delete program
- 👁️ Eye - View count
- ❤️ Heart - Like count

## 🔧 Troubleshooting

### "Upload failed"

- ✅ Check file size (images: 5MB, media: 100MB)
- ✅ Verify file format is supported
- ✅ Run storage-setup.sql in Supabase
- ✅ Check browser console for errors

### "Category not found"

- ✅ Go to Categories page
- ✅ Create the category first
- ✅ Refresh program form

### "No programs showing"

- ✅ Check filters (might be too restrictive)
- ✅ Click "All Categories" / "All Types"
- ✅ Clear search box
- ✅ Verify programs are published

### "Can't delete category"

- ✅ This is correct behavior!
- ✅ First reassign programs to another category
- ✅ Then delete the empty category

## 📱 Mobile Access

All pages are fully responsive:

- ✅ Works on phones
- ✅ Touch-friendly buttons
- ✅ Optimized layouts
- ✅ File upload via camera

## 🎓 Learning Path

### Beginner (Day 1):

1. Setup storage buckets
2. Create 2-3 categories
3. Upload first audio program
4. Publish and view on frontend

### Intermediate (Week 1):

1. Upload 10+ programs
2. Use all filters
3. Toggle featured/published
4. Edit existing content
5. Add tags strategically

### Advanced (Ongoing):

1. Monitor statistics
2. Analyze popular content
3. Schedule content strategy
4. Maintain categories
5. Optimize file sizes

## 🎯 Best Practices

### Content Organization:

- ✅ **Descriptive titles** - Clear and specific
- ✅ **Detailed descriptions** - Help users decide
- ✅ **Accurate duration** - Set expectations
- ✅ **Relevant tags** - Improve discoverability
- ✅ **Quality thumbnails** - Attract attention

### Publishing Strategy:

- ✅ **Start as draft** - Review before going live
- ✅ **Feature selectively** - Maintain quality
- ✅ **Update regularly** - Keep content fresh
- ✅ **Monitor engagement** - Use view/like stats
- ✅ **Respond to feedback** - Check comments

### File Management:

- ✅ **Optimize before upload** - Smaller files load faster
- ✅ **Consistent naming** - Easy to track
- ✅ **Backup originals** - Keep source files
- ✅ **Test playback** - Verify quality
- ✅ **Use cloud storage** - Supabase handles it

## 🚨 Important Notes

1. **Storage Limits**: Check your Supabase plan limits
2. **Bandwidth**: Streaming uses bandwidth quota
3. **Backups**: Supabase auto-backups, but keep originals
4. **Permissions**: Only authenticated admins can upload
5. **Public Access**: Published programs are publicly visible

## 📞 Need Help?

Common support scenarios:

**"How do I...?"**

- Check this guide first
- See ADMIN_PROGRAMS_IMPLEMENTATION.md for details
- Review database schema in 097_create_program_system.sql

**"Something broke!"**

- Check browser console (F12)
- Verify Supabase connection
- Check RLS policies are active
- Review storage bucket setup

**"Feature request?"**

- See "Future Enhancements" in implementation guide
- Consider opening an issue/ticket
- Document use case clearly

---

## ✅ Quick Checklist

Before going live:

- [ ] Storage buckets created
- [ ] RLS policies active
- [ ] At least 3 categories created
- [ ] Test upload (image + audio/video)
- [ ] Test publish toggle
- [ ] Test featured toggle
- [ ] Test edit functionality
- [ ] Test delete with confirmation
- [ ] Verify toast notifications work
- [ ] Check mobile responsiveness
- [ ] Test all filters
- [ ] Review program on frontend

**You're ready to go! 🎉**

Navigate to: `http://localhost:3000/admin/programs`
