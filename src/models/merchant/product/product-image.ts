// Property names are the column names of the "product_images" table
export class ProductImage {
  declare id: number | null;
  // The name returned by the upload end point
  declare file_name: string;
  // Read only
  declare url: string | null;
}
