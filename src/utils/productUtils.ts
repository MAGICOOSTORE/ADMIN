import type {
  AddProductPayload,
  DeleteProductPayload,
  EditProductPayload,
  ImageUploadItem,
  Product,
} from '../types/product';

export const DEFAULT_ADMIN_PIN = '2026';
export const SESSION_AUTH_KEY = 'magicoo_admin_authenticated';
export const MAX_IMAGES_PER_PRODUCT = 5;
export const DEFAULT_CATEGORY_SUGGESTIONS = [
  'HOMMES',
  'FEMMES',
  'ACCESSOIRES',
  'POCHETTE TELEPHONE',
  'PACKS',
] as const;
export const PINNED_FILTER_CATEGORIES = ['POCHETTE TELEPHONE', 'PACKS'] as const;

export function verifyPin(inputPin: string, expectedPin: string = DEFAULT_ADMIN_PIN): boolean {
  return inputPin.trim() === expectedPin;
}

export function parseImageUrls(imageUrl?: string | null): string[] {
  if (!imageUrl || typeof imageUrl !== 'string') {
    return [];
  }
  return imageUrl
    .split(',')
    .map((url) => url.trim())
    .filter((url) => url.length > 0);
}

export function getFirstImageUrl(imageUrl?: string | null): string | null {
  const urls = parseImageUrls(imageUrl);
  return urls.length > 0 ? urls[0] : null;
}

export function formatPriceMAD(price: number | string): string {
  const numeric = typeof price === 'number' ? price : Number(String(price).replace(',', '.'));
  if (!Number.isFinite(numeric)) {
    return '0 DH';
  }
  const hasDecimals = Math.round(numeric * 100) % 100 !== 0;
  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(numeric);
  return `${formatted} DH`;
}

export function normalizeProductsResponse(raw: unknown): Product[] {
  let list: unknown[] = [];

  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>;
    if (Array.isArray(record.products)) {
      list = record.products;
    } else if (Array.isArray(record.data)) {
      list = record.data;
    }
  }

  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const parsedPrice = Number(String(item.price ?? 0).replace(',', '.'));
      return {
        id: String(item.id ?? `item-${idx}`).trim(),
        name: String(item.name ?? '').trim(),
        price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
        sub_category: String(item.sub_category ?? '').trim(),
        category: String(item.category ?? '').trim(),
        image_url: String(item.image_url ?? '').trim(),
        description: String(item.description ?? '').trim(),
      };
    })
    .filter((product) => product.id.length > 0 || product.name.length > 0);
}

export function parseCategories(categoryField?: string | null): string[] {
  if (!categoryField || typeof categoryField !== 'string') {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of categoryField.split(',')) {
    const trimmed = part.trim();
    const upper = trimmed.toLocaleUpperCase('fr');
    if (trimmed && !seen.has(upper)) {
      seen.add(upper);
      result.push(trimmed);
    }
  }
  return result;
}

export function hasCategory(categoryField: string, targetCategory: string): boolean {
  const target = targetCategory.trim().toLocaleUpperCase('fr');
  if (!target) return false;
  return parseCategories(categoryField).some(
    (cat) => cat.toLocaleUpperCase('fr') === target
  );
}

export function toggleCategorySelection(currentCategory: string, targetCategory: string): string {
  const target = targetCategory.trim();
  if (!target) return currentCategory;
  const targetUpper = target.toLocaleUpperCase('fr');
  const currentList = parseCategories(currentCategory);
  const exists = currentList.some((cat) => cat.toLocaleUpperCase('fr') === targetUpper);

  const nextList = exists
    ? currentList.filter((cat) => cat.toLocaleUpperCase('fr') !== targetUpper)
    : [...currentList, target];

  return nextList.join(', ');
}

export function extractCategories(products: Product[]): string[] {
  const seen = new Set<string>();
  const categories: string[] = [];

  for (const product of products) {
    for (const cat of parseCategories(product.category)) {
      const upper = cat.toLocaleUpperCase('fr');
      if (!seen.has(upper)) {
        seen.add(upper);
        categories.push(cat);
      }
    }
  }

  return categories.sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
}

export function mergeFilterCategories(
  categories: string[],
  pinned: readonly string[] = PINNED_FILTER_CATEGORIES
): string[] {
  const seen = new Set(categories.map((cat) => cat.trim().toLocaleUpperCase('fr')));
  const merged = [...categories];

  for (const pinnedCat of pinned) {
    const normalized = pinnedCat.trim().toLocaleUpperCase('fr');
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      merged.push(pinnedCat);
    }
  }

  return merged;
}

export function filterProducts(
  products: Product[],
  searchQuery: string,
  selectedCategory: string
): Product[] {
  const query = searchQuery.trim().toLocaleLowerCase('fr');
  const categoryFilter = selectedCategory.trim().toLocaleUpperCase('fr');

  return products.filter((product) => {
    const matchesCategory =
      !categoryFilter ||
      categoryFilter === 'ALL' ||
      categoryFilter === 'TOUS' ||
      hasCategory(product.category, categoryFilter);

    if (!matchesCategory) {
      return false;
    }

    if (!query) {
      return true;
    }

    const nameMatch = product.name.toLocaleLowerCase('fr').includes(query);
    const subCategoryMatch = product.sub_category.toLocaleLowerCase('fr').includes(query);
    return nameMatch || subCategoryMatch;
  });
}

export function stripDataUrlPrefix(dataUrl: string): string {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) {
    return dataUrl;
  }
  return dataUrl.slice(commaIndex + 1);
}

export interface ProductFormValues {
  name: string;
  price: string;
  category: string;
  sub_category: string;
  description: string;
}

export interface ProductFormErrors {
  name?: string;
  price?: string;
}

export function validateProductForm(values: ProductFormValues): ProductFormErrors {
  const errors: ProductFormErrors = {};
  if (!values.name.trim()) {
    errors.name = 'Le nom du produit est obligatoire.';
  }
  const normalizedPrice = values.price.trim().replace(',', '.');
  const numericPrice = Number(normalizedPrice);
  if (!normalizedPrice || !Number.isFinite(numericPrice) || numericPrice < 0) {
    errors.price = 'Veuillez saisir un prix valide (supérieur ou égal à 0).';
  }
  return errors;
}

export function buildAddPayload(
  values: ProductFormValues,
  images: ImageUploadItem[]
): AddProductPayload {
  return {
    action: 'add',
    name: values.name.trim(),
    price: Number(values.price.trim().replace(',', '.')),
    category: values.category.trim(),
    sub_category: values.sub_category.trim(),
    description: values.description.trim(),
    images: images.map(({ name, mimeType, base64 }) => ({
      name,
      mimeType,
      base64,
    })),
  };
}

export function buildEditPayload(
  id: string,
  values: ProductFormValues,
  keptExistingUrls: string[],
  newImages: ImageUploadItem[]
): EditProductPayload {
  return {
    action: 'edit',
    id,
    name: values.name.trim(),
    price: Number(values.price.trim().replace(',', '.')),
    category: values.category.trim(),
    sub_category: values.sub_category.trim(),
    description: values.description.trim(),
    existing_images: keptExistingUrls.join(', '),
    images: newImages.map(({ name, mimeType, base64 }) => ({
      name,
      mimeType,
      base64,
    })),
  };
}

export function buildDeletePayload(id: string): DeleteProductPayload {
  return {
    action: 'delete',
    id,
  };
}
