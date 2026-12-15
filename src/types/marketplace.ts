export type UserRole = 'student' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt?: unknown;
}

export type ProductStatus = 'available' | 'sold' | 'hidden';

export type ProductCategory =
  | 'Books'
  | 'Electronics'
  | 'Fashion'
  | 'Hostel'
  | 'Food'
  | 'Furniture'
  | 'Others';

export interface Product {
  id: string;
  productName: string;
  productCategory: string;
  productPrice: number;
  productDescription: string;
  imageUrl: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  sellerPhone: string;
  status: ProductStatus;
  createdAt?: unknown;
}

export interface CartItem {
  id: string;
  productName: string;
  productPrice: number;
  productCategory: string;
  imageUrl: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string;
  quantity: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Collection'
  | 'Completed'
  | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed';

export interface OrderItem {
  productId: string;
  productName: string;
  productPrice: number;
  quantity: number;
  imageUrl: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string;
}

export interface Order {
  id: string;
  buyerId: string;
  buyerEmail: string;
  buyerName: string;
  buyerPhone: string;
  deliveryLocation: string;
  paymentMethod: string;
  items: OrderItem[];
  totalAmount: number;
  currency: 'UGX';
  orderStatus: OrderStatus | string;
  paymentStatus: PaymentStatus | string;
  cancellationRequested?: boolean;
  cancellationRequestedAt?: unknown;
  issueReported?: boolean;
  issueDescription?: string;
  issueReportedAt?: unknown;
  createdAt?: unknown;
}

export type AppRoute =
  | 'home'
  | 'products'
  | 'product-details'
  | 'sell-product'
  | 'cart'
  | 'checkout'
  | 'orders'
  | 'login'
  | 'register'
  | 'buyer-dashboard'
  | 'seller-dashboard'
  | 'admin-dashboard';
