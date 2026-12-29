export type ProductCategory = 'medicine' | 'medical_kit' | 'equipment';
export type DeliveryMethod = 'courier' | 'pickup';

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  medicine: 'Medicine',
  medical_kit: 'Medical Kit',
  equipment: 'Equipment',
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  courier: 'Courier',
  pickup: 'Pickup',
};

export interface Product {
  id: string;
  name: string;
  description: string;
  price_pi: number;
  image_url: string;
  category: ProductCategory;
  stock: number;
  country: string;
  city: string;
  chemistry_id: string | null;
  chemistry_name: string | null;
  created_at: string;
  seller_name: string | null;
  seller_country: string | null;
  seller_city: string;
  seller_address: string;
  seller_rating: number;
  seller_sales_count: number;
  is_verified: boolean;
  delivery_fee_pi: number;
  delivery_days_min: number;
  delivery_days_max: number;
  pickup_available: boolean;
  stock_location_country: string | null;
}

export interface DeliveryDetails {
  address: string;
  countryCode: string;
  method: DeliveryMethod;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  image_url: string;
  rating: number;
  consultation_price_pi: number;
  country: string;
  city: string;
  address: string;
  location_text: string;
  available: boolean;
  bio: string;
}

export interface Chemistry {
  id: string;
  name: string;
  address: string;
  country: string;
  city: string;
  phone: string;
  image_url: string;
  rating: number;
  location_text: string;
}
