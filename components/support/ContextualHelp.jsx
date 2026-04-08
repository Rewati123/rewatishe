"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  HelpCircle, MessageCircle, Phone, Mail, ChevronDown, ChevronUp,
  ExternalLink, Search, Book, Video, FileText
} from 'lucide-react';
import Link from 'next/link';

export default function ContextualHelp({ 
  page = 'general',
  showQuickActions = true,
  showRelatedHelp = true,
  compact = false 
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [helpContent, setHelpContent] = useState([]);

  // Context-specific help content
  const getHelpContent = (page) => {
    const helpMap = {
      checkout: [
        { title: 'How to complete your purchase', type: 'guide', href: '/help/checkout' },
        { title: 'Payment methods accepted', type: 'faq', href: '/help/payments' },
        { title: 'Shipping options explained', type: 'guide', href: '/help/shipping' },
        { title: 'Order modification policy', type: 'policy', href: '/help/orders' }
      ],
      cart: [
        { title: 'How to add promo codes', type: 'guide', href: '/help/promo-codes' },
        { title: 'Shipping calculator guide', type: 'guide', href: '/help/shipping' },
        { title: 'Save items for later', type: 'tip', href: '/help/wishlist' },
        { title: 'Bulk order discounts', type: 'info', href: '/help/discounts' }
      ],
      product: [
        { title: 'Understanding product ratings', type: 'guide', href: '/help/reviews' },
        { title: 'Size and fit guide', type: 'guide', href: '/help/sizing' },
        { title: 'Return policy for this item', type: 'policy', href: '/help/returns' },
        { title: 'Ask the seller a question', type: 'action', href: '#contact-seller' }
      ],
      orders: [
        { title: 'Track your order', type: 'tool', href: '/tracking' },
        { title: 'Modify or cancel orders', type: 'guide', href: '/help/order-changes' },
        { title: 'Understanding order status', type: 'guide', href: '/help/order-status' },
        { title: 'Reorder previous purchases', type: 'tip', href: '/help/reorder' }
      ],
      vendor: [
        { title: 'Getting started as a seller', type: 'guide', href: '/help/selling/setup' },
        { title: 'Product listing best practices', type: 'guide', href: '/help/selling/products' },
        { title: 'Understanding seller fees', type: 'info', href: '/help/selling/fees' },
        { title: 'Managing your shop', type: 'guide', href: '/help/selling/shop-management' }
      ],
      profile: [
        { title: 'Privacy and security settings', type: 'guide', href: '/help/privacy' },
        { title: 'Managing your profile', type: 'guide', href: '/help/profile' },
        { title: 'Notification preferences', type: 'guide', href: '/help/notifications' },
        { title: 'Account deletion process', type: 'policy', href: '/help/account-deletion' }
      ],
      general: [
        { title: 'Getting started with SHEconomy', type: 'guide', href: '/help/getting-started' },
        { title: 'How to contact support', type: 'guide', href: '/support' },
        { title: 'Community guidelines', type: 'policy', href: '/help/guidelines' },
        { title: 'Frequently asked questions', type: 'faq', href: '/help/faq' }
      ]
    };

    return helpMap[page] || helpMap.general;
  };

  useEffect(() => {
    setHelpContent(getHelpContent(page));
  }, [page]);

  const getTypeIcon = (type) => {
    switch (type) {
      case 'guide':
        return <Book className="w-4 h-4" />;
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'faq':
        return <HelpCircle className="w-4 h-4" />;
      case 'policy':
        return <FileText className="w-4 h-4" />;
      default:
        return <Search className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'guide':
        return 'bg-blue-100 text-blue-800';
      case 'video':
        return 'bg-purple-100 text-purple-800';
      case 'faq':
        return 'bg-green-100 text-green-800';
      case 'policy':
        return 'bg-orange-100 text-orange-800';
      case 'tip':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (compact) {
    return (
      <div className="inline-flex items-center space-x-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/support">
            <HelpCircle className="w-4 h-4 mr-1" />
            Help
          </Link>
        </Button>
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => window.dispatchEvent(new CustomEvent('openChatWidget'))}
        >
          <MessageCircle className="w-4 h-4 mr-1" />
          Chat
        </Button>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <HelpCircle className="w-5 h-5 text-brand-600 mr-2" />
            <h3 className="font-semibold text-gray-900">Need Help?</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </div>

        {/* Quick Actions */}
        {showQuickActions && (
          <div className="flex flex-wrap gap-2 mb-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.dispatchEvent(new CustomEvent('openChatWidget'))}
            >
              <MessageCircle className="w-4 h-4 mr-1" />
              Live Chat
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/support">
                <Search className="w-4 h-4 mr-1" />
                Help Center
              </Link>
            </Button>
          </div>
        )}

        {/* Related Help Content */}
        {showRelatedHelp && isExpanded && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Related Help Topics</h4>
            {helpContent.slice(0, 4).map((item, index) => (
              <Link
                key={index}
                href={item.href}
                className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 group"
              >
                <div className="flex items-center flex-1">
                  <div className="mr-2">
                    {getTypeIcon(item.type)}
                  </div>
                  <span className="text-sm text-gray-700 group-hover:text-brand-600">
                    {item.title}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary" className={`text-xs ${getTypeColor(item.type)}`}>
                    {item.type}
                  </Badge>
                  <ExternalLink className="w-3 h-3 text-gray-400 group-hover:text-brand-600" />
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Contact Options */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-600 mb-2">Still need help?</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="tel:+918448991181">
                <Phone className="w-4 h-4 mr-1" />
                Call
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="mailto:info@sheconomy.in">
                <Mail className="w-4 h-4 mr-1" />
                Email
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
