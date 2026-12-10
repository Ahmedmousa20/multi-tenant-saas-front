export abstract class ResponseData<T> {
  declare data: T;
  declare error: { message_key: string; message: string; details?: Record<string, string[]> };
}
