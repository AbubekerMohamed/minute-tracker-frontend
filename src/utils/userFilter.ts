import { User } from "../types";

/**
 * Filters out users with isSuperAdmin: true from a user array
 * Super admins should not be assignable to action items or meetings
 */
export const filterAssignableUsers = (users: User[]): User[] => {
  return users.filter((user) => {
    // Type guard to check if user has isSuperAdmin property
    const userWithAdmin = user as User & { isSuperAdmin?: boolean };
    return !userWithAdmin.isSuperAdmin;
  });
};

/**
 * Filters users for assignment purposes - excludes super admins
 * and optionally applies additional filters
 */
export const getAssignableUsers = (
  users: User[],
  additionalFilter?: (user: User) => boolean
): User[] => {
  let filtered = filterAssignableUsers(users);

  if (additionalFilter) {
    filtered = filtered.filter(additionalFilter);
  }

  return filtered;
};
