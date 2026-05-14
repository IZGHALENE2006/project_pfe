import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../services/api";

const initialState = {
  freelancer: null,
  AllFreelancers: [],
  loading: false,
  error: null,
};

export const AllFreelancerProfiles = createAsyncThunk(
  "freelancers/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get("/user/freelancers", {
        params: { visibility: "public" },
      });
      return res.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "Failed to fetch freelancers.");
    }
  }
);

const freelancerSlice = createSlice({
  name: "freelancers",
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(AllFreelancerProfiles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(AllFreelancerProfiles.fulfilled, (state, action) => {
        state.loading = false;
        const freelancers = Array.isArray(action.payload?.freelancers)
          ? action.payload.freelancers
          : Array.isArray(action.payload)
            ? action.payload
            : [];

        state.AllFreelancers = freelancers;
      })
      .addCase(AllFreelancerProfiles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default freelancerSlice.reducer;
