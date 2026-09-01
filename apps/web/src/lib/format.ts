const peso = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatPeso = (value: string | number): string => peso.format(Number(value));

import type { MenuCategory } from '@/lib/types';

export const CATEGORY_LABELS: Record<MenuCategory, string> = {
  APPETIZER: 'Appetizers',
  MAIN: 'Mains',
  DESSERT: 'Desserts',
  BEVERAGE: 'Beverages',
  PACKAGE: 'Packages',
};

export const CATEGORY_ORDER: MenuCategory[] = [
  'PACKAGE',
  'APPETIZER',
  'MAIN',
  'DESSERT',
  'BEVERAGE',
];
