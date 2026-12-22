// What each role sees. These mirror the web app (Sidebar, Navbar, and each page's own checks).
// They only decide what to show: the server checks every request again.
const is = (role: string | undefined, ...roles: string[]) => !!role && roles.includes(role);

export function accessFor(role: string | undefined, isHr = false) {
  const director = is(role, 'DIRECTOR');
  const manager = is(role, 'DIRECTOR', 'MANAGER');
  const lead = is(role, 'DIRECTOR', 'MANAGER', 'TEAM_LEADER');
  const readOnly = is(role, 'MANAGEMENT');
  return {
    director, manager, lead, readOnly,
    viewsAll: lead || readOnly,
    team: lead,
    createProject: manager,
    assignWork: lead,
    createDepartment: director,
    employeeIds: director || isHr,
    companies: director,
    admin: director,
    editHolidays: director,
    resources: manager || readOnly,
    editResources: manager,
    approveExpenses: manager,
    teamReports: lead || readOnly,
    seniorReports: manager || readOnly,
    submitsReports: is(role, 'EMPLOYEE', 'INTERN', 'TEAM_LEADER', 'MANAGER'),
  };
}
export type Access = ReturnType<typeof accessFor>;
