import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ExpandIcon, XIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { getOptimizedImageUrl } from "../../lib/imageUrl";
import ProductImage from "../ui/ProductImage";

// Main image + thumbnails + full-screen viewer (keyboard and swipe friendly).
function ProductGallery({ images = [], name }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const count = images.length;
  const index = Math.min(activeIndex, Math.max(0, count - 1));
  const activeImage = images[index];

  const show = (next) => setActiveIndex((next + count) % count);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowRight") setActiveIndex((i) => (i + 1) % count);
      if (event.key === "ArrowLeft") setActiveIndex((i) => (i - 1 + count) % count);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, count]);

  const [touchStart, setTouchStart] = useState(null);
  const swipeHandlers = {
    onTouchStart: (event) => setTouchStart(event.touches[0].clientX),
    onTouchEnd: (event) => {
      if (touchStart === null || count < 2) return;
      const delta = event.changedTouches[0].clientX - touchStart;
      if (Math.abs(delta) > 40) show(index + (delta < 0 ? 1 : -1));
      setTouchStart(null);
    },
  };

  const renderNavButtons = (large = false) =>
    count > 1 && (
      <>
        <button
          type="button"
          className={`btn btn-circle ${large ? "" : "btn-sm"} absolute left-2 top-1/2 -translate-y-1/2 bg-base-100/80 border-none`}
          onClick={(e) => { e.stopPropagation(); show(index - 1); }}
          aria-label={LABELS.previousImage}
        >
          <ChevronLeftIcon className="size-5" />
        </button>
        <button
          type="button"
          className={`btn btn-circle ${large ? "" : "btn-sm"} absolute right-2 top-1/2 -translate-y-1/2 bg-base-100/80 border-none`}
          onClick={(e) => { e.stopPropagation(); show(index + 1); }}
          aria-label={LABELS.nextImage}
        >
          <ChevronRightIcon className="size-5" />
        </button>
      </>
    );

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-base-200 border border-base-300" {...swipeHandlers}>
        <button
          type="button"
          className="absolute inset-0 cursor-zoom-in"
          onClick={() => activeImage && setLightboxOpen(true)}
          aria-label={LABELS.viewLarger}
          disabled={!activeImage}
        >
          <ProductImage src={activeImage} alt={name} width={960} sizes="(min-width: 1024px) 50vw, 100vw" priority className="p-4" />
        </button>
        {activeImage && (
          <span className="absolute top-3 right-3 btn btn-sm btn-circle bg-base-100/80 border-none pointer-events-none" aria-hidden="true">
            <ExpandIcon className="size-4" />
          </span>
        )}
        {renderNavButtons()}
        {count > 1 && (
          <span className="badge badge-neutral absolute bottom-3 left-1/2 -translate-x-1/2">
            {index + 1} / {count}
          </span>
        )}
      </div>

      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="list">
          {images.map((image, i) => (
            <button
              key={image}
              type="button"
              role="listitem"
              onClick={() => setActiveIndex(i)}
              className={`relative size-16 sm:size-20 shrink-0 rounded-lg overflow-hidden bg-base-200 border-2 transition-colors ${
                i === index ? "border-primary" : "border-transparent hover:border-base-300"
              }`}
              aria-label={`${name} ${i + 1}`}
              aria-current={i === index}
            >
              <ProductImage src={image} alt="" width={160} sizes="80px" className="p-1" />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && activeImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={name}
          onClick={() => setLightboxOpen(false)}
          {...swipeHandlers}
        >
          <img
            src={getOptimizedImageUrl(activeImage, 1600)}
            alt={name}
            className="max-h-full max-w-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            className="btn btn-circle absolute top-4 right-4"
            onClick={() => setLightboxOpen(false)}
            aria-label={LABELS.close}
          >
            <XIcon className="size-5" />
          </button>
          {renderNavButtons(true)}
        </div>
      )}
    </div>
  );
}

export default ProductGallery;
