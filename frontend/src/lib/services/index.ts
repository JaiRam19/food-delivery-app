import { api, request } from "../api";
import type {
  AddressDto,
  BulkRegistrationStatus,
  CustomResponse,
  OrderDto,
  OrderItem,
  OrderRequest,
  OrderResponse,
  OrderVersion,
  ProductDto,
  UserDto,
  UserOrdersHistory,
  UserPrivilegesDto,
  UserRequest,
  UserRolesDto,
  ZipcodeResponse,
} from "../types";

const enc = encodeURIComponent;

// ---------------- user-service ----------------
export const userApi = {
  me: () => api<UserDto>("/api/users/me"),
  register: (req: UserRequest) => api<UserRequest>("/api/users/register", { method: "POST", json: req }),
  get: (id: number) => api<UserDto>(`/api/users/${id}`),
  update: (id: number, userDetails: UserDto) =>
    api<UserDto>(`/api/users/update/${id}`, { method: "PUT", json: { userDetails } }),
  remove: (id: number) => api<string>(`/api/users/delete/${id}`, { method: "DELETE" }),
  all: () => api<UserDto[]>("/api/users/all-users"),
  validate: (id: number) => api<boolean>(`/api/users/validate/${id}`),
  bulkRegister: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api<BulkRegistrationStatus>("/api/users/bulk-register", { method: "POST", body: form });
  },
  bulkStatus: (requestId: string) => api<BulkRegistrationStatus>(`/api/users/bulk-status/${enc(requestId)}`),
};

// ---------------- product-service ----------------
export const productApi = {
  all: () => api<ProductDto[]>("/api/products"),
  byCategory: (category: string) => api<ProductDto[]>(`/api/products/all-products/category/${enc(category)}`),
  get: (id: number) => api<ProductDto>(`/api/products/${id}`),
  add: (p: ProductDto) => api<ProductDto>("/api/products/add", { method: "POST", json: p }),
  addAll: (list: ProductDto[]) => api<ProductDto[]>("/api/products/add-all", { method: "POST", json: list }),
  update: (id: number, p: ProductDto) => api<ProductDto>(`/api/products/update/${id}`, { method: "PUT", json: p }),
  remove: (id: number) => api<string>(`/api/products/${id}`, { method: "DELETE" }),
  applyDiscount: (discountPercentage: number, category: string, eligibleQty: number) =>
    api<ProductDto[]>(
      `/api/products/apply-discount?discountPercentage=${discountPercentage}&category=${enc(category)}&eligibleQty=${eligibleQty}`,
      { method: "PUT" },
    ),
  applyFlatPrice: (flatPrice: number, category: string) =>
    api<ProductDto[]>(`/api/products/apply-flatPrice?flatPrice=${flatPrice}&category=${enc(category)}`, { method: "PUT" }),
  calculateTotal: (items: OrderItem[]) => api<number>("/api/products/calculate-total", { method: "POST", json: items }),
};

// ---------------- address-service ----------------
export const addressApi = {
  allForUser: (userId: number) => api<AddressDto[]>(`/api/address/get/all/${userId}`),
  get: (addressId: number) => api<AddressDto>(`/api/address/get/${addressId}`),
  byUserAndId: (userId: number, addressId: number) =>
    api<AddressDto>(`/api/address/user-address-ids?userId=${userId}&addressId=${addressId}`),
  // /add wraps its result in APIResponse { status, errors, result }
  add: async (a: AddressDto) => {
    const res = await api<{ status: string; result: AddressDto } | AddressDto>("/api/address/add", { method: "POST", json: a });
    return "result" in res ? res.result : res;
  },
  update: (addressId: number, a: AddressDto) =>
    api<AddressDto>(`/api/address/update/${addressId}`, { method: "PUT", json: a }),
  remove: (addressId: number) => api<string>(`/api/address/delete/${addressId}`, { method: "DELETE" }),
  searchZipcode: (zipcode: string) => api<ZipcodeResponse>(`/api/address/search-zipcode?zipcode=${enc(zipcode)}`),
  validate: (userId: number, addressId: number) => api<boolean>(`/api/address/validate/${userId}/${addressId}`),
};

// ---------------- order-service ----------------
export const orderApi = {
  place: (version: OrderVersion, req: OrderRequest) =>
    api<OrderResponse | string>(`/api/orders/${version}/place`, { method: "POST", json: req }),
  get: (orderId: number) => api<OrderResponse>(`/api/orders/get/${orderId}`),
  allForUser: (userId: number) => api<OrderResponse[]>(`/api/orders/all/${userId}`),
  cancel: (orderId: number) => api<string>(`/api/orders/${orderId}/cancel`),
  filter: (userId: number, fromDate: string, toDate: string) =>
    api<OrderResponse[]>(`/api/orders/filter-orders?userId=${userId}&fromDate=${fromDate}&toDate=${toDate}`),
  all: () => api<OrderDto[]>("/api/orders/all-orders"),
  history: (userId: number) => api<UserOrdersHistory>(`/api/orders/users/${userId}/history`),
  productList: (productIds: number[]) => api<unknown[]>("/api/orders/product-list", { method: "POST", json: productIds }),
};

// ---------------- analytics (analytics-service + order-service) ----------------
export const analyticsApi = {
  topUsers: () => api<CustomResponse[]>("/api/analytics/top-users"),
  topProduct: (category: string, completableFuture = false) =>
    api<CustomResponse | null>(`/api/analytics/${completableFuture ? "top-product-cf" : "top-product"}/${enc(category)}`),
  totalCountSales: (fromDate: string, toDate: string) =>
    api<CustomResponse[]>(`/api/analytics/total-count-sales?fromDate=${fromDate}&toDate=${toDate}`),
};

// ---------------- auth-service lab (direct, own JWT) ----------------
const lab = <T>(path: string, token?: string, opts: Parameters<typeof request>[2] = {}) =>
  request<T>("/api/auth-service", path, {
    ...opts,
    headers: { ...(token ? { "x-auth-service-token": token } : {}), ...(opts.headers ?? {}) },
  });

export const authLabApi = {
  register: (username: string, password: string, email: string) =>
    lab<string>("/api/auth/register", undefined, { method: "POST", json: { username, password, email } }),
  login: (username: string, password: string) =>
    lab<string>("/api/auth/login", undefined, { method: "POST", json: { username, password } }),
  validate: (token: string) => lab<string>(`/api/auth/validate?token=${enc(token)}`),
  welcome: (who: "welcome" | "user/welcome" | "manager/welcome" | "admin/welcome", token?: string) =>
    lab<string>(`/api/auth/${who}`, token),
  manageRoles: (token: string, dto: UserRolesDto) =>
    lab<UserRolesDto>("/api/auth/admin/manage/roles", token, { method: "POST", json: dto }),
  managePrivileges: (token: string, dto: UserPrivilegesDto) =>
    lab<UserPrivilegesDto>("/api/auth/admin/manage/privileges", token, { method: "POST", json: dto }),
};
