import React from "react";
import { authFetch } from "../services/api";

type MemberEntry = { user?: { id: string }; role?: string };

export function useDeptRole() {
  // cache members per departmentId
  const cacheRef = React.useRef<
    Record<string, { members?: MemberEntry[]; fetchedAt?: number }>
  >({});
  const [loadingMap, setLoadingMap] = React.useState<Record<string, boolean>>(
    {}
  );

  const fetchMembers = React.useCallback(async (departmentId: string) => {
    if (!departmentId) return undefined;
    // return cached if fresh (small TTL optional)
    const cached = cacheRef.current[departmentId];
    if (cached && cached.members) return cached.members;
    setLoadingMap((s) => ({ ...s, [departmentId]: true }));
    try {
      const res = await authFetch(
        `/api/departments/${encodeURIComponent(departmentId)}/members`
      );
      if (!res.ok) return undefined;
      const data = await res.json();
      if (Array.isArray(data)) {
        cacheRef.current[departmentId] = {
          members: data,
          fetchedAt: Date.now(),
        };
        return data as MemberEntry[];
      }
      return undefined;
    } catch {
      return undefined;
    } finally {
      setLoadingMap((s) => ({ ...s, [departmentId]: false }));
    }
  }, []);

  const getAdminIds = React.useCallback(
    async (departmentId: string) => {
      const members = await fetchMembers(departmentId);
      const adminIds = new Set<string>();
      if (Array.isArray(members)) {
        members.forEach((m) => {
          if (m && m.user && (m.role === "admin" || m.role === "owner"))
            adminIds.add(m.user.id);
        });
      }
      return adminIds;
    },
    [fetchMembers]
  );

  const getMyRole = React.useCallback(async (departmentId: string) => {
    if (!departmentId) return undefined;
    try {
      const res = await authFetch(
        `/api/departments/${encodeURIComponent(departmentId)}/my-role`
      );
      if (!res.ok) return undefined;
      const data = await res.json();
      return data?.role as string | undefined;
    } catch {
      return undefined;
    }
  }, []);

  const isLoading = React.useCallback(
    (departmentId?: string) => {
      if (!departmentId) return false;
      return Boolean(loadingMap[departmentId]);
    },
    [loadingMap]
  );

  return {
    fetchMembers,
    getAdminIds,
    getMyRole,
    isLoading,
    // expose cache for inspection if needed
    _cache: cacheRef.current,
  };
}

export default useDeptRole;
