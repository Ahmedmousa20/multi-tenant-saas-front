export class PaginationParams {
  page_number: number = 1;
  page_size: number = 10;
  declare sort_dir?: string;
  declare order_by?: string;
}
