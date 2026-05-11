import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../services/api";

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.errors) {
    return Object.values(error.response.data.errors).flat().join(" ");
  }

  return fallback;
};

const upsertReview = (list, review) => {
  const normalized = Array.isArray(list) ? list : [];
  if (!review || typeof review !== "object") return normalized;

  const reviewId = String(review.id ?? "");
  if (!reviewId) return normalized;

  const next = normalized.filter((item) => String(item?.id ?? "") !== reviewId);
  return [review, ...next];
};

const toValidId = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const fetchSalonReviews = createAsyncThunk(
  "review/fetchSalonReviews",
  async ({ salonId }, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/salons/${salonId}/reviews`);
      return {
        targetType: "salon",
        targetId: Number(salonId),
        reviews: Array.isArray(data?.reviews) ? data.reviews : [],
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load salon reviews."));
    }
  }
);

export const fetchFreelancerReviews = createAsyncThunk(
  "review/fetchFreelancerReviews",
  async ({ freelancerId }, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/freelancers/${freelancerId}/reviews`);
      return {
        targetType: "freelancer",
        targetId: Number(freelancerId),
        reviews: Array.isArray(data?.reviews) ? data.reviews : [],
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load freelancer reviews."));
    }
  }
);

export const createSalonReview = createAsyncThunk(
  "review/createSalonReview",
  async ({ salonId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/salons/${salonId}/reviews`, payload);
      return {
        targetType: "salon",
        targetId: Number(salonId),
        review: data?.review ?? null,
        message: data?.message ?? "Review added successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to add review."));
    }
  }
);

export const createFreelancerReview = createAsyncThunk(
  "review/createFreelancerReview",
  async ({ freelancerId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/freelancers/${freelancerId}/reviews`, payload);
      return {
        targetType: "freelancer",
        targetId: Number(freelancerId),
        review: data?.review ?? null,
        message: data?.message ?? "Review added successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to add review."));
    }
  }
);

const initialState = {
  reviews: [],
  loading: false,
  creating: false,
  error: null,
  successMessage: null,
  targetType: null,
  targetId: null,
};

const reviewSlice = createSlice({
  name: "review",
  initialState,
  reducers: {
    clearReviewFeedback(state) {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSalonReviews.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.targetType = "salon";
        state.targetId = toValidId(action?.meta?.arg?.salonId);
        state.reviews = [];
      })
      .addCase(fetchSalonReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.targetType = action.payload.targetType;
        state.targetId = action.payload.targetId;
        state.reviews = Array.isArray(action.payload.reviews) ? action.payload.reviews : [];
      })
      .addCase(fetchSalonReviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load salon reviews.";
      })
      .addCase(fetchFreelancerReviews.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.targetType = "freelancer";
        state.targetId = toValidId(action?.meta?.arg?.freelancerId);
        state.reviews = [];
      })
      .addCase(fetchFreelancerReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.targetType = action.payload.targetType;
        state.targetId = action.payload.targetId;
        state.reviews = Array.isArray(action.payload.reviews) ? action.payload.reviews : [];
      })
      .addCase(fetchFreelancerReviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load freelancer reviews.";
      })
      .addCase(createSalonReview.pending, (state) => {
        state.creating = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createSalonReview.fulfilled, (state, action) => {
        state.creating = false;
        const isSameTarget =
          state.targetType === action.payload.targetType &&
          Number(state.targetId) === Number(action.payload.targetId);
        state.targetType = action.payload.targetType;
        state.targetId = action.payload.targetId;
        state.reviews = isSameTarget
          ? upsertReview(state.reviews, action.payload.review)
          : action.payload.review
            ? [action.payload.review]
            : [];
        state.successMessage = action.payload.message;
      })
      .addCase(createSalonReview.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload || "Failed to add review.";
      })
      .addCase(createFreelancerReview.pending, (state) => {
        state.creating = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createFreelancerReview.fulfilled, (state, action) => {
        state.creating = false;
        const isSameTarget =
          state.targetType === action.payload.targetType &&
          Number(state.targetId) === Number(action.payload.targetId);
        state.targetType = action.payload.targetType;
        state.targetId = action.payload.targetId;
        state.reviews = isSameTarget
          ? upsertReview(state.reviews, action.payload.review)
          : action.payload.review
            ? [action.payload.review]
            : [];
        state.successMessage = action.payload.message;
      })
      .addCase(createFreelancerReview.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload || "Failed to add review.";
      });
  },
});

export const { clearReviewFeedback } = reviewSlice.actions;

export default reviewSlice.reducer;
