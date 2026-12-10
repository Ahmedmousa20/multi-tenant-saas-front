import { BaseCrudModel } from '@/abstracts/base-crud-model';
import { AuthService } from '@/services/auth/auth.service';

// The answer of POST /auth/login
export class User extends BaseCrudModel<User, AuthService, string> {
  override $$__service_name__$$: string = 'AuthService';
  declare is_authenticated?: boolean;
  declare user_name?: string;
  declare role_name?: string;
  declare tenant_id?: number;
  declare brand_name?: string;
}
