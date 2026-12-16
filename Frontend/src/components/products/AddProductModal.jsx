import { LABELS } from "../../constants/labels";
import { useCreateProduct } from "../../hooks/useProducts";
import Modal from "../ui/Modal";
import ProductForm from "./ProductForm";

function AddProductModal({ open, onClose }) {
  const createProduct = useCreateProduct();

  const handleSubmit = async (fields, onProgress) => {
    await createProduct.mutateAsync({ fields, onProgress });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={LABELS.addProduct} size="max-w-2xl" closeDisabled={createProduct.isPending}>
      <p className="text-sm text-base-content/70 -mt-2 mb-4">{LABELS.addProductSubtitle}</p>
      <ProductForm
        onSubmit={handleSubmit}
        onCancel={onClose}
        submitLabel={LABELS.addProduct}
        submitting={createProduct.isPending}
      />
    </Modal>
  );
}

export default AddProductModal;
