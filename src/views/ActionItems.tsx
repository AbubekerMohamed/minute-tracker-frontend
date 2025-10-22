import React, { useState, useEffect } from "react";
import { Search, Filter } from "lucide-react";
import { ActionItemCard } from "../components/ActionItems/ActionItemCard";
import { ActionItem } from "../types";
import AppLoader from "../components/Common/Loader";
import { useNavigate } from "react-router-dom";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTranslation } from "react-i18next";

type DepartmentLite = { id: string; name: string };
const ALL_DEPTS = "__ALL__";

export const ActionItems: React.FC = () => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const navigate = useNavigate();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentLite[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );

  // Fetch departments and add All option
  useEffect(() => {
    // console.log("Fetching accessible departments for ActionItems...");
    authFetch("/api/departments/accessible")
      .then(async (res) => {
        if (!res.ok) {
          // const errorText = await res.text().catch(() => "");
          // console.error(
          //   "Failed to fetch accessible departments:",
          //   res.status,
          //   errorText
          // );
          return [];
        }
        return res.json();
      })
      .then((data: DepartmentLite[]) => {
        const items = Array.isArray(data) ? data : [];
        const withAll = [
          { id: ALL_DEPTS, name: t("All") as string },
          ...items.map((d) => ({ id: d.id, name: d.name })),
        ];
        setDepartments(withAll);
        if (withAll.length > 0) setSelectedDepartmentId(withAll[0].id);
      })
      .catch(() => {
        // console.error("Error fetching accessible departments:", err);
        setDepartments([]);
      });
  }, [t]);

  // Fetch action items (optionally filter by department via client-side using meeting.departmentId)
  useEffect(() => {
    setLoading(true);
    authFetch("/api/action-items")
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data: ActionItem[]) =>
        setActionItems(Array.isArray(data) ? data : [])
      )
      .finally(() => setLoading(false));
  }, []);

  // Visibility: non-super-admins only see items assigned to them
  const visibleItemsAll = isSuperAdmin
    ? actionItems
    : actionItems.filter((it) => it.assignees?.some((a) => a.id === user?.id));

  // Filter by department selection (All shows all)
  const visibleItemsByDept =
    !selectedDepartmentId || selectedDepartmentId === ALL_DEPTS
      ? visibleItemsAll
      : visibleItemsAll.filter(
          (it: ActionItem & { meeting?: { departmentId?: string } }) =>
            Boolean(
              it.meeting && it.meeting.departmentId === selectedDepartmentId
            )
        );

  const filteredItems = visibleItemsByDept.filter((item) => {
    const matchesSearch =
      item.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.assignees &&
        item.assignees.some((a) =>
          a.name.toLowerCase().includes(searchTerm.toLowerCase())
        ));

    // Enhanced status matching (support "overdue")
    let matchesStatus = false;
    if (statusFilter === "all") {
      matchesStatus = true;
    } else if (statusFilter === "overdue") {
      const isOverdueByStatus = item.status === "overdue";
      const isOverdueByDeadline =
        new Date(item.deadline) < new Date() && item.status !== "completed";
      matchesStatus = isOverdueByStatus || isOverdueByDeadline;
    } else {
      matchesStatus = item.status === statusFilter;
    }

    const matchesPriority =
      priorityFilter === "all" || item.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
    const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
    return bTime - aTime;
  });

  if (loading) return <AppLoader />;

  return (
    <div className="space-y-6 bg-white dark:bg-gray-800">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-300 h-4 w-4" />
            <input
              type="text"
              placeholder={t("Search action items...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
            />
          </div>
          <div className="flex space-x-2">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-300 h-4 w-4" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent appearance-none bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
              >
                <option value="all">{t("All Status")}</option>
                <option value="not-started">{t("Not Started")}</option>
                <option value="in-progress">{t("In Progress")}</option>
                <option value="completed">{t("Completed")}</option>
                <option value="overdue">{t("Overdue")}</option>
              </select>
            </div>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent appearance-none bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
            >
              <option value="all">{t("All Priorities")}</option>
              <option value="low">{t("Low")}</option>
              <option value="medium">{t("Medium")}</option>
              <option value="high">{t("High")}</option>
              <option value="critical">{t("Critical")}</option>
            </select>
          </div>
        </div>
        {/* Department switcher */}
        <div className="flex items-center space-x-2 rounded-lg shadow-sm p-2">
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
            {t("Departments")}
          </p>
          <div className="flex items-center">
            <select
              value={selectedDepartmentId || ""}
              onChange={(e) => setSelectedDepartmentId(e.target.value)}
              className="block w-full max-w-sm px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Total")}
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-300">
            {visibleItemsByDept.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("In Progress")}
          </p>
          <p className="text-2xl font-bold text-teal-600">
            {
              visibleItemsByDept.filter((item) => item.status === "in-progress")
                .length
            }
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Completed")}
          </p>
          <p className="text-2xl font-bold text-green-600">
            {
              visibleItemsByDept.filter((item) => item.status === "completed")
                .length
            }
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Overdue")}
          </p>
          <p className="text-2xl font-bold text-red-600">
            {
              visibleItemsByDept.filter((item) => {
                const isOverdueByStatus = item.status === "overdue";
                const isOverdueByDeadline =
                  new Date(item.deadline) < new Date() &&
                  item.status !== "completed";
                return isOverdueByStatus || isOverdueByDeadline;
              }).length
            }
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Not Started")}
          </p>
          <p className="text-2xl font-bold text-gray-600">
            {
              visibleItemsByDept.filter((item) => item.status === "not-started")
                .length
            }
          </p>
        </div>
      </div>

      {/* Action Items Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {sortedItems.map((item) => (
          <ActionItemCard
            key={item.id}
            actionItem={item}
            onClick={() => navigate(`/actions/${item.id}`)}
          />
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 dark:text-gray-300 mb-4">
            <Search className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-300 mb-2">
            {t("No action items found")}
          </h3>
          <p className="text-gray-600 dark:text-gray-300">
            {t("Try adjusting your search or filters.")}
          </p>
        </div>
      )}
    </div>
  );
};
