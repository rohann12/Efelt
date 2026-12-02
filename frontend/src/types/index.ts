export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface User {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  isAdmin: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  children: Category[];
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  isActive: boolean;
  isFeatured: boolean;
  category: { id: string; name: string; slug: string } | null;
  minPrice: number;
  maxPrice: number;
  compareAtPrice: number | null;
  totalStock: number;
  inStock: boolean;
  variantCount: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductPage extends Paginated<ProductListItem> {
  category: { id: string; name: string; slug: string; description: string | null } | null;
}

export interface Variant {
  id: string;
  name: string;
  sku: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  categoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  variants: Variant[];
}

export interface CartLine {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantName: string;
  image: string | null;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  stock: number;
  lineTotal: number;
  available: boolean;
  issue: string | null;
}

export interface Cart {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  currency: string;
  freeShippingThreshold: number;
  hasIssues: boolean;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string | null;
  country: string;
  landmark: string | null;
  isDefault: boolean;
}

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

export interface OrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  variantName: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: "cod";
  paymentStatus: "pending" | "paid" | "refunded";
  subtotal: number;
  shippingFee: number;
  total: number;
  currency: string;
  shippingAddress: Omit<Address, "id" | "isDefault">;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
  customer?: { id: string; name: string | null; phone: string; email: string | null };
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  currency: string;
  createdAt: string;
  customerName: string | null;
  customerPhone: string;
  itemCount: number;
}

export interface AdminStats {
  currency: string;
  today: { revenue: number; orders: number };
  month: { revenue: number; orders: number };
  pendingOrders: number;
  customers: number;
  activeProducts: number;
  lowStockThreshold: number;
  lowStock: { variantId: string; variantName: string; stock: number; productId: string; productName: string }[];
  topProducts: { productId: string | null; productName: string; quantity: number; revenue: number }[];
}
