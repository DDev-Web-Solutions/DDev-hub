export const DEPARTMENTS = [
  "Leadership",
  "Engineering",
  "Operations & Customer Success",
  "Finance & HR",
  "Legal",
  "Sales & Partnership",
  "Socials & Marketing",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export const TEAMS_BY_DEPARTMENT: Record<Department, string[]> = {
  Leadership: [
    "Founder(CEO)",
    "Co-Founder(CTO)",
    "Co-Founder(COO)",
  ],
  Engineering: [
    "Full Stack",
    "Frontend(Lead)",
    "Backend(Lead)",
    "Tester(Lead)",
    "Frontend(Member)",
    "Backend(Member)",
    "Tester(Member)",
    "Frontend(Intern)",
    "Backend(Intern)",
    "Tester(Intern)",
    "Design(Intern)",
  ],
  "Operations & Customer Success": [
    "Operations Manager",
    "Business Ops",
    "RevOps",
    "Trust & Compliance Ops",
    "Vendor Ops",
  ],
  "Finance & HR": ["HRBP"],
  Legal: ["Legal Counsel"],
  "Sales & Partnership": ["BDR"],
  "Socials & Marketing": ["SM Manager"],
};

// Use this for tagging in Announcements, Meetings, Decisions, etc.
export const DEPARTMENT_TAGS = ["all", ...DEPARTMENTS] as const;