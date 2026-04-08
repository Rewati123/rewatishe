// utils/iconMapping.js
import { 
  Cake, Building, Calendar, Zap, Users, 
  TrendingUp, Sparkles, Gift, Briefcase, 
  GraduationCap, Bell, Heart, Award, 
  MessageCircle, Target, Coffee 
} from 'lucide-react'

export const iconMap = {
  'Cake': Cake,
  'Building': Building,
  'Calendar': Calendar,
  'Zap': Zap,
  'Users': Users,
  'TrendingUp': TrendingUp,
  'Sparkles': Sparkles,
  'Gift': Gift,
  'Briefcase': Briefcase,
  'GraduationCap': GraduationCap,
  'Bell': Bell,
  'Heart': Heart,
  'Award': Award,
  'MessageCircle': MessageCircle,
  'Target': Target,
  'Coffee': Coffee
}

export const getIconComponent = (iconName) => {
  return iconMap[iconName] || Bell
}

export const getIconColor = (type) => {
  const colors = {
    'birthday': 'text-pink-600 bg-pink-50',
    'anniversary': 'text-blue-600 bg-blue-50',
    'new_role': 'text-green-600 bg-green-50',
    'connection_growth': 'text-purple-600 bg-purple-50',
    'recently_active': 'text-orange-600 bg-orange-50',
    'default': 'text-gray-600 bg-gray-50'
  }
  return colors[type] || colors.default
}