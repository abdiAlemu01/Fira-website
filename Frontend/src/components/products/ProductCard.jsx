import { memo } from "react";
import { Link } from "react-router-dom";
import { EditIcon, ShoppingCartIcon, Trash2Icon } from "lucide-react";
import { LABELS } from "../../constants/labels";
import { formatPrice, hasPrice } from "../../lib/format";
import ProductImage from "../ui/ProductImage";

// Pure presentational card: actions are passed in by the page.
function ProductCard({ product, isAdmin, onOrder, onDelete, deleting = false, priority = false }) {
  const detailsPath = `/product/${product.id}`;

  return (
    <article className="card bg-base-100 shadow-md hover:shadow-xl transition-shadow duration-300 border border-base-300/60 overflow-hidden group h-full">
      <Link to={detailsPath} className="block" aria-label={`${LABELS.viewDetails}: ${product.name}`}>
        <figure className="relative aspect-square w-full bg-base-200 overflow-hidden">
          <ProductImage
            src={product.image}
            alt={product.name}
            priority={priority}
            width={480}
            className="p-3 group-hover:scale-105 transition-transform duration-500"
          />
          {product.images?.length > 1 && (
            <span className="badge badge-neutral badge-sm absolute bottom-2 right-2 opacity-80">
              +{product.images.length - 1}
            </span>
          )}
        </figure>
      </Link>

      <div className="card-body p-3 sm:p-4 gap-2">
        <Link to={detailsPath} className="hover:text-primary transition-colors">
          <h2 className="font-semibold text-sm sm:text-base leading-snug line-clamp-2 min-h-[2.5rem]">
            {product.name}
          </h2>
        </Link>
        <p className={`font-bold ${hasPrice(product.price) ? "text-primary text-lg" : "text-base-content/60 text-sm"}`}>
          {formatPrice(product.price)}
        </p>

        <div className="card-actions mt-auto pt-1">
          {isAdmin ? (
            <div className="flex w-full gap-2">
              <Link to={detailsPath} className="btn btn-sm btn-outline flex-1 gap-1">
                <EditIcon className="size-4" />
                {LABELS.edit}
              </Link>
              <button
                type="button"
                className="btn btn-sm btn-error btn-outline"
                onClick={() => onDelete(product)}
                disabled={deleting}
                aria-label={`${LABELS.deleteProduct}: ${product.name}`}
              >
                <Trash2Icon className="size-4" />
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-sm btn-primary w-full gap-2" onClick={() => onOrder(product)}>
              <ShoppingCartIcon className="size-4" />
              {LABELS.order}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default memo(ProductCard);
