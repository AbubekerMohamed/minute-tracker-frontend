import React, { useState } from "react";
import { Gauge, Loader2, RefreshCw } from "lucide-react";
import { Button, Progress, Alert } from "antd";
import { getReadinessScores, updateReadinessScores } from "../../services/api";
import { toast } from "react-hot-toast";

interface ReadinessCheckerProps {
  actionItemId: string;
  onScoresUpdate?: () => void;
}

export const ReadinessChecker: React.FC<ReadinessCheckerProps> = ({
  actionItemId,
  onScoresUpdate,
}) => {
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [scores, setScores] = useState<{
    readinessScore: number;
    clarityScore: number;
    auditabilityScore: number;
    suggestions: string[];
  } | null>(null);

  const handleGetScores = async () => {
    setLoading(true);
    try {
      const data = await getReadinessScores(actionItemId);
      setScores(data);
    } catch (error) {
      toast.error("Failed to get readiness scores");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateScores = async () => {
    setUpdating(true);
    try {
      const data = await updateReadinessScores(actionItemId);
      setScores(data);
      onScoresUpdate?.();
      toast.success("Readiness scores updated");
    } catch (error) {
      toast.error("Failed to update readiness scores");
    } finally {
      setUpdating(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "#52c41a";
    if (score >= 60) return "#faad14";
    return "#ff4d4f";
  };

  return (
    <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg p-4 border border-emerald-200">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Gauge className="w-5 h-5 text-emerald-600" />
          <h3 className="font-semibold text-emerald-900">Task Readiness</h3>
        </div>
        <Button
          size="small"
          icon={updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          onClick={handleUpdateScores}
          loading={updating}
        >
          Update
        </Button>
      </div>

      {scores ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: getScoreColor(scores.readinessScore) }}>
                {scores.readinessScore}
              </div>
              <div className="text-xs text-gray-600">Readiness</div>
              <Progress
                percent={scores.readinessScore}
                strokeColor={getScoreColor(scores.readinessScore)}
                showInfo={false}
                size="small"
              />
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: getScoreColor(scores.clarityScore) }}>
                {scores.clarityScore}
              </div>
              <div className="text-xs text-gray-600">Clarity</div>
              <Progress
                percent={scores.clarityScore}
                strokeColor={getScoreColor(scores.clarityScore)}
                showInfo={false}
                size="small"
              />
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: getScoreColor(scores.auditabilityScore) }}>
                {scores.auditabilityScore}
              </div>
              <div className="text-xs text-gray-600">Auditability</div>
              <Progress
                percent={scores.auditabilityScore}
                strokeColor={getScoreColor(scores.auditabilityScore)}
                showInfo={false}
                size="small"
              />
            </div>
          </div>

          {scores.suggestions.length > 0 && (
            <Alert
              message="Suggestions for improvement"
              description={
                <ul className="list-disc list-inside text-sm">
                  {scores.suggestions.map((suggestion, index) => (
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
          icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gauge className="w-4 h-4" />}
          onClick={handleGetScores}
          loading={loading}
        >
          Check Readiness
        </Button>
      )}
    </div>
  );
};
