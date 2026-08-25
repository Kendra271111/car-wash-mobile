import { api } from "../api/api";

export type VehicleData = {
  name: string;
  plateNumber: string;
  brand: string;
  model: string;
};

export const fetchVehicles = async (search = "") => {
  const res = await api.get(
    "/vehicles",
    search ? { params: { search } } : undefined
  );
  return res.data?.data || [];
};

export const fetchVehicleById = async (id: number | string) => {
  const res = await api.get(`/vehicles/${id}`);
  return res.data?.data ?? res.data;
};

export const createVehicle = async (vehicleData: VehicleData) => {
  const res = await api.post("/vehicles", vehicleData);
  return res.data;
};

export default {
  fetchVehicles,
  fetchVehicleById,
  createVehicle,
};