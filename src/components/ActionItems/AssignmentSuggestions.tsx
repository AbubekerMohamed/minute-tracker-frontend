import React, { useState } from "react";
import { Users, Loader2, UserCheck } from "lucide-react";
import { Button, List, Tag } from "antd";
import { getAssignmentSuggestions } from "../../services/api";
import { toast } from "react-hot-toast";
import { UserAvatar } from "../Common/UserAvatar";

interface AssignmentSuggestionsProps {
  actionItemId: string;
  currentAssignees?: Array<{ id: string; name: string; email: string }>;
  onAssign?: (userId: string) => void;
  canManage?: boolean;
}

interface Suggestion {
  userId: string;
  name: string;
  email: string;
  score: number;
  reason: string;
}

export const AssignmentSuggestions: React.FC<AssignmentSuggestionsProps> = ({
  actionItemId,
  currentAssignees = [],
  onAssign,
  canManage = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const handleGetSuggestions = async () => {
    setLoading(true);
    try {
      const data = await getAssignmentSuggestions(actionItemId);
      setSuggestions(data.suggestions || []);
      toast.success("Assignment suggestions generated");
    } catch (error) {
      toast.error("Failed to get assignment suggestions");
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = (userId: string) => {
    onAssign?.(userId);
    setSuggestions(suggestions.filter((s) => s.userId !== userId));
  };

  const currentAssigneeIds = new Set(currentAssignees.map((a) => a.id));
  const filteredSuggestions = suggestions.filter(
    (s) => !currentAssigneeIds.has(s.userId)
  );

  if (!canManage) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200">
      <div className="flex items-center gap-2 mb-3">
        <Users className="w-5 h-5 text-blue-600" />
        <h3 className="font-semibold text-blue-900">AI Assignment Suggestions</h3>
      </div>

      {filteredSuggestions.length > 0 ? (
        <List
          dataSource={filteredSuggestions}
          renderItem={(suggestion) => (
            <List.Item
              actions={[
                <Button
                  type="primary"
                  size="small"
                  icon={<UserCheck className="w-4 h-4" />}
                  onClick={() => handleAssign(suggestion.userId)}
                >
                  Assign
                </Button>,
              ]}
            >
              <List.Item.Meta
                avatar={<UserAvatar name={suggestion.name} />}
                title={
                  <div className="flex items-center gap-2">
                    <span>{suggestion.name}</span>
                    <Tag color="blue">{suggestion.score}% match</Tag>
                  </div>
                }
                description={
                  <div className="text-sm text-gray-600">{suggestion.reason}</div>
                }
              />
            </List.Item>
          )}
        />
      ) : (
        <Button
          type="primary"
          size="small"
          icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
          onClick={handleGetSuggestions}
          loading={loading}
        >
          Get Assignment Suggestions
        </Button>
      )}
    </div>
  );
};
