import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../services/api";

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.errors) {
    return Object.values(error.response.data.errors).flat().join(" ");
  }

  return fallback;
};

export const fetchNotifications = createAsyncThunk(
  "notification/fetchNotifications",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/notifications");
      return {
        notifications: Array.isArray(data?.notifications) ? data.notifications : [],
        unreadCount: Number(data?.unread_count ?? 0),
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load notifications."));
    }
  }
);

export const markNotificationAsRead = createAsyncThunk(
  "notification/markNotificationAsRead",
  async (notificationId, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/notifications/${notificationId}/read`);
      return {
        notification: data?.notification ?? null,
        unreadCount: Number(data?.unread_count ?? 0),
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to mark notification as read."));
    }
  }
);

export const markAllNotificationsAsRead = createAsyncThunk(
  "notification/markAllNotificationsAsRead",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.patch("/notifications/read-all");
      return {
        unreadCount: Number(data?.unread_count ?? 0),
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to mark all notifications as read."));
    }
  }
);

export const deleteNotification = createAsyncThunk(
  "notification/deleteNotification",
  async (notificationId, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/notifications/${notificationId}`);
      return {
        notificationId: String(data?.notification_id ?? notificationId),
        unreadCount: Number(data?.unread_count ?? 0),
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete notification."));
    }
  }
);

export const deleteAllNotifications = createAsyncThunk(
  "notification/deleteAllNotifications",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.delete("/notifications");
      return {
        unreadCount: Number(data?.unread_count ?? 0),
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete all notifications."));
    }
  }
);

const initialState = {
  loading: false,
  error: null,
  notifications: [],
  unreadCount: 0,
  markingId: null,
  markingAll: false,
  deletingId: null,
  deletingAll: false,
};

const notificationSlice = createSlice({
  name: "notification",
  initialState,
  reducers: {
    clearNotificationError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.notifications = Array.isArray(action.payload.notifications) ? action.payload.notifications : [];
        state.unreadCount = Number(action.payload.unreadCount ?? 0);
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load notifications.";
      })
      .addCase(markNotificationAsRead.pending, (state, action) => {
        state.markingId = String(action.meta.arg ?? "");
      })
      .addCase(markNotificationAsRead.fulfilled, (state, action) => {
        state.markingId = null;
        const updated = action.payload.notification;
        if (updated?.id) {
          const updatedId = String(updated.id);
          state.notifications = (Array.isArray(state.notifications) ? state.notifications : []).map((item) =>
            String(item?.id ?? "") === updatedId ? { ...item, ...updated } : item
          );
        }
        state.unreadCount = Number(action.payload.unreadCount ?? 0);
      })
      .addCase(markNotificationAsRead.rejected, (state, action) => {
        state.markingId = null;
        state.error = action.payload || "Failed to mark notification as read.";
      })
      .addCase(markAllNotificationsAsRead.pending, (state) => {
        state.markingAll = true;
      })
      .addCase(markAllNotificationsAsRead.fulfilled, (state, action) => {
        state.markingAll = false;
        const nowIso = new Date().toISOString();
        state.notifications = (Array.isArray(state.notifications) ? state.notifications : []).map((item) =>
          item?.read_at ? item : { ...item, read_at: nowIso }
        );
        state.unreadCount = Number(action.payload.unreadCount ?? 0);
      })
      .addCase(markAllNotificationsAsRead.rejected, (state, action) => {
        state.markingAll = false;
        state.error = action.payload || "Failed to mark all notifications as read.";
      })
      .addCase(deleteNotification.pending, (state, action) => {
        state.deletingId = String(action.meta.arg ?? "");
      })
      .addCase(deleteNotification.fulfilled, (state, action) => {
        state.deletingId = null;
        const deletedId = String(action.payload.notificationId ?? "");
        state.notifications = (Array.isArray(state.notifications) ? state.notifications : []).filter(
          (item) => String(item?.id ?? "") !== deletedId
        );
        state.unreadCount = Number(action.payload.unreadCount ?? 0);
      })
      .addCase(deleteNotification.rejected, (state, action) => {
        state.deletingId = null;
        state.error = action.payload || "Failed to delete notification.";
      })
      .addCase(deleteAllNotifications.pending, (state) => {
        state.deletingAll = true;
      })
      .addCase(deleteAllNotifications.fulfilled, (state, action) => {
        state.deletingAll = false;
        state.notifications = [];
        state.unreadCount = Number(action.payload.unreadCount ?? 0);
      })
      .addCase(deleteAllNotifications.rejected, (state, action) => {
        state.deletingAll = false;
        state.error = action.payload || "Failed to delete all notifications.";
      });
  },
});

export const { clearNotificationError } = notificationSlice.actions;

export default notificationSlice.reducer;
