// The body of POST /fileupload/Upload
export class FileUploadModel {
  declare name: string;
  declare mime_type: string;
  // The file content as base64 (data URL)
  declare stream: string;
}

export class UploadedFile {
  declare file_name: string;
  declare url: string;
}
