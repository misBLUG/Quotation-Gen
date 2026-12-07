export interface Product {
  sku: string;
  itemNo?: number;
  name: string;
  description: string;
  category: string;
  unit: string;
  rate: number;
  moq?: number;
  size?: string;
  capacity?: string;
  material?: string;
  image: string;
}

export interface PriceListMeta {
  version: number;
  updatedAt: string;
  sourceFileName: string;
  itemCount: number;
}

export const CATEGORIES = [
  'all',
  'Outdoor Waste Bins',
  'Indoor & Recycle Bins',
  'Park Benches',
  'Picnic Tables',
  'Ashtray Columns',
  'HDPE Wheeled Bins',
  'Bike Racks & Stations',
  'Bollards & Barriers',
  'Planters & Tree Grates',
  'Pet Park Equipment',
] as const;

export const MOBILE_CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  'Outdoor Waste Bins': 'Outdoor Bins',
  'Indoor & Recycle Bins': 'Indoor Bins',
  'Park Benches': 'Benches',
  'Picnic Tables': 'Picnic Tables',
  'Ashtray Columns': 'Ashtrays',
  'HDPE Wheeled Bins': 'HDPE Bins',
  'Bike Racks & Stations': 'Bike Racks',
  'Bollards & Barriers': 'Bollards',
  'Planters & Tree Grates': 'Planters',
  'Pet Park Equipment': 'Pet Park',
};

export const PRODUCTS: Product[] = [];
