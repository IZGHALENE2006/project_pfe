import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../services/api";

const initialState = {
  owner: null,
  salons: [],
  selectedSalonId: null,
  loading: false,
  error: null,
  creating: false,
  createError: null,
  createMessage: null,
  saving: false,
  saveError: null,
  saveMessage: null,
  deleting: false,
  deleteError: null,
  deleteMessage: null,
  creatingService: false,
  updatingService: false,
  deletingService: false,
  serviceError: null,
  serviceMessage: null,
  creatingPack: false,
  updatingPack: false,
  deletingPack: false,
  packError: null,
  packMessage: null,
  uploadingGallery: false,
  deletingGallery: false,
  galleryError: null,
  galleryMessage: null,
};

const isOwnerMatch = (owner, user) => {
  if (!owner || !user) return false;

  const ownerId = String(owner?.id ?? "");
  const ownerUserId = String(owner?.user?.id ?? owner?.user_id ?? "");
  const sessionUserId = String(user?.id ?? "");
  const ownerEmail = String(owner?.user?.email ?? "").toLowerCase();
  const sessionEmail = String(user?.email ?? "").toLowerCase();

  return (
    (ownerId && ownerId === sessionUserId) ||
    (ownerUserId && ownerUserId === sessionUserId) ||
    (ownerEmail && sessionEmail && ownerEmail === sessionEmail)
  );
};

const normalizeOwnersPayload = (payload) => {
  if (Array.isArray(payload?.owners)) return payload.owners;
  if (Array.isArray(payload)) return payload;
  return [];
};

const getErrorMessage = (error, fallback) => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response?.data?.errors) {
    return Object.values(error.response.data.errors).flat().join(" ");
  }
  return fallback;
};

export const fetchOwnerSalons = createAsyncThunk(
  "salon/fetchOwnerSalons",
  async (_, { getState, rejectWithValue }) => {
    try {
      const user = getState()?.auth?.user;
      if (!user) {
        return { owner: null, salons: [] };
      }

      const { data } = await api.get("/user/owners");
      const owners = normalizeOwnersPayload(data);
      const owner = owners.find((item) => isOwnerMatch(item, user)) || null;

      return {
        owner,
        salons: Array.isArray(owner?.salons) ? owner.salons : [],
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to load owner salons."));
    }
  }
);

export const createSalon = createAsyncThunk(
  "salon/createSalon",
  async ({ payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/owner/salons", payload);

      return {
        salon: data?.salon ?? null,
        message: data?.message ?? "Salon created successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create salon."));
    }
  }
);

export const updateSalonGeneralInfo = createAsyncThunk(
  "salon/updateSalonGeneralInfo",
  async ({ salonId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/owner/salons/${salonId}/general-info`, payload);

      return {
        salonId: String(salonId),
        salon: data?.salon ?? null,
        message: data?.message ?? "Salon information updated successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update salon information."));
    }
  }
);

export const deleteSalon = createAsyncThunk(
  "salon/deleteSalon",
  async ({ salonId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/owner/salons/${salonId}`);

      return {
        salonId: String(salonId),
        message: data?.message ?? "Salon deleted successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete salon."));
    }
  }
);

export const createSalonService = createAsyncThunk(
  "salon/createSalonService",
  async ({ salonId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/owner/salons/${salonId}/services`, payload);

      return {
        salonId: String(salonId),
        service: data?.service ?? null,
        message: data?.message ?? "Service created successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create service."));
    }
  }
);

export const updateSalonService = createAsyncThunk(
  "salon/updateSalonService",
  async ({ salonId, serviceId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(
        `/owner/salons/${salonId}/services/${serviceId}`,
        payload
      );

      return {
        salonId: String(salonId),
        serviceId: String(serviceId),
        service: data?.service ?? null,
        message: data?.message ?? "Service updated successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update service."));
    }
  }
);

export const deleteSalonService = createAsyncThunk(
  "salon/deleteSalonService",
  async ({ salonId, serviceId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(
        `/owner/salons/${salonId}/services/${serviceId}`
      );

      return {
        salonId: String(salonId),
        serviceId: String(serviceId),
        message: data?.message ?? "Service deleted successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete service."));
    }
  }
);

export const createSalonPack = createAsyncThunk(
  "salon/createSalonPack",
  async ({ salonId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/owner/salons/${salonId}/packs`, payload);

      return {
        salonId: String(salonId),
        pack: data?.pack ?? null,
        message: data?.message ?? "Package created successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create package."));
    }
  }
);

export const updateSalonPack = createAsyncThunk(
  "salon/updateSalonPack",
  async ({ salonId, packId, payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(
        `/owner/salons/${salonId}/packs/${packId}`,
        payload
      );

      return {
        salonId: String(salonId),
        packId: String(packId),
        pack: data?.pack ?? null,
        message: data?.message ?? "Package updated successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update package."));
    }
  }
);

export const deleteSalonPack = createAsyncThunk(
  "salon/deleteSalonPack",
  async ({ salonId, packId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/owner/salons/${salonId}/packs/${packId}`);

      return {
        salonId: String(salonId),
        packId: String(packId),
        message: data?.message ?? "Package deleted successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete package."));
    }
  }
);

export const addSalonGalleryImage = createAsyncThunk(
  "salon/addSalonGalleryImage",
  async ({ salonId, file }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("image", file);

      const { data } = await api.post(
        `/owner/salons/${salonId}/galleries`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      return {
        salonId: String(salonId),
        gallery: data?.gallery ?? null,
        message: data?.message ?? "Gallery photo added successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to upload gallery photo."));
    }
  }
);

export const deleteSalonGalleryImage = createAsyncThunk(
  "salon/deleteSalonGalleryImage",
  async ({ salonId, galleryId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/owner/salons/${salonId}/galleries/${galleryId}`);

      return {
        salonId: String(salonId),
        galleryId: String(galleryId),
        message: data?.message ?? "Gallery photo deleted successfully.",
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete gallery photo."));
    }
  }
);

const salonSlice = createSlice({
  name: "salon",
  initialState,
  reducers: {
    setSelectedSalonId(state, action) {
      state.selectedSalonId = action.payload ? String(action.payload) : null;
    },
    clearSalonFeedback(state) {
      state.createError = null;
      state.createMessage = null;
      state.saveError = null;
      state.saveMessage = null;
      state.deleteError = null;
      state.deleteMessage = null;
      state.serviceError = null;
      state.serviceMessage = null;
      state.packError = null;
      state.packMessage = null;
      state.galleryError = null;
      state.galleryMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOwnerSalons.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOwnerSalons.fulfilled, (state, action) => {
        state.loading = false;
        state.owner = action.payload.owner;
        state.salons = Array.isArray(action.payload.salons) ? action.payload.salons : [];

        if (!state.selectedSalonId && state.salons.length > 0) {
          state.selectedSalonId = String(state.salons[0]?.id ?? "");
        }

        if (state.selectedSalonId) {
          const hasSelectedSalon = state.salons.some(
            (salon) => String(salon?.id) === String(state.selectedSalonId)
          );

          if (!hasSelectedSalon) {
            state.selectedSalonId = state.salons.length > 0 ? String(state.salons[0]?.id ?? "") : null;
          }
        }
      })
      .addCase(fetchOwnerSalons.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load owner salons.";
      })
      .addCase(createSalon.pending, (state) => {
        state.creating = true;
        state.createError = null;
        state.createMessage = null;
      })
      .addCase(createSalon.fulfilled, (state, action) => {
        state.creating = false;
        state.createMessage = action.payload.message;

        const createdSalon = action.payload.salon;
        if (!createdSalon) return;

        const createdSalonId = String(createdSalon?.id ?? "");
        const nextSalons = [
          createdSalon,
          ...state.salons.filter((salon) => String(salon?.id) !== createdSalonId),
        ];

        state.salons = nextSalons;

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = [
            createdSalon,
            ...state.owner.salons.filter((salon) => String(salon?.id) !== createdSalonId),
          ];
        }

        state.selectedSalonId = createdSalonId || state.selectedSalonId;
      })
      .addCase(createSalon.rejected, (state, action) => {
        state.creating = false;
        state.createError = action.payload || "Failed to create salon.";
      })
      .addCase(updateSalonGeneralInfo.pending, (state) => {
        state.saving = true;
        state.saveError = null;
        state.saveMessage = null;
      })
      .addCase(updateSalonGeneralInfo.fulfilled, (state, action) => {
        state.saving = false;
        state.saveMessage = action.payload.message;

        if (!action.payload.salon) return;

        const updatedSalonId = String(action.payload.salon?.id ?? action.payload.salonId);

        state.salons = state.salons.map((salon) =>
          String(salon?.id) === updatedSalonId ? { ...salon, ...action.payload.salon } : salon
        );

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map((salon) =>
            String(salon?.id) === updatedSalonId ? { ...salon, ...action.payload.salon } : salon
          );
        }
      })
      .addCase(updateSalonGeneralInfo.rejected, (state, action) => {
        state.saving = false;
        state.saveError = action.payload || "Failed to update salon information.";
      })
      .addCase(deleteSalon.pending, (state) => {
        state.deleting = true;
        state.deleteError = null;
        state.deleteMessage = null;
      })
      .addCase(deleteSalon.fulfilled, (state, action) => {
        state.deleting = false;
        state.deleteMessage = action.payload.message;

        const deletedSalonId = String(action.payload.salonId);

        state.salons = state.salons.filter((salon) => String(salon?.id) !== deletedSalonId);

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.filter(
            (salon) => String(salon?.id) !== deletedSalonId
          );
        }

        if (String(state.selectedSalonId ?? "") === deletedSalonId) {
          state.selectedSalonId = state.salons.length > 0 ? String(state.salons[0]?.id ?? "") : null;
        }
      })
      .addCase(deleteSalon.rejected, (state, action) => {
        state.deleting = false;
        state.deleteError = action.payload || "Failed to delete salon.";
      })
      .addCase(createSalonService.pending, (state) => {
        state.creatingService = true;
        state.updatingService = false;
        state.serviceError = null;
        state.serviceMessage = null;
      })
      .addCase(createSalonService.fulfilled, (state, action) => {
        state.creatingService = false;
        state.serviceMessage = action.payload.message;

        const createdService = action.payload.service;
        const updatedSalonId = String(action.payload.salonId ?? createdService?.salon_id ?? "");

        if (!createdService || !updatedSalonId) return;

        state.salons = state.salons.map((salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;

          const currentServices = Array.isArray(salon?.services) ? salon.services : [];
          const withoutDuplicate = currentServices.filter(
            (service) => String(service?.id) !== String(createdService?.id)
          );

          return {
            ...salon,
            services: [...withoutDuplicate, createdService],
            services_count: [...withoutDuplicate, createdService].length,
          };
        });

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map((salon) => {
            if (String(salon?.id) !== updatedSalonId) return salon;

            const currentServices = Array.isArray(salon?.services) ? salon.services : [];
            const withoutDuplicate = currentServices.filter(
              (service) => String(service?.id) !== String(createdService?.id)
            );

            return {
              ...salon,
              services: [...withoutDuplicate, createdService],
              services_count: [...withoutDuplicate, createdService].length,
            };
          });
        }
      })
      .addCase(createSalonService.rejected, (state, action) => {
        state.creatingService = false;
        state.serviceError = action.payload || "Failed to create service.";
      })
      .addCase(updateSalonService.pending, (state) => {
        state.updatingService = true;
        state.creatingService = false;
        state.serviceError = null;
        state.serviceMessage = null;
      })
      .addCase(updateSalonService.fulfilled, (state, action) => {
        state.updatingService = false;
        state.serviceMessage = action.payload.message;

        const updatedService = action.payload.service;
        const updatedSalonId = String(action.payload.salonId ?? updatedService?.salon_id ?? "");
        const updatedServiceId = String(action.payload.serviceId ?? updatedService?.id ?? "");

        if (!updatedSalonId || !updatedServiceId) return;

        const mergeServices = (items) => {
          const currentServices = Array.isArray(items) ? items : [];
          return currentServices.map((service) =>
            String(service?.id) === updatedServiceId
              ? { ...service, ...(updatedService ?? {}) }
              : service
          );
        };

        state.salons = state.salons.map((salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;
          return {
            ...salon,
            services: mergeServices(salon?.services),
            services_count: Array.isArray(salon?.services)
              ? salon.services.length
              : Number(salon?.services_count ?? salon?.servicesCount ?? 0),
          };
        });

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map((salon) => {
            if (String(salon?.id) !== updatedSalonId) return salon;
            return {
              ...salon,
              services: mergeServices(salon?.services),
              services_count: Array.isArray(salon?.services)
                ? salon.services.length
                : Number(salon?.services_count ?? salon?.servicesCount ?? 0),
            };
          });
        }
      })
      .addCase(updateSalonService.rejected, (state, action) => {
        state.updatingService = false;
        state.serviceError = action.payload || "Failed to update service.";
      })
      .addCase(deleteSalonService.pending, (state) => {
        state.deletingService = true;
        state.serviceError = null;
        state.serviceMessage = null;
      })
      .addCase(deleteSalonService.fulfilled, (state, action) => {
        state.deletingService = false;
        state.serviceMessage = action.payload.message;

        const updatedSalonId = String(action.payload.salonId ?? "");
        const deletedServiceId = String(action.payload.serviceId ?? "");

        if (!updatedSalonId || !deletedServiceId) return;

        const removeServiceFromSalon = (salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;

          const currentServices = Array.isArray(salon?.services) ? salon.services : [];
          const nextServices = currentServices.filter(
            (service) => String(service?.id) !== deletedServiceId
          );

          return {
            ...salon,
            services: nextServices,
            services_count: nextServices.length,
          };
        };

        state.salons = state.salons.map(removeServiceFromSalon);

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map(removeServiceFromSalon);
        }
      })
      .addCase(deleteSalonService.rejected, (state, action) => {
        state.deletingService = false;
        state.serviceError = action.payload || "Failed to delete service.";
      })
      .addCase(createSalonPack.pending, (state) => {
        state.creatingPack = true;
        state.updatingPack = false;
        state.deletingPack = false;
        state.packError = null;
        state.packMessage = null;
      })
      .addCase(createSalonPack.fulfilled, (state, action) => {
        state.creatingPack = false;
        state.packMessage = action.payload.message;

        const createdPack = action.payload.pack;
        const updatedSalonId = String(action.payload.salonId ?? createdPack?.salon_id ?? "");

        if (!createdPack || !updatedSalonId) return;

        const mergePackIntoSalon = (salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;

          const currentPacks = Array.isArray(salon?.packs) ? salon.packs : [];
          const withoutDuplicate = currentPacks.filter(
            (pack) => String(pack?.id) !== String(createdPack?.id)
          );
          const nextPacks = [...withoutDuplicate, createdPack];

          return {
            ...salon,
            packs: nextPacks,
            packs_count: nextPacks.length,
          };
        };

        state.salons = state.salons.map(mergePackIntoSalon);

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map(mergePackIntoSalon);
        }
      })
      .addCase(createSalonPack.rejected, (state, action) => {
        state.creatingPack = false;
        state.packError = action.payload || "Failed to create package.";
      })
      .addCase(updateSalonPack.pending, (state) => {
        state.updatingPack = true;
        state.creatingPack = false;
        state.deletingPack = false;
        state.packError = null;
        state.packMessage = null;
      })
      .addCase(updateSalonPack.fulfilled, (state, action) => {
        state.updatingPack = false;
        state.packMessage = action.payload.message;

        const updatedPack = action.payload.pack;
        const updatedSalonId = String(action.payload.salonId ?? updatedPack?.salon_id ?? "");
        const updatedPackId = String(action.payload.packId ?? updatedPack?.id ?? "");

        if (!updatedSalonId || !updatedPackId) return;

        const mergePackInSalon = (salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;

          const currentPacks = Array.isArray(salon?.packs) ? salon.packs : [];
          const nextPacks = currentPacks.map((pack) =>
            String(pack?.id) === updatedPackId
              ? { ...pack, ...(updatedPack ?? {}) }
              : pack
          );

          return {
            ...salon,
            packs: nextPacks,
            packs_count: nextPacks.length,
          };
        };

        state.salons = state.salons.map(mergePackInSalon);

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map(mergePackInSalon);
        }
      })
      .addCase(updateSalonPack.rejected, (state, action) => {
        state.updatingPack = false;
        state.packError = action.payload || "Failed to update package.";
      })
      .addCase(deleteSalonPack.pending, (state) => {
        state.deletingPack = true;
        state.creatingPack = false;
        state.updatingPack = false;
        state.packError = null;
        state.packMessage = null;
      })
      .addCase(deleteSalonPack.fulfilled, (state, action) => {
        state.deletingPack = false;
        state.packMessage = action.payload.message;

        const updatedSalonId = String(action.payload.salonId ?? "");
        const deletedPackId = String(action.payload.packId ?? "");

        if (!updatedSalonId || !deletedPackId) return;

        const removePackFromSalon = (salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;

          const currentPacks = Array.isArray(salon?.packs) ? salon.packs : [];
          const nextPacks = currentPacks.filter(
            (pack) => String(pack?.id) !== deletedPackId
          );

          return {
            ...salon,
            packs: nextPacks,
            packs_count: nextPacks.length,
          };
        };

        state.salons = state.salons.map(removePackFromSalon);

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map(removePackFromSalon);
        }
      })
      .addCase(deleteSalonPack.rejected, (state, action) => {
        state.deletingPack = false;
        state.packError = action.payload || "Failed to delete package.";
      })
      .addCase(addSalonGalleryImage.pending, (state) => {
        state.uploadingGallery = true;
        state.deletingGallery = false;
        state.galleryError = null;
        state.galleryMessage = null;
      })
      .addCase(addSalonGalleryImage.fulfilled, (state, action) => {
        state.uploadingGallery = false;
        state.galleryMessage = action.payload.message;

        const createdGallery = action.payload.gallery;
        const updatedSalonId = String(action.payload.salonId ?? createdGallery?.salon_id ?? "");

        if (!createdGallery || !updatedSalonId) return;

        const addGalleryToSalon = (salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;

          const currentGalleries = Array.isArray(salon?.galleries) ? salon.galleries : [];
          const withoutDuplicate = currentGalleries.filter(
            (gallery) => String(gallery?.id) !== String(createdGallery?.id)
          );
          const nextGalleries = [...withoutDuplicate, createdGallery];

          return {
            ...salon,
            galleries: nextGalleries,
            galleries_count: nextGalleries.length,
          };
        };

        state.salons = state.salons.map(addGalleryToSalon);

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map(addGalleryToSalon);
        }
      })
      .addCase(addSalonGalleryImage.rejected, (state, action) => {
        state.uploadingGallery = false;
        state.galleryError = action.payload || "Failed to upload gallery photo.";
      })
      .addCase(deleteSalonGalleryImage.pending, (state) => {
        state.deletingGallery = true;
        state.uploadingGallery = false;
        state.galleryError = null;
        state.galleryMessage = null;
      })
      .addCase(deleteSalonGalleryImage.fulfilled, (state, action) => {
        state.deletingGallery = false;
        state.galleryMessage = action.payload.message;

        const updatedSalonId = String(action.payload.salonId ?? "");
        const deletedGalleryId = String(action.payload.galleryId ?? "");

        if (!updatedSalonId || !deletedGalleryId) return;

        const removeGalleryFromSalon = (salon) => {
          if (String(salon?.id) !== updatedSalonId) return salon;

          const currentGalleries = Array.isArray(salon?.galleries) ? salon.galleries : [];
          const nextGalleries = currentGalleries.filter(
            (gallery) => String(gallery?.id) !== deletedGalleryId
          );

          return {
            ...salon,
            galleries: nextGalleries,
            galleries_count: nextGalleries.length,
          };
        };

        state.salons = state.salons.map(removeGalleryFromSalon);

        if (state.owner && Array.isArray(state.owner.salons)) {
          state.owner.salons = state.owner.salons.map(removeGalleryFromSalon);
        }
      })
      .addCase(deleteSalonGalleryImage.rejected, (state, action) => {
        state.deletingGallery = false;
        state.galleryError = action.payload || "Failed to delete gallery photo.";
      });
  },
});

export const { setSelectedSalonId, clearSalonFeedback } = salonSlice.actions;

export default salonSlice.reducer;
