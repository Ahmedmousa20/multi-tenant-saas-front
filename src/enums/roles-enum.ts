export enum ROLES_ENUM {
  PlatformOwner = 'PlatformOwner',
  // Store administrator ("مسؤول")
  Merchant = 'Merchant',
  // Store employee ("مستخدم"): follows up orders only (list, details, status, delivery, comments)
  MerchantStaff = 'MerchantStaff',
}

// Every account of a store
export const STORE_ROLES = [ROLES_ENUM.Merchant, ROLES_ENUM.MerchantStaff];
