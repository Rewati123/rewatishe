'use client';

import { useState, useEffect } from 'react';
import { ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function ScrollToTop({ 
  showAfter = 400,
  className = '',
  size = 'default' 
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setIsVisible(scrollTop > showAfter);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', handleScroll);
      return () => window.removeEventListener('scroll', handleScroll);
    }
  }, [showAfter]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  if (!isVisible) return null;

  return (
    <Button
      onClick={scrollToTop}
      size={size}
      className={cn(
        'fixed bottom-20 right-4 z-50 rounded-full shadow-lg transition-all duration-300',
        'hover:shadow-xl hover:scale-110',
        'bg-brand text-white hover:bg-brand-600',
        className
      )}
      aria-label="Scroll to top"
    >
      <ChevronUp className="w-4 h-4" />
    </Button>
  );
}
