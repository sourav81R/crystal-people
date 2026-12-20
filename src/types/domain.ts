export type Role = "manager" | "employee";

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
  department: string | null;
  job_title: string | null;
  site: string | null;
  avatar_path: string | null;
  /** International form, e.g. +919876543210. Seen only by the person and their manager. */
  mobile: string | null;
};

/** The fields a roster or directory needs about a team member. */
export type TeamMember = Pick<Profile, "id" | "full_name" | "department" | "job_title" | "site" | "mobile">;

/** Someone removed from the team: hidden from the roster, history kept, can be restored. */
export type RemovedMember = TeamMember & { removed_at: string };

export type Review = {
  id: string;
  employee_id: string;
  manager_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  overall_score: number;
  comment: string;
  revision: number;
  created_at: string;
  updated_at: string;
};

export type Dimension = "output_quality" | "attendance" | "teamwork";

export type ScoreSet = Pick<Review, Dimension>;
