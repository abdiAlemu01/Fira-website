import { createNotification, notifyAdmins, notifySafely } from "../lib/notificationHelper.js";
import { badRequest, conflict, forbidden, notFound, sendSuccess } from "../lib/http.js";
import { parseId, parseOptionalId, parseQuantity, requireText } from "../lib/validation.js";
import {
  deleteOrderRow,
  findOrder,
  findProductForOrder,
  insertCatalogOrder,
  insertCustomOrder,
  listOrdersForAdmin,
  listOrdersForCustomer,
  ORDER_STATUSES,
  reviewOrder,
} from "../services/orderService.js";

export const createOrder = async (req, res) => {
  const customer = req.currentUser;
  const quantity = parseQuantity(req.body.quantity);
  const productId = parseOptionalId(req.body.productId, "product");
  const customProductName = productId
    ? null
    : requireText(req.body.customProductName, "Product or service name", { max: 255 });

  let order;
  if (productId) {
    const product = await findProductForOrder(productId);
    if (!product) throw notFound("This product is no longer available");
    order = await insertCatalogOrder({ customerId: customer.id, product, quantity });
  } else {
    order = await insertCustomOrder({ customerId: customer.id, customProductName, quantity });
  }
  if (!order) {
    throw conflict("You just placed this order. Check “My orders” to see it.");
  }

  await notifySafely(() =>
    notifyAdmins({
      type: "order_placed",
      title: order.is_custom ? "Ajaja addaa haaraa" : "Ajaja haaraa argame",
      body: `${customer.full_name} "${order.product_name}" ajaje (Baay'ina: ${quantity})`,
      orderId: order.id,
    })
  );

  sendSuccess(res, order, { status: 201 });
};

export const getOrders = async (req, res) => {
  if (req.currentUser.role === "admin") {
    const status = ORDER_STATUSES.includes(req.query.status) ? req.query.status : null;
    return sendSuccess(res, await listOrdersForAdmin({ status }));
  }
  sendSuccess(res, await listOrdersForCustomer(req.currentUser.id));
};

export const updateOrderStatus = async (req, res) => {
  const id = parseId(req.params.id, "order id");
  const { status } = req.body;

  if (!["Accepted", "Rejected"].includes(status)) {
    throw badRequest("Status must be Accepted or Rejected");
  }

  const rejectionReason =
    status === "Rejected"
      ? requireText(req.body.rejectionReason, "Rejection reason", { max: 1000 })
      : null;

  const updated = await reviewOrder({ id, status, rejectionReason, reviewerId: req.currentUser.id });

  if (!updated) {
    const existing = await findOrder(id);
    if (!existing) throw notFound("Order not found");
    throw conflict(`This order was already ${existing.status.toLowerCase()}`);
  }

  const isAccepted = status === "Accepted";
  await notifySafely(() =>
    createNotification({
      userId: updated.customer_id,
      type: isAccepted ? "order_accepted" : "order_rejected",
      title: isAccepted ? "Ajajni kee fudhatameera" : "Ajajni kee didameera",
      body: isAccepted
        ? `"${updated.product_name}" ajajni kee fudhatameera.`
        : `"${updated.product_name}" ajajni kee didameera: ${rejectionReason}`,
      orderId: id,
    })
  );

  sendSuccess(res, updated);
};

export const deleteOrder = async (req, res) => {
  const id = parseId(req.params.id, "order id");
  const order = await findOrder(id);
  if (!order) throw notFound("Order not found");

  if (req.currentUser.role === "customer") {
    if (order.customer_id !== req.currentUser.id) {
      throw forbidden("You can only cancel your own orders");
    }
    if (order.status !== "Placed") {
      throw conflict("This order has already been reviewed and can no longer be cancelled");
    }
  }

  await deleteOrderRow(id);
  sendSuccess(res, { id });
};
