import { HttpContextToken } from '@angular/common/http';

// Set on a request whose error is handled by the caller, so the global error toast is not shown
export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);
