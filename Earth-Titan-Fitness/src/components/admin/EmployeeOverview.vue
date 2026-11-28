<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import MetricCard from './MetricCard.vue'
import TablePagination from './TablePagination.vue'
import ToastStack from './ToastStack.vue'
import { useEmployeesStore } from '@/stores/employees'
import { useBranchesStore } from '@/stores/branches'
import { errorMessage } from '@/api/http'
import type { Employee } from '@/types/api'
import type { AdminToast } from '@/types/admin'

const PAGE_SIZE = 5
const store = useEmployeesStore()
const branchesStore = useBranchesStore()

onMounted(() => {
  store.fetchAll()
  if (branchesStore.status === 'idle') branchesStore.fetchAll()
})

const search = ref('')
const page = ref(1)
const modalOpen = ref(false)
const editing = ref<Employee | null>(null)
const saveError = ref<string | null>(null)
const submitted = ref(false)
const touched = reactive({ name: false, branchId: false })
const toasts = ref<AdminToast[]>([])

const form = reactive<{ name: string; branchId: number | '' }>({
  name: '',
  branchId: '',
})

const NAME_RE = /^[A-Za-z][A-Za-z .'-]*$/

const errors = computed(() => {
  const e = { name: '', branchId: '' }
  const name = form.name.trim()
  if (!name) e.name = 'Employee name is required.'
  else if (name.length < 2 || name.length > 60) e.name = 'Name must be 2–60 characters.'
  else if (!NAME_RE.test(name)) e.name = 'Use letters, spaces, dots, apostrophes, or hyphens only.'

  if (!form.branchId) e.branchId = 'Please select an assigned branch.'
  return e
})

const isValid = computed(() => !errors.value.name && !errors.value.branchId)
const show = (key: 'name' | 'branchId') => (touched[key] || submitted.value) && errors.value[key]

function branchNameFor(emp: Employee): string {
  return (
    emp.branch?.name ??
    branchesStore.items.find((b) => b.id === emp.branchId)?.name ??
    `Branch #${emp.branchId}`
  )
}

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return store.items
  return store.items.filter((emp) =>
    `${emp.name} ${emp.role} ${branchNameFor(emp)}`.toLowerCase().includes(q),
  )
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

const coveredBranchCount = computed(
  () => new Set(store.items.map((emp) => emp.branchId)).size,
)
const branchCoveragePct = computed(() =>
  branchesStore.items.length
    ? Math.round((coveredBranchCount.value / branchesStore.items.length) * 100)
    : 0,
)

function notify(message: string, tone: AdminToast['tone'] = 'success') {
  const id = Date.now()
  toasts.value.push({ id, message, tone })
  window.setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 3000)
}

function openAddModal() {
  editing.value = null
  form.name = ''
  form.branchId = branchesStore.items[0]?.id ?? ''
  touched.name = false
  touched.branchId = false
  submitted.value = false
  saveError.value = null
  modalOpen.value = true
}

function openEditModal(emp: Employee) {
  editing.value = emp
  form.name = emp.name
  form.branchId = emp.branchId
  touched.name = false
  touched.branchId = false
  submitted.value = false
  saveError.value = null
  modalOpen.value = true
}

async function saveEmployee() {
  submitted.value = true
  if (!isValid.value || !form.branchId) return
  saveError.value = null

  try {
    const payload = {
      name: form.name.trim(),
      branchId: Number(form.branchId),
    }
    if (editing.value) {
      await store.update(editing.value.id, payload)
      notify('Employee record updated.')
    } else {
      await store.create(payload)
      page.value = 1
      notify('Employee added as staff.')
    }
    modalOpen.value = false
  } catch (e) {
    saveError.value = errorMessage(e)
  }
}

async function removeEmployee(emp: Employee) {
  if (!window.confirm(`Delete employee record for ${emp.name}?`)) return
  try {
    await store.remove(emp.id)
    if (page.value > totalPages.value) page.value = totalPages.value
    notify('Employee record deleted.', 'info')
  } catch (e) {
    notify(errorMessage(e), 'error')
  }
}
</script>

<template>
  <section class="overview">
    <div class="heading">
      <div>
        <p class="eyebrow">STAFF REGISTRY / OPERATIONS</p>
        <h2>Employee Overview</h2>
        <p>Manage facility staff roster and assigned gym branches.</p>
      </div>
      <button
        class="primary"
        type="button"
        :disabled="store.status !== 'success'"
        @click="openAddModal"
      >
        ＋ Add Employee
      </button>
    </div>

    <div class="metrics">
      <MetricCard
        label="Employees"
        :value="store.items.length.toString()"
        detail="Staff on roster"
        icon="▣"
        :progress="100"
      />
      <MetricCard
        label="Assigned Role"
        value="STAFF"
        detail="Auto-assigned desk tier"
        icon="✓"
        accent="green"
        :progress="100"
      />
      <MetricCard
        label="Staffed Branches"
        :value="coveredBranchCount.toString()"
        :detail="`${branchCoveragePct}% branch coverage`"
        icon="▤"
        accent="amber"
        :progress="branchCoveragePct"
      />
      <MetricCard
        label="Active Sites"
        :value="`${branchesStore.items.length} Units`"
        detail="All nodes connected"
        icon="▤"
      />
    </div>

    <section class="ledger">
      <div class="ledger-heading">
        <div>
          <p class="eyebrow">EMPLOYEE DIRECTORY</p>
          <h3>Staff Records</h3>
          <p>Certified operators and facility personnel.</p>
        </div>
        <input
          v-model="search"
          type="search"
          placeholder="Search employee or branch..."
          @input="page = 1"
        />
      </div>

      <!-- Loading -->
      <div v-if="store.status === 'loading' || store.status === 'idle'" class="state" aria-busy="true">
        <span class="spinner" /> Loading employee records…
      </div>

      <!-- Error -->
      <div v-else-if="store.status === 'error'" class="state state--error" role="alert">
        <strong>Could not load employees.</strong>
        <span>{{ store.error }}</span>
        <button class="primary" type="button" @click="store.fetchAll()">Try again</button>
      </div>

      <!-- Empty -->
      <div v-else-if="store.isEmpty" class="state">
        <strong>No employees yet.</strong>
        <span>Add the first staff member and assign them to a gym branch.</span>
        <button class="primary" type="button" @click="openAddModal">＋ Add Employee</button>
      </div>

      <!-- Success -->
      <template v-else>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Role</th>
                <th>Assigned Branch</th>
                <th class="table-actions">Operations</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="employee in visible" :key="employee.id">
                <td class="name">{{ employee.name }}</td>
                <td>
                  <span class="role-badge">{{ employee.role }}</span>
                </td>
                <td>{{ branchNameFor(employee) }}</td>
                <td class="table-actions">
                  <button type="button" title="Edit employee" @click="openEditModal(employee)">
                    Edit
                  </button>
                  <button type="button" title="Delete employee" @click="removeEmployee(employee)">
                    Delete
                  </button>
                </td>
              </tr>
              <tr v-if="!visible.length">
                <td colspan="4" class="empty">No employee records match your search.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <TablePagination
          :page="page"
          :total-pages="totalPages"
          :total-items="filtered.length"
          @change="page = $event"
        />
      </template>
    </section>

    <div
      v-if="modalOpen"
      class="modal-backdrop"
      role="presentation"
      @click.self="modalOpen = false"
    >
      <form class="modal" novalidate @submit.prevent="saveEmployee">
        <div class="modal-header">
          <div>
            <p class="eyebrow">STAFF REGISTRY</p>
            <h3>{{ editing ? 'Edit Employee' : 'Add New Employee' }}</h3>
          </div>
          <button type="button" aria-label="Close dialog" @click="modalOpen = false">×</button>
        </div>

        <label :class="{ invalid: show('name') }">
          Full name
          <input
            v-model="form.name"
            type="text"
            placeholder="e.g. Rithy Sok"
            @blur="touched.name = true"
          />
          <small v-if="show('name')" class="error">{{ errors.name }}</small>
        </label>

        <label>
          Role (auto)
          <input value="staff" type="text" readonly class="readonly-input" />
        </label>

        <label :class="{ invalid: show('branchId') }">
          Assigned branch
          <select v-model.number="form.branchId" @blur="touched.branchId = true">
            <option value="" disabled>Select a branch</option>
            <option v-for="branch in branchesStore.items" :key="branch.id" :value="branch.id">
              {{ branch.name }}
            </option>
          </select>
          <small v-if="show('branchId')" class="error">{{ errors.branchId }}</small>
        </label>

        <p v-if="saveError" class="server-error" role="alert">{{ saveError }}</p>

        <div class="modal-actions">
          <button type="button" class="secondary" @click="modalOpen = false">Cancel</button>
          <button class="primary" type="submit" :disabled="store.saving">
            {{ store.saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Employee' }}
          </button>
        </div>
      </form>
    </div>

    <ToastStack :toasts="toasts" />
  </section>
</template>

<style scoped>
.heading{display:flex;align-items:end;justify-content:space-between;gap:1rem;margin-bottom:1.5rem}.heading h2{margin:.4rem 0;color:#fff;font:700 2.5rem/1 Oswald,sans-serif;text-transform:uppercase}.heading p:last-child{margin:0;color:#999;font-size:.8rem}.primary{padding:.75rem 1rem;color:#fff;background:#e50914;border:0;border-radius:.3rem;cursor:pointer;font-weight:700;text-transform:uppercase}.primary:hover{background:#c90812}.primary:disabled{opacity:.5;cursor:not-allowed}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:2rem}.ledger{overflow:hidden;background:#1c1c1c;border:1px solid #2f2f2f;border-radius:.75rem}.ledger-heading{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1.5rem;background:#101010}.ledger-heading h3{margin:.35rem 0 .25rem;color:#fff;font:700 1.35rem Oswald,sans-serif;text-transform:uppercase}.ledger-heading p:last-child{margin:0;color:#999;font-size:.8rem}.ledger-heading input{min-width:16rem;padding:.75rem;color:#ddd;background:#292929;border:1px solid #3b3b3b;border-radius:.3rem}
.state{display:flex;flex-direction:column;align-items:center;gap:.6rem;padding:3rem 1rem;color:#aaa;font-size:.85rem;text-align:center}.state strong{color:#fff;font-size:1rem}.state--error strong{color:#ff6b72}.spinner{width:1.5rem;height:1.5rem;border:3px solid #333;border-top-color:#e50914;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
.table-wrap{overflow-x:auto}table{width:100%;min-width:680px;border-collapse:collapse;text-align:left}th{padding:.9rem 1.25rem;color:#999;background:#242424;font-size:.68rem;letter-spacing:.08em;text-transform:uppercase}td{padding:1rem 1.25rem;color:#ddd;border-top:1px solid #303030;font-size:.84rem}tbody tr:hover{background:#242424}.name{font-weight:700;color:#fff}
.role-badge{display:inline-block;padding:.25rem .55rem;color:#4ade80;background:rgba(34,197,94,.14);border-radius:.25rem;font-size:.68rem;font-weight:700;text-transform:uppercase}
.table-actions{text-align:right;white-space:nowrap}.table-actions button{padding:.3rem .5rem;color:#a0a0a0;background:transparent;border:0;cursor:pointer;font-size:.76rem;font-weight:600}.table-actions button:hover{color:#fff}.table-actions button+button:hover{color:#ff6b72}
.empty{padding:2rem;color:#999;text-align:center}.modal-backdrop{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:1rem;background:#000d}.modal{width:min(100%,32rem);display:grid;gap:1rem;padding:1.5rem;background:#202020;border:1px solid #3c3c3c;border-radius:.75rem;box-shadow:0 1rem 4rem #000}.modal-header{display:flex;justify-content:space-between}.modal-header h3{margin:.3rem 0;color:#fff;font:700 1.4rem Oswald,sans-serif;text-transform:uppercase}.modal-header>button{color:#aaa;background:none;border:0;cursor:pointer;font-size:1.7rem}.modal label{display:grid;gap:.35rem;color:#bbb;font-size:.75rem;font-weight:700}.modal input,.modal select{padding:.7rem;color:#fff;background:#2c2c2c;border:1px solid #454545;border-radius:.3rem}.modal input:focus,.modal select:focus{outline:1px solid #e50914;border-color:#e50914}.invalid input,.invalid select{border-color:#ff6b72}.readonly-input{color:#b5b5b5!important;background:#222!important;cursor:not-allowed}.error{color:#ff6b72;font-size:.72rem;font-weight:500}.server-error{margin:0;padding:.6rem .8rem;color:#ffdad6;background:#4c0519;border-radius:.3rem;font-size:.8rem}.modal-actions{display:flex;justify-content:flex-end;gap:.5rem}.secondary{padding:.75rem 1rem;color:#ddd;background:#303030;border:1px solid #454545;border-radius:.3rem;cursor:pointer}@media(max-width:850px){.metrics{grid-template-columns:repeat(2,1fr)}.ledger-heading{align-items:stretch;flex-direction:column}}@media(max-width:450px){.metrics{grid-template-columns:1fr}.heading{align-items:flex-start;flex-direction:column}}
</style>
