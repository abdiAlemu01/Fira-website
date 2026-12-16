import { createNotification, notifyAdmins, notifySafely } from "../lib/notificationHelper.js";
import { badRequest, forbidden, notFound, sendSuccess } from "../lib/http.js";
import { parseId, parseOptionalId, requireText } from "../lib/validation.js";
import {
  canAccessConversation,
  findConversation,
  findCustomer,
  getConversationSummaryForCustomer,
  getOrCreateConversation,
  insertMessage,
  isOrderOfCustomer,
  listConversationsForAdmin,
  listMessages,
  markConversationRead,
} from "../services/chatService.js";

const loadAuthorizedConversation = async (req) => {
  const conversation = await findConversation(parseId(req.params.id, "conversation id"));
  if (!conversation) throw notFound("Conversation not found");
  if (!canAccessConversation(req.currentUser, conversation)) throw forbidden();
  return conversation;
};

export const openConversation = async (req, res) => {
  const user = req.currentUser;

  if (user.role === "customer") {
    const requestedId = parseOptionalId(req.body.customerId, "customer");
    if (requestedId && requestedId !== user.id) throw forbidden();
    return sendSuccess(res, await getOrCreateConversation(user.id));
  }

  const customerId = parseOptionalId(req.body.customerId, "customer");
  if (!customerId) throw badRequest("Customer is required");

  const customer = await findCustomer(customerId);
  if (!customer) throw notFound("Customer not found");

  const conversation = await getOrCreateConversation(customerId);
  sendSuccess(res, {
    ...conversation,
    customer_name: customer.full_name,
    customer_phone: customer.phone_number,
  });
};

export const getConversations = async (req, res) => {
  const user = req.currentUser;
  if (user.role === "admin") {
    return sendSuccess(res, await listConversationsForAdmin(user.id));
  }
  const conversation = await getConversationSummaryForCustomer(user.id);
  sendSuccess(res, conversation ? [conversation] : []);
};

export const getMessages = async (req, res) => {
  const conversation = await loadAuthorizedConversation(req);
  const messages = await listMessages(conversation.id);

  // Opening the thread marks the other side's messages as read.
  if (messages.some((m) => m.sender_id !== req.currentUser.id && !m.read_at)) {
    await markConversationRead(conversation.id, req.currentUser.id);
  }

  sendSuccess(res, messages);
};

export const sendMessage = async (req, res) => {
  const user = req.currentUser;
  const conversation = await loadAuthorizedConversation(req);
  const body = requireText(req.body.body, "Message", { max: 2000 });

  let orderId = parseOptionalId(req.body.orderId, "order");
  if (orderId && !(await isOrderOfCustomer(orderId, conversation.customer_id))) {
    orderId = null;
  }

  const message = await insertMessage({
    conversationId: conversation.id,
    senderId: user.id,
    body,
    orderId,
  });

  const notification = {
    type: "new_message",
    title: `Ergaa haaraa: ${user.full_name}`,
    body: body.slice(0, 120),
    orderId,
  };

  await notifySafely(() =>
    user.role === "admin"
      ? createNotification({ ...notification, userId: conversation.customer_id })
      : notifyAdmins(notification)
  );

  sendSuccess(
    res,
    { ...message, sender_name: user.full_name, sender_role: user.role },
    { status: 201 }
  );
};
