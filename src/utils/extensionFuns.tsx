export const isActive = (path: string, itemId: string): boolean => {
  // Normalize the path and itemId by removing leading/trailing slashes
  const normalizedPath = path.replace(/^\/|\/$/g, "");
  const normalizedItemId = itemId.replace(/^\/|\/$/g, "");

  // Check for exact match or prefix match with both singular and plural forms
  const singular = normalizedItemId;
  const plural = `${singular}s`; // Simple pluralization (add 's')

  // Special cases for irregular plurals (optional - add more as needed)
  const irregularPlurals: Record<string, string> = {
    person: "people",
    child: "children",
    man: "men",
    woman: "women",
    // Add other irregular plurals your app uses
  };

  const pluralForm = irregularPlurals[singular] || plural;

  // Check if path starts with either singular or plural form
  return (
    normalizedPath.startsWith(singular) ||
    normalizedPath.startsWith(pluralForm) ||
    // Also check for routes that might have the item as a segment
    normalizedPath.includes(`/${singular}/`) ||
    normalizedPath.includes(`/${pluralForm}/`)
  );
};

export const getProgressColor = (progress: number, status: string) => {
  if (status === "completed") return "bg-green-600";
  if (status === "overdue") return "bg-red-600";
  if (progress >= 75) return "bg-green-600";
  if (progress >= 50) return "bg-yellow-600";
  if (progress >= 25) return "bg-blue-600";
  return "bg-gray-600";
};

export const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "critical":
      return "bg-purple-100 text-purple-800";
    case "high":
      return "bg-red-100 text-red-800";
    case "medium":
      return "bg-yellow-100 text-yellow-800";
    case "low":
      return "bg-green-100 text-green-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800";
    case "in-progress":
      return "bg-blue-100 text-blue-800";
    case "overdue":
      return "bg-red-100 text-red-800";
    case "not-started":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const getMeetingStatusColor = (status: string) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800";
    case "scheduled":
      return "bg-blue-100 text-blue-800";
    case "cancelled":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};
