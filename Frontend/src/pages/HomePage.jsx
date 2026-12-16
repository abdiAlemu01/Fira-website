import { lazy, Suspense, useCallback, useState } from "react";
import { PackageIcon, PlusCircleIcon, SearchIcon, XIcon } from "lucide-react";
import { getErrorMessage } from "../api/client";
import ProductCard from "../components/products/ProductCard";
import { EmptyState, ErrorState } from "../components/ui/StateViews";
import { LABELS } from "../constants/labels";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useDeleteProduct, useProductList } from "../hooks/useProducts";
import { selectIsAdmin, useAuthStore } from "../store/useAuthStore";
import { useUiStore } from "../store/useUiStore";

// Admin-only: keep the product form out of the bundle every shopper downloads.
const AddProductModal = lazy(() => import("../components/products/AddProductModal"));

const SORT_OPTIONS = [
  { value: "newest", label: LABELS.sortNewest },
  { value: "price-low", label: LABELS.sortPriceLow },
  { value: "price-high", label: LABELS.sortPriceHigh },
  { value: "name", label: LABELS.sortName },
];

function ProductSkeleton() {
  return (
    <div className="card bg-base-100 shadow border border-base-300/50 overflow-hidden animate-pulse">
      <div className="aspect-square w-full bg-base-300" />
      <div className="card-body p-4 space-y-3">
        <div className="h-4 bg-base-300 rounded w-4/5" />
        <div className="h-4 bg-base-300 rounded w-2/5" />
        <div className="h-8 bg-base-300 rounded w-full" />
      </div>
    </div>
  );
}

function HomePage() {
  const isAdmin = useAuthStore(selectIsAdmin);
  const isSignedIn = useAuthStore((s) => Boolean(s.user));
  const requestOrder = useUiStore((s) => s.requestOrder);
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState("newest");
  const [addOpen, setAddOpen] = useState(false);
  const search = useDebouncedValue(searchInput.trim(), 350);

  const productsQuery = useProductList({ search, sort });
  const deleteProduct = useDeleteProduct();
  const products = productsQuery.data?.products || [];
  const total = productsQuery.data?.total ?? 0;
  const showSkeleton = productsQuery.isPending;

  const handleOrder = useCallback((product) => requestOrder(product, isSignedIn), [requestOrder, isSignedIn]);
  const { mutate: removeProduct } = deleteProduct;
  const handleDelete = useCallback(
    (product) => {
      if (window.confirm(LABELS.confirmDeleteProduct(product.name))) removeProduct(product.id);
    },
    [removeProduct]
  );

  return (
    <div className="flex-1">
      <section className="relative bg-base-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 grid md:grid-cols-2 gap-6 items-center">
          <div className="space-y-4 text-center md:text-left">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">{LABELS.heroTitle}</h1>
            <p className="text-base sm:text-lg text-base-content/70">{LABELS.heroSubtitle}</p>
            <a href="#products" className="btn btn-primary btn-lg">{LABELS.browseProducts}</a>
          </div>
          <picture>
            <source srcSet="/fiira.webp" type="image/webp" />
            <img
              src="/fiira.png"
              alt="Fira"
              width="1402"
              height="1122"
              fetchPriority="high"
              className="w-full max-h-[45vh] object-contain"
            />
          </picture>
        </div>
      </section>

      <main id="products" className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-2xl font-bold">{LABELS.productsTitle}</h2>
            {!showSkeleton && total > 0 && <p className="text-sm text-base-content/60">{LABELS.productCount(total)}</p>}
          </div>
          {isAdmin && (
            <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
              <PlusCircleIcon className="size-5" />
              {LABELS.addProduct}
            </button>
          )}
        </div>

        <div className="bg-base-100 rounded-box shadow p-3 mb-6 flex flex-col sm:flex-row gap-3">
          <label className="input input-bordered flex items-center gap-2 flex-1">
            <SearchIcon className="size-4 opacity-60" />
            <input
              type="search"
              className="grow"
              placeholder={LABELS.searchPlaceholder}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label={LABELS.searchPlaceholder}
            />
            {searchInput && (
              <button type="button" className="btn btn-ghost btn-xs btn-circle" onClick={() => setSearchInput("")} aria-label={LABELS.clearSearch}>
                <XIcon className="size-4" />
              </button>
            )}
          </label>
          <select
            className="select select-bordered sm:w-56"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label={LABELS.sortLabel}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>

        {productsQuery.isError && (
          <ErrorState
            className="mb-6"
            title={LABELS.productsError}
            message={getErrorMessage(productsQuery.error)}
            onRetry={() => productsQuery.refetch()}
            retrying={productsQuery.isFetching}
          />
        )}

        {showSkeleton ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6" aria-busy="true">
            {Array.from({ length: 8 }).map((_, index) => <ProductSkeleton key={index} />)}
          </div>
        ) : products.length === 0 && !productsQuery.isError ? (
          <EmptyState
            icon={PackageIcon}
            title={search ? LABELS.noResults : LABELS.noProductsYet}
            description={search ? LABELS.noResultsHint(search) : isAdmin ? LABELS.noProductsYetAdmin : LABELS.noProductsYetCustomer}
            action={search && <button type="button" className="btn btn-sm btn-outline" onClick={() => setSearchInput("")}>{LABELS.clearSearch}</button>}
          />
        ) : (
          <>
            <div
              className={`grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 transition-opacity ${
                productsQuery.isPlaceholderData ? "opacity-60" : ""
              }`}
            >
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isAdmin={isAdmin}
                  priority={index < 4}
                  onOrder={handleOrder}
                  onDelete={handleDelete}
                  deleting={deleteProduct.isPending && deleteProduct.variables === product.id}
                />
              ))}
            </div>
            {productsQuery.hasNextPage && (
              <div className="flex justify-center mt-8">
                <button
                  type="button"
                  className="btn btn-outline btn-wide"
                  onClick={() => productsQuery.fetchNextPage()}
                  disabled={productsQuery.isFetchingNextPage}
                >
                  {productsQuery.isFetchingNextPage && <span className="loading loading-spinner loading-sm" />}
                  {LABELS.loadMore}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {isAdmin && addOpen && (
        <Suspense fallback={null}>
          <AddProductModal open={addOpen} onClose={() => setAddOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

export default HomePage;
