// Types mirror the Java DTOs of each microservice.

// ---------- user-service ----------
export interface UserDto {
  userId?: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
}
export interface PreferenceDto {
  notifications: boolean;
  theme: string;
  appLanguage: string;
}
export interface UserRequest {
  userDetails: UserDto;
  preferences?: PreferenceDto;
}
export interface BulkRegistrationStatus {
  requestId: string;
  status: string;
  totalCount: number;
  processedCount: number;
  successCount: number;
  failureCount: number;
  failureFilePath: string;
  createdAt: string;
  updatedAt: string;
}

// ---------- product-service ----------
export interface ProductDto {
  productId?: number;
  productName: string;
  productCategory: string;
  stock: number;
  price: number;
  manufactureDate?: string;
  expirationDate?: string;
}
export interface OrderItem {
  productId: number;
  productName: string;
  price: number;
  quantity: number;
  totalPrice: number;
}

// ---------- address-service ----------
export interface AddressKey {
  addressId?: number;
  userId: number;
}
export interface AddressDto {
  addressKey: AddressKey;
  fullAddress: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  createdAt?: string;
  updatedAt?: string;
}
export interface ZipcodeResult {
  postalCode: string;
  countryCode: string;
  latitude: string;
  longitude: string;
  city: string;
  state: string;
  cityEn?: string;
  stateEn?: string;
  province?: string;
}
export interface ZipcodeResponse {
  query: { codes: string[]; country: string | null };
  results: Record<string, ZipcodeResult[]> | [];
}

// ---------- order-service ----------
export type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export interface OrderRequest {
  userId: number;
  addressId: number;
  items: OrderItem[];
}
export interface OrderResponse {
  orderId: number;
  status: OrderStatus;
  orderItems: OrderItem[];
  grandTotal: number;
  createdAt: string;
  updatedAt: string;
  addressDto?: AddressDto;
}
export interface OrderDto {
  id: number;
  userId: number;
  addressId: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}
export interface OrdersHistoryDto {
  orderId: number;
  totalAmount: number;
  orderDate: string;
  status: string;
}
export interface UserOrdersHistory {
  userId: number;
  name: string;
  email: string;
  phone: string;
  orders: OrdersHistoryDto[];
}
/** v1 = synchronous REST (Feign), v2 = async create, v3 = event-driven saga over Kafka */
export type OrderVersion = "v1" | "v2" | "v3";

// ---------- analytics ----------
export interface CustomResponse {
  message: string;
}

// ---------- auth-service (lab) ----------
export interface UserRolesDto {
  username: string;
  roles: string[];
}
export interface UserPrivilegesDto {
  username: string;
  privileges: string[];
}
