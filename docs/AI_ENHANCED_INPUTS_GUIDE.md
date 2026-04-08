# AI-Enhanced Input System

## Overview

The SHEconomy platform now features AI-powered suggestions for all input and textarea fields. This system uses OpenAI to provide contextual, relevant suggestions based on the field type and user context.

## Features

- **Universal Coverage**: All Input and Textarea components now have AI suggestions
- **Context-Aware**: Suggestions are tailored based on field name, placeholder, and form type
- **Women-Focused**: All suggestions are optimized for women entrepreneurs and the SHEconomy platform
- **Easy Toggle**: Users can enable/disable AI suggestions with a lightbulb icon
- **Real-time**: Suggestions are generated as users type or click the AI button

## How It Works

### 1. Automatic Detection
The system automatically detects the input type based on:
- Field name (e.g., "title", "description", "shop_name")
- Placeholder text
- Form type context

### 2. AI Suggestion Types
- **Product Title**: Creative, compelling product names
- **Product Description**: Engaging product descriptions highlighting benefits
- **Shop Name**: Memorable, women-focused shop names
- **Shop Description**: Empowering shop descriptions
- **Community Posts**: Engaging post ideas about women entrepreneurship
- **Search Queries**: Related search terms for women-owned products
- **Reviews**: Helpful, authentic review templates
- **Messages**: Friendly networking message starters
- **Bio/About**: Professional bio examples highlighting achievements

### 3. Usage

#### Basic Usage
```jsx
import { Input, Textarea } from '@/components/ui/input'

// Input with AI suggestions (enabled by default)
<Input
  name="product_title"
  placeholder="Enter product title"
  value={value}
  onChange={handleChange}
  formType="product"
/>

// Textarea with AI suggestions
<Textarea
  name="shop_description"
  placeholder="Describe your shop"
  value={value}
  onChange={handleChange}
  formType="shop"
/>
```

#### Disable AI Suggestions
```jsx
<Input
  name="email"
  type="email"
  aiEnabled={false}
  value={value}
  onChange={handleChange}
/>
```

### 4. Form Types
- `product` - For product-related forms
- `shop` - For shop creation/editing
- `community` - For community posts
- `search` - For search functionality
- `review` - For review forms
- `message` - For messaging
- `profile` - For user profiles

## Implementation Details

### Components Updated
- ✅ `components/ui/input.tsx` - Enhanced with AI suggestions
- ✅ `components/ui/textarea.tsx` - Enhanced with AI suggestions
- ✅ `components/create-shop/BasicInfoStep.js` - Shop creation form
- ✅ `components/create-shop/listing-components/BasicListingInfo.js` - Product listings
- ✅ `components/Community/post-composer/mobile-post-composer.jsx` - Community posts
- ✅ `components/search/GlobalSearchBar.jsx` - Search functionality

### API Endpoint
- `POST /api/ai-suggestions` - Handles AI suggestion requests

### Service Layer
- `lib/services/universal-ai-suggestion-service.js` - Core AI suggestion logic
- `hooks/useAIEnhancedInput.js` - React hook for managing AI suggestions

## User Experience

1. **Visual Indicator**: Lightbulb icon (💡) appears on all enhanced inputs
2. **Click to Activate**: Users click the lightbulb to get suggestions
3. **Suggestion Panel**: Dropdown shows 3 relevant suggestions
4. **One-Click Apply**: Users can click any suggestion to apply it
5. **Contextual**: Suggestions are relevant to the specific field and platform focus

## Benefits

- **Improved Content Quality**: AI helps users create better, more engaging content
- **Time Saving**: Users don't have to think of content from scratch
- **Platform Consistency**: All suggestions align with SHEconomy's women-focused mission
- **User Engagement**: Interactive AI features improve user experience
- **Accessibility**: Helps users who struggle with writing or need inspiration

## Technical Notes

- Uses OpenAI GPT-3.5-turbo model
- Suggestions are cached to improve performance
- Fallback handling for API failures
- Minimal UI impact - suggestions only show when requested
- Backward compatible - existing forms work without changes

## Future Enhancements

- User preference learning
- Multi-language support
- Industry-specific suggestions
- Integration with user's past content
- Voice-to-text AI suggestions