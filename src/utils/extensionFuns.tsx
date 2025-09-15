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
