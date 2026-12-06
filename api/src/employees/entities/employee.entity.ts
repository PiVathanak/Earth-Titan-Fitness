export interface EmployeeBranchSummary {
  id: number;
  name: string;
}

export interface Employee {
  id: number;
  name: string;
  role: string;
  branchId: number;
  userId?: number | null;
  createdById?: number | null;
  branch?: EmployeeBranchSummary;
}
