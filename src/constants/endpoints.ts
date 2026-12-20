export const EndPoints = {
  BASE_URL: '',
  AUTH: '/auth',
  STORE: '/store',
  TENANTS: '/tenants',
  CATEGORIES: '/categories',
  PRODUCTS: '/products',
  ORDERS: '/orders',
  NOTIFICATIONS: '/notifications',
  USERS: '/users',
  SHIPPING_SETTINGS: '/shipping-settings',
  STORE_SETTINGS: '/store-settings',
  ACTIVITY_LOGS: '/activity-logs',
  FILE_UPLOAD: '/fileupload',
  STORE_PRODUCTS: '/store/products',
  STORE_CATEGORIES: '/store/categories',
  STORE_ORDERS: '/store/orders',
  STORE_SHIPPING_FEES: '/store/orders/shipping-fees',
};

export type EndpointsType = typeof EndPoints;
