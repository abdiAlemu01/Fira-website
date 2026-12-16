import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, MessageCircleIcon, PackageXIcon, ShoppingCartIcon, Trash2Icon } from "lucide-react";
import { getErrorMessage } from "../api/client";
import ProductForm from "../components/products/ProductForm";
import ProductGallery from "../components/products/ProductGallery";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/StateViews";
import { LABELS } from "../constants/labels";
import { useDeleteProduct, useProduct, useUpdateProduct } from "../hooks/useProducts";
import { formatPrice, hasPrice } from "../lib/format";
import { useAuthStore } from "../store/useAuthStore";
import { useUiStore } from "../store/useUiStore";

function AdminProductEditor({ product }) {
  const navigate = useNavigate();
  const updateProduct = useUpdateProduct(product.id);
  const deleteProduct = useDeleteProduct();

  const handleDelete = () => {
    if (!window.confirm(LABELS.confirmDeleteProduct(product.name))) return;
    deleteProduct.mutate(product.id, { onSuccess: () => navigate("/") });
  };

  return (
    <div className="card bg-base-100 shadow-lg border border-base-300/60">
      <div className="card-body p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2 className="card-title text-xl">{LABELS.editProduct}</h2>
          <button type="button" onClick={handleDelete} className="btn btn-sm btn-error btn-outline" disabled={deleteProduct.isPending}>
            <Trash2Icon className="size-4" />
            {LABELS.deleteProduct}
          </button>
        </div>
        {/* key: reset the form when fresh server data arrives after saving */}
        <ProductForm
          key={`${product.id}-${product.image}-${product.images?.length}`}
          product={product}
          onSubmit={(fields, onProgress) => updateProduct.mutateAsync({ fields, onProgress })}
          submitLabel={LABELS.saveChanges}
          submitting={updateProduct.isPending}
        />
      </div>
    </div>
  );
}

function ProductPage() {
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const requestOrder = useUiStore((s) => s.requestOrder);
  const productQuery = useProduct(id);
  const product = productQuery.data;
  const isAdmin = user?.role === "admin";

  if (productQuery.isPending) return <LoadingState className="flex-1 min-h-[50vh]" />;

  if (productQuery.isError) {
    const missing = productQuery.error?.response?.status === 404 || productQuery.error?.response?.status === 400;
    return (
      <div className="max-w-3xl w-full mx-auto px-4 py-12 flex-1">
        {missing ? (
          <EmptyState
            icon={PackageXIcon}
            title={LABELS.productNotFound}
            action={<Link to="/" className="btn btn-primary">{LABELS.backToProducts}</Link>}
          />
        ) : (
          <ErrorState message={getErrorMessage(productQuery.error)} onRetry={() => productQuery.refetch()} />
        )}
      </div>
    );
  }

  const images = product.images?.length ? product.images : [product.image].filter(Boolean);

  return (
    <div className="max-w-7xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8 flex-1">
      <Link to="/" className="btn btn-ghost btn-sm mb-4 gap-2">
        <ArrowLeftIcon className="size-4" />
        {LABELS.backToProducts}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-start">
        <ProductGallery images={images} name={product.name} />

        <div className="space-y-6">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{product.name}</h1>
            <p className={`font-bold ${hasPrice(product.price) ? "text-3xl text-primary" : "text-lg text-base-content/70"}`}>
              {formatPrice(product.price)}
            </p>
            {product.description && (
              <div>
                <h2 className="font-semibold mb-1">{LABELS.descriptionTitle}</h2>
                <p className="text-base-content/80 whitespace-pre-line leading-relaxed">{product.description}</p>
              </div>
            )}
          </div>

          {!isAdmin && (
            <div className="card bg-base-100 shadow border border-base-300/60">
              <div className="card-body p-4 sm:p-5 gap-3">
                <button type="button" className="btn btn-primary btn-lg w-full" onClick={() => requestOrder(product, Boolean(user))}>
                  <ShoppingCartIcon className="size-5" />
                  {LABELS.orderNow}
                </button>
                <Link to="/messages" className="btn btn-ghost w-full gap-2">
                  <MessageCircleIcon className="size-4" />
                  {LABELS.askAboutProduct}
                </Link>
              </div>
            </div>
          )}

          {isAdmin &&
            (productQuery.isPlaceholderData ? <LoadingState /> : <AdminProductEditor product={product} />)}
        </div>
      </div>
    </div>
  );
}

export default ProductPage;
