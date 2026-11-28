import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { employeesApi, type EmployeePayload } from '@/api/employees'
import { errorMessage } from '@/api/http'
import type { Employee } from '@/types/api'
import type { LoadStatus } from './branches'

export const useEmployeesStore = defineStore('employees', () => {
  const items = ref<Employee[]>([])
  const status = ref<LoadStatus>('idle')
  const error = ref<string | null>(null)
  const saving = ref(false)

  const isEmpty = computed(() => status.value === 'success' && items.value.length === 0)

  async function fetchAll() {
    status.value = 'loading'
    error.value = null
    try {
      items.value = await employeesApi.list()
      status.value = 'success'
    } catch (e) {
      error.value = errorMessage(e)
      status.value = 'error'
    }
  }

  async function create(payload: EmployeePayload): Promise<Employee> {
    saving.value = true
    try {
      const created = await employeesApi.create(payload)
      items.value.unshift(created)
      return created
    } finally {
      saving.value = false
    }
  }

  async function update(id: number, changes: Partial<EmployeePayload>): Promise<Employee> {
    saving.value = true
    try {
      const updated = await employeesApi.update(id, changes)
      const index = items.value.findIndex((emp) => emp.id === id)
      if (index >= 0) items.value[index] = updated
      return updated
    } finally {
      saving.value = false
    }
  }

  async function remove(id: number): Promise<void> {
    await employeesApi.remove(id)
    items.value = items.value.filter((emp) => emp.id !== id)
  }

  return { items, status, error, saving, isEmpty, fetchAll, create, update, remove }
})
