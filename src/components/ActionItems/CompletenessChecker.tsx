import React, { useState } from "react";
import { CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { Button, Alert, Tag } from "antd";
import { getTaskCompleteness } from "../../services/api";
import { toast } from "react-hot-toast";

interface CompletenessCheckerProps {
  actionItemId: string;
}

export const CompletenessChecker: React.FC<CompletenessCheckerProps> = ({
  actionItemId,
}) => {
  const [loading, setLoading] = useState(false);
  const [completeness, setCompleteness] = useState<{
    isComplete: boolean;
    missingFields: string[];
    suggestions: string[];
  } | null>(null);

  const handleCheck = async () => {
    setLoading(true);
    try {
      const data = await getTaskCompleteness(actionItemId);
      setCompleteness(data);
    } catch (error) {
      toast.error("Failed to check task completeness");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-4 border border-amber-200">
      <div className="flex items-center gap-2 mb-3">
        <CheckCircle className="w-5 h-5 text-amber-600" />
        <h3 className="font-semibold text-amber-900">Task Completeness</h3>
      </div>

      {completeness ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {completeness.isComplete ? (
              <Tag color="green" icon={<CheckCircle className="w-4 h-4" />}>
                Complete
              </Tag>
            ) : (
              <Tag color="orange" icon={<AlertCircle className="w-4 h-4" />}>
                Incomplete
              </Tag>
            )}
          </div>

          {completeness.missingFields.length > 0 && (
            <Alert
              message="Missing Required Fields"
              description={
                <ul className="list-disc list-inside text-sm">
                  {completeness.missingFields.map((field, index) => (
                    <li key={index} className="capitalize">{field}</li>
                  ))}
                </ul>
              }
              type="warning"
              showIcon
            />
          )}

          {completeness.suggestions.length > 0 && (
            <Alert
              message="Suggestions"
              description={
                <ul className="list-disc list-inside text-sm">
                  {completeness.suggestions.map((suggestion, index) => (
                    <li key={index}>{suggestion}</li>
                  ))}
                </ul>
              }
              type="info"
              showIcon
            />
          )}
        </div>
      ) : (
        <Button
          type="primary"
          size="small"
          icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
          onClick={handleCheck}
          loading={loading}
        >
          Check Completeness
        </Button>
      )}
    </div>
  );
};
