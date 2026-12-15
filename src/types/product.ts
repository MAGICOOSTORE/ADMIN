export interface Product {
  id: string;
  name: string;
  price: number;
  sub_category: string;
  category: string;
  image_url: string;
  description: string;
}

export interface ImageUploadItem {
  name: string;
  mimeType: string;
  base64: string;
  previewUrl?: string;
}

export interface AddProductPayload {
  action: 'add';
  name: string;
  price: number;
  category: string;
  sub_category: string;
  description: string;
  images: Array<{
    name: string;
    mimeType: string;
    base64: string;
  }>;
}

export interface EditProductPayload {
  action: 'edit';
  id: string;
  name: string;
  price: number;
  category: string;
  sub_category: string;
  description: string;
  existing_images: string;
  images: Array<{
    name: string;
    mimeType: string;
    base64: string;
  }>;
}

export interface DeleteProductPayload {
  action: 'delete';
  id: string;
}

export type ProductMutationPayload =
  | AddProductPayload
  | EditProductPayload
  | DeleteProductPayload;

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}
