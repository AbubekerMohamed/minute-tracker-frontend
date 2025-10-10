import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Group, User } from "../types";
import AppLoader from "../components/Common/Loader";
import { Plus, Edit3 } from "lucide-react";

export default function GroupsList() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    api
      .get("/api/groups")
      .then((res) => {
        if (mounted) setGroups(res.data);
      })
      .catch((err) => console.error(err))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <AppLoader />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-300">
            Groups
          </h2>
          <p className="text-sm text-gray-600">
            Manage team groups and members
          </p>
        </div>
        <Link
          to="/groups/create"
          className="inline-flex items-center gap-2 bg-teal-600 text-white dark:bg-teal-600 dark:text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="font-medium">New Group</span>
        </Link>
      </div>

      <div className="grid gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Members
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200">
                {groups.map((g) => (
                  <tr key={g.id} className="hover:bg-gray-50">
                    <td
                      className="px-6 py-4 font-medium cursor-pointer"
                      onClick={() => navigate(`/groups/${g.id}/edit`)}
                    >
                      <div className="text-gray-900 dark:text-gray-300">
                        {g.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {g.description || ""}
                      </div>
                    </td>
                    <td className="px-6 py-4">{g.type || "-"}</td>
                    <td className="px-6 py-4">
                      {g.users && g.users.length > 0 ? (
                        <div className="flex items-center">
                          <div className="flex -space-x-2">
                            {g.users.slice(0, 5).map((u: User) => (
                              <img
                                key={u.id}
                                src={
                                  u.avatar ||
                                  "/assets/images/zamzam_icon_transparent.png"
                                }
                                alt={u.name}
                                title={u.name}
                                className="h-8 w-8 rounded-full border-2 border-white shadow-sm object-cover"
                              />
                            ))}
                          </div>
                          {g.users.length > 5 && (
                            <span className="ml-3 text-sm text-gray-600 dark:text-gray-300">
                              +{g.users.length - 5} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-300">
                          No members
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        to={`/groups/${g.id}/edit`}
                        className="inline-flex items-center gap-2 text-teal-600 hover:text-teal-700"
                      >
                        <Edit3 className="h-4 w-4" />
                        <span className="text-sm font-medium">Edit</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
