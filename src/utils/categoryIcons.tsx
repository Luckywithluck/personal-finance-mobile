// src/utils/categoryIcons.tsx
// Consistent Lucide iconography replacing all emoji slop across the entire app.

import React from 'react';
import {
  UtensilsCrossed,
  Car,
  ShoppingBag,
  Film,
  Home,
  Zap,
  HeartPulse,
  Briefcase,
  TrendingUp,
  Tag,
  CircleDollarSign,
  Coffee,
  Dumbbell,
  Plane,
  Gift,
  BookOpen,
  Smartphone,
  ShieldCheck,
  PawPrint,
  Wallet,
  Landmark,
  Sparkles,
  LucideIcon,
} from 'lucide-react-native';

export interface PickerIconItem {
  id: string;
  name: string;
  Icon: LucideIcon;
}

export const PICKER_ICONS: PickerIconItem[] = [
  { id: 'tag', name: 'General', Icon: Tag },
  { id: 'utensils', name: 'Food', Icon: UtensilsCrossed },
  { id: 'coffee', name: 'Coffee', Icon: Coffee },
  { id: 'shopping-bag', name: 'Shopping', Icon: ShoppingBag },
  { id: 'car', name: 'Travel', Icon: Car },
  { id: 'plane', name: 'Flights', Icon: Plane },
  { id: 'film', name: 'Movies', Icon: Film },
  { id: 'home', name: 'Housing', Icon: Home },
  { id: 'zap', name: 'Bills', Icon: Zap },
  { id: 'heart-pulse', name: 'Health', Icon: HeartPulse },
  { id: 'dumbbell', name: 'Fitness', Icon: Dumbbell },
  { id: 'book-open', name: 'Books', Icon: BookOpen },
  { id: 'briefcase', name: 'Salary', Icon: Briefcase },
  { id: 'trending-up', name: 'Invest', Icon: TrendingUp },
  { id: 'gift', name: 'Gifts', Icon: Gift },
  { id: 'paw-print', name: 'Pets', Icon: PawPrint },
  { id: 'smartphone', name: 'Mobile', Icon: Smartphone },
  { id: 'shield', name: 'Insurance', Icon: ShieldCheck },
  { id: 'wallet', name: 'Cash', Icon: Wallet },
  { id: 'landmark', name: 'Savings', Icon: Landmark },
];

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  // Direct icon name matches (strings from DB icon column)
  'utensils': UtensilsCrossed,
  'car': Car,
  'shopping-bag': ShoppingBag,
  'shopping_bag': ShoppingBag,
  'shopping': ShoppingBag,
  'film': Film,
  'home': Home,
  'zap': Zap,
  'heart-pulse': HeartPulse,
  'heart_pulse': HeartPulse,
  'briefcase': Briefcase,
  'trending-up': TrendingUp,
  'trending_up': TrendingUp,
  'tag': Tag,
  'pie-chart': CircleDollarSign,
  'coffee': Coffee,
  'dumbbell': Dumbbell,
  'plane': Plane,
  'gift': Gift,
  'book-open': BookOpen,
  'books': BookOpen,
  'education': BookOpen,
  'smartphone': Smartphone,
  'shield': ShieldCheck,
  'shield-check': ShieldCheck,
  'paw-print': PawPrint,
  'pets': PawPrint,
  'wallet': Wallet,
  'landmark': Landmark,
  'sparkles': Sparkles,

  // Specific keyword synonyms
  'coffee & tea': Coffee,
  'cafe': Coffee,
  'fitness': Dumbbell,
  'gym': Dumbbell,
  'workout': Dumbbell,
  'flights': Plane,
  'vacation': Plane,
  'trip': Plane,
  'presents': Gift,
  'pet': PawPrint,
  'dog': PawPrint,
  'cat': PawPrint,
  'phone': Smartphone,
  'recharge': Smartphone,
  'insurance': ShieldCheck,

  // Food & Dining
  'food & dining': UtensilsCrossed,
  'food': UtensilsCrossed,
  'dining': UtensilsCrossed,
  'groceries': UtensilsCrossed,
  'swiggy': UtensilsCrossed,
  'zomato': UtensilsCrossed,
  'restaurant': UtensilsCrossed,

  // Transportation
  'transportation': Car,
  'travel': Car,
  'fuel': Car,
  'metro': Car,
  'auto': Car,
  'uber': Car,
  'ola': Car,

  // Shopping
  'ecommerce': ShoppingBag,
  'amazon': ShoppingBag,
  'flipkart': ShoppingBag,
  'retail': ShoppingBag,

  // Entertainment
  'entertainment': Film,
  'movies': Film,
  'movie': Film,
  'streaming': Film,
  'netflix': Film,
  'cinema': Film,

  // Housing & Rent
  'housing & rent': Home,
  'housing': Home,
  'rent': Home,
  'maintenance': Home,

  // Utilities & Bills
  'utilities & bills': Zap,
  'utilities': Zap,
  'bills': Zap,
  'electricity': Zap,
  'bescom': Zap,
  'water': Zap,
  'internet': Zap,
  'wifi': Zap,
  'jiofiber': Zap,

  // Healthcare
  'healthcare': HeartPulse,
  'health': HeartPulse,
  'medical': HeartPulse,
  'pharmacy': HeartPulse,
  'doctor': HeartPulse,

  // Salary & Income
  'salary': Briefcase,
  'income': Briefcase,
  'freelance': Briefcase,
  'bonus': TrendingUp,
  'investment': TrendingUp,
};

export function getCategoryIconComponent(
  categoryName?: string,
  type?: string,
  iconName?: string
): LucideIcon {
  // 1. Direct check on iconName if passed
  if (iconName) {
    const iconNorm = iconName.toLowerCase().trim();
    if (CATEGORY_ICON_MAP[iconNorm]) {
      return CATEGORY_ICON_MAP[iconNorm];
    }
  }

  // 2. Exact match on categoryName
  if (categoryName) {
    const normalized = categoryName.toLowerCase().trim();
    const matched = CATEGORY_ICON_MAP[normalized];
    if (matched) return matched;

    // Partial matches
    for (const [key, icon] of Object.entries(CATEGORY_ICON_MAP)) {
      if (normalized.includes(key)) return icon;
    }
  }

  return type === 'income' ? CircleDollarSign : Tag;
}

