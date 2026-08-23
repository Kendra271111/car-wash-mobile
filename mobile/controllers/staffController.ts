import { api } from '../api/api'

export const getStaff = async (search = '') => {
  const res = await api.get('/staff', search ? { params: { search } } : undefined)
  return res.data.data || []
}

export const getStaffById = async (id: null) => {
  const res = await api.get(`/staff/${id}`)
  return res.data.data
}

export const createStaff = async (staffData: null) => {
  const res = await api.post('/staff', staffData)
  return res.data
}

export const updateStaff = async (id: null, staffData: null) => {
  const res = await api.put(`/staff/${id}`, staffData)
  return res.data
}

export const deleteStaff = async (id: null) => {
  const res = await api.delete(`/staff/${id}`)
  return res.data
}

export default { getStaff, getStaffById, createStaff, updateStaff, deleteStaff }
