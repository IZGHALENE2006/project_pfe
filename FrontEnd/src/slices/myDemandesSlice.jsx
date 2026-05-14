import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../services/api";

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.errors) {
    return Object.values(error.response.data.errors).flat().join(" ");
  }

  return fallback;
};

export const fetchMyDemandes = createAsyncThunk(
  "myDemandes/fetchMyDemandes",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/offers/demandes/my");
      return Array.isArray(data?.demandes) ? data.demandes : [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load your applications."));
    }
  }
);

const initialState = {
  items: [],
  loading: false,
  error: null,
};

const myDemandesSlice = createSlice({
  name: "myDemandes",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyDemandes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyDemandes.fulfilled, (state, action) => {
        state.loading = false;
        state.items = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchMyDemandes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load your applications.";
      });
  },
});

export default myDemandesSlice.reducer;
