import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../services/api";

const initialState = {
  Owner: null,
  AllOwners: [],
  // Backward-compat key in case any component still reads AllSalon.
  AllSalon: [],
  Token: null,
  loading: false,
  error: null,
};


// Get all owner profiles.
export const AllOwnerProfiles = createAsyncThunk("owners/fetchAll", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get("/user/owners", {
      params: { visibility: "public" },
    });
    return res.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || "Failed to fetch owners.");
  }
});

const SliceProfile = createSlice({
  name: "owners",
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(AllOwnerProfiles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(AllOwnerProfiles.fulfilled, (state, action) => {
        state.loading = false;
        const owners = Array.isArray(action.payload?.owners)
          ? action.payload.owners
          : Array.isArray(action.payload)
            ? action.payload
            : [];

        state.AllOwners = owners;
        state.AllSalon = owners;
      })
      .addCase(AllOwnerProfiles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default SliceProfile.reducer;
