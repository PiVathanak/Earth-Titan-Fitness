import { api } from './http'
import type { Employee } from '@/types/api'

export interface EmployeePayload {
  name: string
  branchId: number
}

export const employeesApi = {
  list: () => api.get<Employee[]>('/employees'),
  get: (id: number) => api.get<Employee>(`/employees/${id}`),
  create: (payload: EmployeePayload) => api.post<Employee>('/employees', payload),
  update: (id: number, changes: Partial<EmployeePayload>) =>
    api.patch<Employee>(`/employees/${id}`, changes),
  remove: (id: number) => api.delete(`/employees/${id}`),
}
