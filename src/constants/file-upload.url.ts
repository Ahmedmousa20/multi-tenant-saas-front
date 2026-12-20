export const FileUploadConfig = {
  MAX_FILE_SIZE: 10, // MB (the API has the same limit: Uploads:MaxFileSizeMb; it stores a small WebP copy)
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  IMAGE_ACCEPT: '.jpg,.jpeg,.png,.webp',
};
