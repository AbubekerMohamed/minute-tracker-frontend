import React, { useState, useEffect } from "react";
import { Search, Filter } from "lucide-react";
import { ActionItemCard } from "../components/ActionItems/ActionItemCard";
import { ActionItem } from "../types";
import AppLoader from "../components/Common/Loader";
import { useNavigate } from "react-router-dom";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTranslation } from "react-i18next";

export const ActionItems: React.FC = () => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  // no local creation of action items here; admin must create via meeting form
  const navigate = useNavigate();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const backendBaseUrl =
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

  useEffect(() => {
    authFetch("/api/action-items")
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data: ActionItem[]) =>
        setActionItems(Array.isArray(data) ? data : [])
      )
      .finally(() => setLoading(false));
  }, [backendBaseUrl]);

  const { user } = useAuth();

  // Apply role-based visibility: editors only see items assigned to them; viewers and admin see all
  const visibleItems =
    user?.role === "editor"
      ? actionItems.filter((it) => it.assignees?.some((a) => a.id === user.id))
      : actionItems;

  const filteredItems = visibleItems.filter((item) => {
    const matchesSearch =
      item.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.assignees &&
        item.assignees.some((a) =>
          a.name.toLowerCase().includes(searchTerm.toLowerCase())
        ));

    // Enhanced status matching: include client-side overdue calculation
    let matchesStatus = false;
    if (statusFilter === "all") {
      matchesStatus = true;
    } else if (statusFilter === "overdue") {
      // Check both database status and client-side overdue calculation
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

  // Action items are created via the Meeting form; editing happens in the details view.

  const handleViewDetails = (item: ActionItem) => {
    navigate(`/actions/${item.id}`);
  };

  if (loading) return <AppLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder={t("Search action items...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
          <div className="flex space-x-2">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent appearance-none bg-white"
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
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">{t("All Priorities")}</option>
              <option value="low">{t("Low")}</option>
              <option value="medium">{t("Medium")}</option>
              <option value="high">{t("High")}</option>
              <option value="critical">{t("Critical")}</option>
            </select>
          </div>
        </div>
        {/* Creation of action items moved to the Meeting form. No New Action Item button here. */}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">{t("Total")}</p>
          <p className="text-2xl font-bold text-gray-900">
            {visibleItems.length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">{t("In Progress")}</p>
          <p className="text-2xl font-bold text-teal-600">
            {
              visibleItems.filter((item) => item.status === "in-progress")
                .length
            }
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">{t("Completed")}</p>
          <p className="text-2xl font-bold text-green-600">
            {visibleItems.filter((item) => item.status === "completed").length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">{t("Overdue")}</p>
          <p className="text-2xl font-bold text-red-600">
            {
              visibleItems.filter((item) => {
                const isOverdueByStatus = item.status === "overdue";
                const isOverdueByDeadline =
                  new Date(item.deadline) < new Date() &&
                  item.status !== "completed";
                return isOverdueByStatus || isOverdueByDeadline;
              }).length
            }
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">{t("Not Started")}</p>
          <p className="text-2xl font-bold text-gray-600">
            {
              visibleItems.filter((item) => item.status === "not-started")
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
            onClick={() => handleViewDetails(item)}
          />
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Search className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t("No action items found")}
          </h3>
          <p className="text-gray-600">
            {t("Try adjusting your search or filters.")}
          </p>
        </div>
      )}
    </div>
  );
};
