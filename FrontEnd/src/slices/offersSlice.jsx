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
  offerDetails: null,
  offerDetailsLoading: false,
  offerDetailsError: null,
  offerDetailsId: null,
  creating: false,
  updating: false,
  deleting: false,
  createError: null,
  updateError: null,
  deleteError: null,
  createMessage: null,
  updateMessage: null,
  deleteMessage: null,
  updatingDemande: false,
  updatingDemandeId: null,
  updatingDemandeError: null,
  updateDemandeMessage: null,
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

export const fetchOwnerOfferDetails = createAsyncThunk(
  'offers/fetchOwnerOfferDetails',
  async ({ offerId }, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/owner/offers/${offerId}`);
      return {
        offerId: String(offerId),
        offer: data?.offer ?? null,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to load offer details.'));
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

export const updateOwnerDemandeStatus = createAsyncThunk(
  'offers/updateOwnerDemandeStatus',
  async ({ offerId, demandeId, status }, { rejectWithValue }) => {
    try {
      const payload = {
        status: String(status ?? '').trim().toLowerCase(),
      };
      const { data } = await api.patch(`/owner/offers/${offerId}/demandes/${demandeId}/status`, payload);

      return {
        offerId: String(offerId ?? ''),
        demandeId: String(demandeId ?? ''),
        status: payload.status,
        offer: data?.offer ?? null,
        demande: data?.demande ?? null,
        message: data?.message ?? 'Application status updated successfully.',
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update application status.'));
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
    clearOfferDetails(state) {
      state.offerDetails = null;
      state.offerDetailsLoading = false;
      state.offerDetailsError = null;
      state.offerDetailsId = null;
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
      .addCase(fetchOwnerOfferDetails.pending, (state, action) => {
        state.offerDetailsLoading = true;
        state.offerDetailsError = null;
        state.offerDetailsId = String(action.meta.arg?.offerId ?? '');
      })
      .addCase(fetchOwnerOfferDetails.fulfilled, (state, action) => {
        state.offerDetailsLoading = false;
        state.offerDetailsError = null;
        state.offerDetails = action.payload.offer ?? null;
        state.offerDetailsId = String(action.payload.offer?.id ?? action.payload.offerId ?? '');

        const updatedOfferId = String(action.payload.offer?.id ?? '');
        if (!updatedOfferId || !action.payload.offer) return;

        state.items = state.items.map((offer) =>
          String(offer?.id) === updatedOfferId ? { ...offer, ...(action.payload.offer ?? {}) } : offer
        );
      })
      .addCase(fetchOwnerOfferDetails.rejected, (state, action) => {
        state.offerDetailsLoading = false;
        state.offerDetailsError = action.payload || 'Failed to load offer details.';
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
      })
      .addCase(updateOwnerDemandeStatus.pending, (state, action) => {
        state.updatingDemande = true;
        state.updatingDemandeId = String(action.meta.arg?.demandeId ?? '');
        state.updatingDemandeError = null;
        state.updateDemandeMessage = null;
      })
      .addCase(updateOwnerDemandeStatus.fulfilled, (state, action) => {
        state.updatingDemande = false;
        state.updatingDemandeId = null;
        state.updatingDemandeError = null;
        state.updateDemandeMessage = action.payload.message;

        const updatedOffer = action.payload.offer;
        const updatedOfferId = String(updatedOffer?.id ?? action.payload.offerId ?? '');

        if (updatedOffer && updatedOfferId) {
          state.items = state.items.map((offer) =>
            String(offer?.id ?? '') === updatedOfferId ? { ...offer, ...updatedOffer } : offer
          );

          if (String(state.offerDetails?.id ?? '') === updatedOfferId) {
            state.offerDetails = { ...(state.offerDetails ?? {}), ...updatedOffer };
          }

          state.offerDetailsId = updatedOfferId;
          return;
        }

        const fallbackOfferId = String(action.payload.offerId ?? '');
        const fallbackDemandeId = String(action.payload.demande?.id ?? action.payload.demandeId ?? '');
        const fallbackStatus = String(action.payload.demande?.status ?? action.payload.status ?? '')
          .trim()
          .toLowerCase();

        if (
          fallbackOfferId &&
          String(state.offerDetails?.id ?? '') === fallbackOfferId &&
          fallbackDemandeId &&
          Array.isArray(state.offerDetails?.demandes)
        ) {
          state.offerDetails = {
            ...state.offerDetails,
            demandes: state.offerDetails.demandes.map((demande) =>
              String(demande?.id ?? '') === fallbackDemandeId
                ? { ...demande, status: fallbackStatus || demande?.status }
                : demande
            ),
          };
        }
      })
      .addCase(updateOwnerDemandeStatus.rejected, (state, action) => {
        state.updatingDemande = false;
        state.updatingDemandeId = null;
        state.updatingDemandeError = action.payload || 'Failed to update application status.';
        state.updateDemandeMessage = null;
      });
  },
});

export const { clearOffersFeedback, clearOfferDetails } = offersSlice.actions;

export default offersSlice.reducer;
