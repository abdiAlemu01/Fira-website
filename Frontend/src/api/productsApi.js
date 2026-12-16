import { api, unwrap } from "./client";

// Builds the multipart body for create/update. `image` is the main image file,
// `newImages` extra gallery files, `removeImages` gallery URLs to delete.
const toFormData = ({ name, price, description, image, newImages = [], removeImages = [] }) => {
  const data = new FormData();
  data.append("name", name);
  data.append("price", price === "" || price === null || price === undefined ? "0" : String(price));
  data.append("description", description || "");
  if (image instanceof File) data.append("image", image);
  newImages.forEach((file) => data.append("images", file));
  if (removeImages.length > 0) data.append("removeImages", JSON.stringify(removeImages));
  return data;
};

const uploadConfig = (onProgress) => ({
  onUploadProgress: (event) => {
    if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
  },
});

export const productsApi = {
  list: ({ page = 1, limit = 24, search = "", sort = "newest" } = {}) =>
    api.get("/products", { params: { page, limit, search: search || undefined, sort } }).then((res) => ({
      products: res.data.data,
      pagination: res.data.pagination,
    })),
  get: (id) => api.get(`/products/${id}`).then(unwrap),
  create: (fields, onProgress) =>
    api.post("/products", toFormData(fields), uploadConfig(onProgress)).then(unwrap),
  update: (id, fields, onProgress) =>
    api.put(`/products/${id}`, toFormData(fields), uploadConfig(onProgress)).then(unwrap),
  remove: (id) => api.delete(`/products/${id}`).then(unwrap),
};
