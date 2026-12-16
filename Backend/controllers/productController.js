import { sendSMS } from "../lib/smsService.js";
import { badRequest, notFound, sendSuccess } from "../lib/http.js";
import {
  optionalText,
  parseId,
  parsePagination,
  parsePrice,
  requireText,
} from "../lib/validation.js";
import { getUploadedFileUrl, MAX_GALLERY_IMAGES } from "../middleware/upload.js";
import {
  addGalleryImages,
  countGalleryImages,
  deleteProductRow,
  findProductById,
  insertProduct,
  listCustomerPhones,
  listProducts,
  removeGalleryImages,
  resolveSort,
  updateProductRow,
} from "../services/productService.js";

const readProductFields = (body) => ({
  name: requireText(body.name, "Product name", { max: 255 }),
  price: parsePrice(body.price, { required: false }),
  description: optionalText(body.description, "Description", { max: 5000 }),
});

const uploadedUrls = (req, field) => (req.files?.[field] || []).map(getUploadedFileUrl);

const parseUrlList = (value) => {
  if (!value) return [];
  try {
    const list = Array.isArray(value) ? value : JSON.parse(value);
    return Array.isArray(list) ? list.filter((url) => typeof url === "string") : [];
  } catch {
    throw badRequest("removeImages must be a JSON array of image URLs");
  }
};

// Notify customers about a new product without blocking the admin's request.
const announceNewProduct = (product) => {
  const priceText = Number(product.price) > 0 ? `\nPrice: ${product.price} ETB` : "";
  const message = `🆕 NEW PRODUCT ALERT!\n\n${product.name}${priceText}\n\nCheck it out now on our store!`;

  listCustomerPhones()
    .then((customers) =>
      Promise.allSettled(customers.map((c) => sendSMS(c.phone_number, message)))
    )
    .catch((error) => console.error("New product SMS fan-out failed:", error.message));
};

export const getProducts = async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, { defaultLimit: 24, maxLimit: 100 });
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
  const sort = resolveSort(req.query.sort);

  const { products, total } = await listProducts({ search, sort, limit, offset });

  sendSuccess(res, products, {
    pagination: { page, limit, total, hasMore: offset + products.length < total },
  });
};

export const getProduct = async (req, res) => {
  const product = await findProductById(parseId(req.params.id, "product id"));
  if (!product) throw notFound("Product not found");
  sendSuccess(res, product);
};

export const createProduct = async (req, res) => {
  const fields = readProductFields(req.body);
  const [mainImage] = uploadedUrls(req, "image");
  const galleryImages = uploadedUrls(req, "images");

  // The first gallery image becomes the main image if no explicit one was sent.
  const image = mainImage || galleryImages.shift();
  if (!image) throw badRequest("Please add at least one product image");

  const product = await insertProduct({ ...fields, image, galleryImages });
  announceNewProduct(product);

  sendSuccess(res, product, { status: 201 });
};

export const updateProduct = async (req, res) => {
  const id = parseId(req.params.id, "product id");
  const fields = readProductFields(req.body);
  const [mainImage] = uploadedUrls(req, "image");
  const newGalleryImages = uploadedUrls(req, "images");
  const removeImages = parseUrlList(req.body.removeImages);

  const updated = await updateProductRow(id, { ...fields, image: mainImage || null });
  if (!updated) throw notFound("Product not found");

  await removeGalleryImages(id, removeImages);

  if (newGalleryImages.length > 0) {
    const existing = await countGalleryImages(id);
    if (existing + newGalleryImages.length > MAX_GALLERY_IMAGES) {
      throw badRequest(`A product can have at most ${MAX_GALLERY_IMAGES} extra images`);
    }
    await addGalleryImages(id, newGalleryImages);
  }

  sendSuccess(res, await findProductById(id));
};

export const deleteProduct = async (req, res) => {
  const deleted = await deleteProductRow(parseId(req.params.id, "product id"));
  if (!deleted) throw notFound("Product not found");
  // Existing orders keep their product name snapshot (product_id becomes NULL).
  sendSuccess(res, deleted);
};
