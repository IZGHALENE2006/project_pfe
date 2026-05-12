import { isFulfilled, isRejected } from "@reduxjs/toolkit";
import { toast } from "react-toastify";

const SUCCESS_KEYWORDS = [
  "create",
  "update",
  "delete",
  "add",
  "submit",
  "register",
  "login",
  "logout",
  "reserve",
  "reservation",
  "resend",
];

const SILENT_SUCCESS_TYPES = new Set([
  "auth/getAuthUser/fulfilled",
  "owners/fetchAll/fulfilled",
  "freelancers/fetchAll/fulfilled",
  "salon/fetchOwnerSalons/fulfilled",
  "offers/fetchOwnerOffers/fulfilled",
  "reservation/fetchMyReservations/fulfilled",
  "notification/fetchNotifications/fulfilled",
  "notification/markNotificationAsRead/fulfilled",
  "notification/markAllNotificationsAsRead/fulfilled",
  "notification/deleteNotification/fulfilled",
  "notification/deleteAllNotifications/fulfilled",
]);

const shouldSkipByMeta = (action) => {
  const arg = action?.meta?.arg;
  return Boolean(arg && typeof arg === "object" && arg.skipToast);
};

const extractMessage = (value) => {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (!value || typeof value !== "object") {
    return "";
  }

  if (typeof value.message === "string" && value.message.trim()) {
    return value.message.trim();
  }

  if (value.errors && typeof value.errors === "object") {
    const merged = Object.values(value.errors).flat().join(" ").trim();
    if (merged) return merged;
  }

  return "";
};

const isLikelySuccessOperation = (type) => {
  const normalized = String(type || "").toLowerCase();
  return SUCCESS_KEYWORDS.some((keyword) => normalized.includes(keyword));
};

const buildToastId = (prefix, actionType, message) => `${prefix}:${actionType}:${message}`;

export const toastMiddleware = () => (next) => (action) => {
  const result = next(action);

  if (!action || typeof action.type !== "string") {
    return result;
  }

  if (isFulfilled(action)) {
    if (SILENT_SUCCESS_TYPES.has(action.type) || shouldSkipByMeta(action)) {
      return result;
    }

    const explicitMessage = extractMessage(action.payload);
    const message =
      explicitMessage ||
      (isLikelySuccessOperation(action.type) ? "Operation completed successfully." : "");

    if (message) {
      toast.success(message, {
        toastId: buildToastId("success", action.type, message),
      });
    }
  }

  if (isRejected(action)) {
    if (shouldSkipByMeta(action) || action?.error?.name === "AbortError") {
      return result;
    }

    const message =
      extractMessage(action.payload) ||
      extractMessage(action.error?.message) ||
      "Something went wrong. Please try again.";

    toast.error(message, {
      toastId: buildToastId("error", action.type, message),
    });
  }

  return result;
};
