import { api } from "../api/api";

export type CustomerData = {
  name: string;
  email: string;
  phone: string | number;
};

export const fetchCustomers = async (search = "") => {
  const res = await api.get(
    "/customers",
    search ? { params: { search } } : undefined
  );
  return res.data?.data || [];
};

export const fetchCustomerById = async (id: number | string) => {
  const res = await api.get(`/customers/${id}`);
  return res.data?.data ?? res.data;
};

export const createCustomer = async (customerData: CustomerData) => {
  const res = await api.post("/customers", customerData);
  return res.data;
};

export const updateCustomer = async (
  id: number | string,
  customerData: Partial<CustomerData>
) => {
  const res = await api.put(`/customers/${id}`, customerData);
  return res.data;
};

export const deleteCustomer = async (id: number | string) => {
  const res = await api.delete(`/customers/${id}`);
  return res.data;
};

export default {
  fetchCustomers,
  fetchCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};