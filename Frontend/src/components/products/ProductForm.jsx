import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlusIcon, Package2Icon, XIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { resolveImageUrl } from "../../lib/imageUrl";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_GALLERY_IMAGES = 6;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const validateFile = (file) => {
  if (!ACCEPTED_TYPES.includes(file.type)) return LABELS.imageWrongType(file.name);
  if (file.size > MAX_FILE_BYTES) return LABELS.imageTooLarge(file.name);
  return null;
};

// Object URLs for local previews, revoked when files change or on unmount.
const useObjectUrls = (files) => {
  const urls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);
  return urls;
};

function Thumbnail({ src, label, onRemove, badge }) {
  return (
    <div className="relative size-20 sm:size-24 rounded-lg overflow-hidden border border-base-300 bg-base-200">
      <img src={src} alt="" className="w-full h-full object-contain p-1" />
      {badge && <span className="badge badge-success badge-xs absolute bottom-1 left-1">{badge}</span>}
      <button
        type="button"
        className="btn btn-xs btn-circle btn-error absolute top-1 right-1"
        onClick={onRemove}
        aria-label={`${LABELS.removeImage}: ${label}`}
      >
        <XIcon className="size-3" />
      </button>
    </div>
  );
}

/**
 * Create / edit form for a product.
 * onSubmit(fields, onProgress) must return a promise; fields matches productsApi.
 */
function ProductForm({ product = null, onSubmit, onCancel, submitLabel, submitting = false }) {
  const isEdit = Boolean(product);
  const [name, setName] = useState(product?.name || "");
  const [price, setPrice] = useState(product && Number(product.price) > 0 ? String(Number(product.price)) : "");
  const [description, setDescription] = useState(product?.description || "");
  const [mainFile, setMainFile] = useState(null);
  const [newFiles, setNewFiles] = useState([]);
  const [removedUrls, setRemovedUrls] = useState([]);
  const [errors, setErrors] = useState({});
  const [fileError, setFileError] = useState(null);
  const [progress, setProgress] = useState(null);
  const mainInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const mainFiles = useMemo(() => (mainFile ? [mainFile] : []), [mainFile]);
  const [mainPreview] = useObjectUrls(mainFiles);
  const newPreviews = useObjectUrls(newFiles);

  const existingGallery = (product?.images || []).slice(1).filter((url) => !removedUrls.includes(url));
  const galleryCount = existingGallery.length + newFiles.length;
  const currentMainImage = mainPreview || (product?.image ? resolveImageUrl(product.image) : null);

  const handleMainFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const error = validateFile(file);
    setFileError(error);
    if (!error) {
      setMainFile(file);
      setErrors((e) => ({ ...e, image: null }));
    }
  };

  const handleGalleryFiles = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    const firstError = files.map(validateFile).find(Boolean);
    if (firstError) return setFileError(firstError);
    if (galleryCount + files.length > MAX_GALLERY_IMAGES) {
      return setFileError(LABELS.tooManyImages(MAX_GALLERY_IMAGES));
    }
    setFileError(null);
    setNewFiles((current) => [...current, ...files]);
  };

  const validate = () => {
    const priceNumber = price === "" ? 0 : Number(price);
    const next = {
      name: name.trim() ? null : LABELS.required,
      price: Number.isFinite(priceNumber) && priceNumber >= 0 ? null : LABELS.priceHint,
      image: currentMainImage ? null : LABELS.mainImageRequired,
    };
    setErrors(next);
    return !Object.values(next).some(Boolean);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || !validate()) return;
    setProgress(0);
    try {
      await onSubmit(
        {
          name: name.trim(),
          price: price === "" ? 0 : Number(price),
          description: description.trim(),
          image: mainFile,
          newImages: newFiles,
          removeImages: removedUrls,
        },
        setProgress
      );
      if (!isEdit) {
        setName("");
        setPrice("");
        setDescription("");
        setMainFile(null);
        setNewFiles([]);
      } else {
        setMainFile(null);
        setNewFiles([]);
        setRemovedUrls([]);
      }
    } catch {
      // Error toast is shown by the mutation; keep the form so nothing is lost.
    } finally {
      setProgress(null);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <label className="form-control w-full">
        <div className="label py-1">
          <span className="label-text font-medium">{LABELS.productNameLabel}</span>
          <span className="label-text-alt text-error">*</span>
        </div>
        <div className="relative">
          <Package2Icon className="size-5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
          <input
            type="text"
            className={`input input-bordered w-full pl-10 ${errors.name ? "input-error" : ""}`}
            placeholder={LABELS.productNamePlaceholder}
            value={name}
            maxLength={255}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        {errors.name && <span className="text-error text-xs mt-1">{errors.name}</span>}
      </label>

      <label className="form-control w-full">
        <div className="label py-1">
          <span className="label-text font-medium">{LABELS.priceLabel}</span>
        </div>
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          className={`input input-bordered w-full ${errors.price ? "input-error" : ""}`}
          placeholder="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <span className={`text-xs mt-1 ${errors.price ? "text-error" : "text-base-content/60"}`}>{LABELS.priceHint}</span>
      </label>

      <label className="form-control w-full">
        <div className="label py-1">
          <span className="label-text font-medium">{LABELS.descriptionLabel}</span>
        </div>
        <textarea
          className="textarea textarea-bordered w-full"
          rows={3}
          maxLength={5000}
          placeholder={LABELS.descriptionPlaceholder}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <div>
        <div className="label py-1">
          <span className="label-text font-medium">{LABELS.mainImageLabel}</span>
          <span className="label-text-alt text-base-content/60">{LABELS.imageRules}</span>
        </div>
        <div className="flex items-center gap-4">
          <div className={`relative size-28 sm:size-32 shrink-0 rounded-xl overflow-hidden bg-base-200 border-2 ${errors.image ? "border-error" : "border-base-300"}`}>
            {currentMainImage ? (
              <img src={currentMainImage} alt="" className="w-full h-full object-contain p-2" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-base-content/30">
                <ImagePlusIcon className="size-8" />
              </div>
            )}
            {mainFile && <span className="badge badge-success badge-xs absolute bottom-1 left-1">{LABELS.newImage}</span>}
          </div>
          <div className="space-y-2">
            <button type="button" className="btn btn-sm btn-outline" onClick={() => mainInputRef.current?.click()}>
              <ImagePlusIcon className="size-4" />
              {currentMainImage ? LABELS.changeImage : LABELS.chooseImage}
            </button>
            {mainFile && (
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setMainFile(null)}>
                {LABELS.cancel}
              </button>
            )}
          </div>
          <input ref={mainInputRef} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden" onChange={handleMainFile} />
        </div>
        {errors.image && <span className="text-error text-xs mt-1 block">{errors.image}</span>}
      </div>

      <div>
        <div className="label py-1">
          <span className="label-text font-medium">{LABELS.galleryLabel}</span>
          <span className="label-text-alt text-base-content/60">{LABELS.galleryHint(MAX_GALLERY_IMAGES)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {existingGallery.map((url) => (
            <Thumbnail
              key={url}
              src={resolveImageUrl(url)}
              label={url}
              onRemove={() => setRemovedUrls((list) => [...list, url])}
            />
          ))}
          {newFiles.map((file, i) => (
            <Thumbnail
              key={`${file.name}-${file.lastModified}-${i}`}
              src={newPreviews[i]}
              label={file.name}
              badge={LABELS.newImage}
              onRemove={() => setNewFiles((list) => list.filter((_, index) => index !== i))}
            />
          ))}
          {galleryCount < MAX_GALLERY_IMAGES && (
            <button
              type="button"
              className="size-20 sm:size-24 rounded-lg border-2 border-dashed border-base-300 hover:border-primary flex flex-col items-center justify-center gap-1 text-xs text-base-content/60"
              onClick={() => galleryInputRef.current?.click()}
            >
              <ImagePlusIcon className="size-5" />
              {LABELS.addImages}
            </button>
          )}
          <input ref={galleryInputRef} type="file" accept={ACCEPTED_TYPES.join(",")} multiple className="hidden" onChange={handleGalleryFiles} />
        </div>
      </div>

      {fileError && <div role="alert" className="alert alert-warning text-sm py-2">{fileError}</div>}

      {progress !== null && (
        <div>
          <progress className="progress progress-primary w-full" value={progress} max="100" />
          <p className="text-xs text-base-content/70 mt-1">{LABELS.uploading(progress)}</p>
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            {LABELS.cancel}
          </button>
        )}
        <button type="submit" className="btn btn-primary min-w-[10rem]" disabled={submitting}>
          {submitting && <span className="loading loading-spinner loading-sm" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

export default ProductForm;
