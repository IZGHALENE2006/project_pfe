import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../services/api';

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.errors) {
    return Object.values(error.response.data.errors).flat().join(' ');
  }
  return fallback;
};

const initialState = {
  items: [],
  loading: false,
  error: null,
  creating: false,
  updating: false,
  deleting: false,
  createError: null,
  updateError: null,
  deleteError: null,
  createMessage: null,
  updateMessage: null,
  deleteMessage: null,
};

export const fetchOwnerOffers = createAsyncThunk(
  'offers/fetchOwnerOffers',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/owner/offers');
      return {
        offers: Array.isArray(data?.offers) ? data.offers : [],
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load offers.'));
    }
  }
);

export const createOwnerOffer = createAsyncThunk(
  'offers/createOwnerOffer',
  async ({ payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/owner/offers', payload);
      return {
        offer: data?.offer ?? null,
        message: data?.message ?? 'Offer created successfully.',
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to create offer.'));
    }
  }
);

export const updateOwnerOffer = createAsyncThunk(
  'offers/updateOwnerOffer',
  async ({ offerId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/owner/offers/${offerId}`, payload);
      return {
        offerId: String(offerId),
        offer: data?.offer ?? null,
        message: data?.message ?? 'Offer updated successfully.',
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update offer.'));
    }
  }
);

export const deleteOwnerOffer = createAsyncThunk(
  'offers/deleteOwnerOffer',
  async ({ offerId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/owner/offers/${offerId}`);
      return {
        offerId: String(offerId),
        message: data?.message ?? 'Offer deleted successfully.',
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to delete offer.'));
    }
  }
);

const offersSlice = createSlice({
  name: 'offers',
  initialState,
  reducers: {
    clearOffersFeedback(state) {
      state.createError = null;
      state.updateError = null;
      state.deleteError = null;
      state.createMessage = null;
      state.updateMessage = null;
      state.deleteMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOwnerOffers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOwnerOffers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.offers;
      })
      .addCase(fetchOwnerOffers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to load offers.';
      })
      .addCase(createOwnerOffer.pending, (state) => {
        state.creating = true;
        state.createError = null;
        state.createMessage = null;
      })
      .addCase(createOwnerOffer.fulfilled, (state, action) => {
        state.creating = false;
        state.createMessage = action.payload.message;
        const createdOffer = action.payload.offer;
        if (!createdOffer) return;

        state.items = [
          createdOffer,
          ...state.items.filter((offer) => String(offer?.id) !== String(createdOffer?.id)),
        ];
      })
      .addCase(createOwnerOffer.rejected, (state, action) => {
        state.creating = false;
        state.createError = action.payload || 'Failed to create offer.';
      })
      .addCase(updateOwnerOffer.pending, (state) => {
        state.updating = true;
        state.updateError = null;
        state.updateMessage = null;
      })
      .addCase(updateOwnerOffer.fulfilled, (state, action) => {
        state.updating = false;
        state.updateMessage = action.payload.message;
        const updatedOfferId = String(action.payload.offer?.id ?? action.payload.offerId ?? '');
        if (!updatedOfferId) return;

        state.items = state.items.map((offer) =>
          String(offer?.id) === updatedOfferId ? { ...offer, ...(action.payload.offer ?? {}) } : offer
        );
      })
      .addCase(updateOwnerOffer.rejected, (state, action) => {
        state.updating = false;
        state.updateError = action.payload || 'Failed to update offer.';
      })
      .addCase(deleteOwnerOffer.pending, (state) => {
        state.deleting = true;
        state.deleteError = null;
        state.deleteMessage = null;
      })
      .addCase(deleteOwnerOffer.fulfilled, (state, action) => {
        state.deleting = false;
        state.deleteMessage = action.payload.message;
        const deletedOfferId = String(action.payload.offerId ?? '');
        state.items = state.items.filter((offer) => String(offer?.id) !== deletedOfferId);
      })
      .addCase(deleteOwnerOffer.rejected, (state, action) => {
        state.deleting = false;
        state.deleteError = action.payload || 'Failed to delete offer.';
      });
  },
});

export const { clearOffersFeedback } = offersSlice.actions;

export default offersSlice.reducer;
