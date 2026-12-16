import { memo, useState } from "react";
import { ImageOffIcon, RefreshCwIcon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { getImageSrcSet, getOptimizedImageUrl } from "../../lib/imageUrl";

// Product image with a shimmer while loading, a friendly placeholder when
// missing, and a retry when the download fails. Fills its (sized) parent.
function ProductImage({
  src,
  alt,
  width = 640,
  sizes = "(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw",
  priority = false,
  fit = "contain",
  className = "",
}) {
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [prevSrc, setPrevSrc] = useState(src);

  // Reset when the image changes (e.g. switching gallery thumbnails).
  if (src !== prevSrc) {
    setPrevSrc(src);
    setStatus("loading");
  }

  if (!src || status === "error") {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/5 to-secondary/10 px-3 text-center">
        <ImageOffIcon className="size-10 text-base-content/30" aria-hidden="true" />
        <p className="text-xs text-base-content/60 font-medium">{src ? LABELS.imageFailed : LABELS.noImage}</p>
        {src && (
          <button
            type="button"
            className="btn btn-xs btn-ghost gap-1"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setStatus("loading");
              setAttempt((n) => n + 1);
            }}
          >
            <RefreshCwIcon className="size-3" />
            {LABELS.tapToRetry}
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      {status === "loading" && <div className="absolute inset-0 image-shimmer" aria-hidden="true" />}
      <img
        key={attempt}
        src={getOptimizedImageUrl(src, width)}
        srcSet={getImageSrcSet(src)}
        sizes={sizes}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
        className={`absolute inset-0 w-full h-full ${fit === "cover" ? "object-cover" : "object-contain"} transition-opacity duration-300 ${
          status === "loaded" ? "opacity-100" : "opacity-0"
        } ${className}`}
      />
    </>
  );
}

export default memo(ProductImage);
