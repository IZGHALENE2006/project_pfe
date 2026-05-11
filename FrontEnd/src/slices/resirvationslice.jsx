import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../services/api";

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.errors) {
    return Object.values(error.response.data.errors).flat().join(" ");
  }

  return fallback;
};

export const createReservation = createAsyncThunk(
  "reservation/createReservation",
  async ({ salonId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/salons/${salonId}/reservations`, payload);

      return {
        reservation: data?.reservation ?? null,
        message: data?.message ?? "Reservation created successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create reservation."));
    }
  }
);

export const createFreelancerReservation = createAsyncThunk(
  "reservation/createFreelancerReservation",
  async ({ freelancerId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/freelancers/${freelancerId}/reservations`, payload);

      return {
        reservation: data?.reservation ?? null,
        message: data?.message ?? "Reservation created successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create reservation."));
    }
  }
);

export const fetchMyReservations = createAsyncThunk(
  "reservation/fetchMyReservations",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/reservations/my");
      return Array.isArray(data?.reservations) ? data.reservations : [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load reservations."));
    }
  }
);

export const updateReservationStatus = createAsyncThunk(
  "reservation/updateReservationStatus",
  async ({ reservationId, status }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/reservations/${reservationId}/status`, { status });
      return {
        reservation: data?.reservation ?? null,
        message: data?.message ?? "Reservation status updated successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update reservation status."));
    }
  }
);

const initialState = {
  creating: false,
  error: null,
  successMessage: null,
  reservation: null,
  listLoading: false,
  listError: null,
  reservations: [],
  updatingStatusId: null,
  statusUpdateError: null,
};

const reservationSlice = createSlice({
  name: "reservation",
  initialState,
  reducers: {
    clearReservationFeedback(state) {
      state.error = null;
      state.successMessage = null;
      state.statusUpdateError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createReservation.pending, (state) => {
        state.creating = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createReservation.fulfilled, (state, action) => {
        state.creating = false;
        state.reservation = action.payload.reservation;
        state.successMessage = action.payload.message;
      })
      .addCase(createReservation.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload || "Failed to create reservation.";
      })
      .addCase(createFreelancerReservation.pending, (state) => {
        state.creating = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createFreelancerReservation.fulfilled, (state, action) => {
        state.creating = false;
        state.reservation = action.payload.reservation;
        state.successMessage = action.payload.message;
      })
      .addCase(createFreelancerReservation.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload || "Failed to create reservation.";
      })
      .addCase(fetchMyReservations.pending, (state) => {
        state.listLoading = true;
        state.listError = null;
      })
      .addCase(fetchMyReservations.fulfilled, (state, action) => {
        state.listLoading = false;
        state.reservations = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchMyReservations.rejected, (state, action) => {
        state.listLoading = false;
        state.listError = action.payload || "Failed to load reservations.";
      })
      .addCase(updateReservationStatus.pending, (state, action) => {
        state.updatingStatusId = String(action.meta.arg?.reservationId ?? "");
        state.statusUpdateError = null;
      })
      .addCase(updateReservationStatus.fulfilled, (state, action) => {
        state.updatingStatusId = null;
        const updatedReservation = action.payload?.reservation;
        if (!updatedReservation) return;

        const updatedId = String(updatedReservation.id ?? "");
        state.reservations = (Array.isArray(state.reservations) ? state.reservations : []).map((item) =>
          String(item?.id ?? "") === updatedId ? { ...item, ...updatedReservation } : item
        );
      })
      .addCase(updateReservationStatus.rejected, (state, action) => {
        state.updatingStatusId = null;
        state.statusUpdateError = action.payload || "Failed to update reservation status.";
      });
  },
});

export const { clearReservationFeedback } = reservationSlice.actions;

export default reservationSlice.reducer;
