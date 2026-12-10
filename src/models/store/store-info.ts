import { HOST_TYPE_ENUM } from '@/enums/host-type-enum';

// What GET /store says about the host the application was opened on
export class StoreInfo {
  host_type: HOST_TYPE_ENUM = HOST_TYPE_ENUM.UNKNOWN;
  brand_name: string | null = null;
  is_active: boolean = false;

  isPlatform(): boolean {
    return this.host_type === HOST_TYPE_ENUM.PLATFORM;
  }

  isTenant(): boolean {
    return this.host_type === HOST_TYPE_ENUM.TENANT;
  }
}
