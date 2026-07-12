import React, { useState } from "react";
import { FileText, Loader2, RefreshCw } from "lucide-react";
import { Button, Card, Alert } from "antd";
import { getExecutiveSummary, regenerateExecutiveSummary } from "../../services/api";
import { toast } from "react-hot-toast";

interface ExecutiveSummaryProps {
  meetingId: string;
  canManage?: boolean;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  meetingId,
  canManage = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [summary, setSummary] = useState<{
    summary: string;
    keyDecisions: string[];
    risks: string[];
    nextSteps: string[];
  } | null>(null);

  const handleGetSummary = async () => {
    setLoading(true);
    try {
      const data = await getExecutiveSummary(meetingId);
      setSummary(data);
    } catch (error) {
      toast.error("Failed to get executive summary");
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const data = await regenerateExecutiveSummary(meetingId);
      setSummary(data);
      toast.success("Executive summary regenerated");
    } catch (error) {
      toast.error("Failed to regenerate executive summary");
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <Card
      title={
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          <span>Executive Summary</span>
        </div>
      }
      extra={
        canManage && (
          <Button
            size="small"
            icon={regenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            onClick={handleRegenerate}
            loading={regenerating}
          >
            Regenerate
          </Button>
        )
      }
      className="bg-gradient-to-br from-indigo-50 to-purple-50 border-indigo-200"
    >
      {summary ? (
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">Summary</h4>
            <p className="text-gray-700 text-sm">{summary.summary}</p>
          </div>

          {summary.keyDecisions.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Key Decisions</h4>
              <ul className="list-disc list-inside text-sm text-gray-700">
                {summary.keyDecisions.map((decision, index) => (
                  <li key={index}>{decision}</li>
                ))}
              </ul>
            </div>
          )}

          {summary.risks.length > 0 && (
            <Alert
              message="Risks Identified"
              description={
                <ul className="list-disc list-inside text-sm">
                  {summary.risks.map((risk, index) => (
                    <li key={index}>{risk}</li>
                  ))}
                </ul>
              }
              type="warning"
              showIcon
            />
          )}

          {summary.nextSteps.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Next Steps</h4>
              <ul className="list-disc list-inside text-sm text-gray-700">
                {summary.nextSteps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <Button
          type="primary"
          icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
          onClick={handleGetSummary}
          loading={loading}
        >
          Generate Executive Summary
        </Button>
      )}
    </Card>
  );
};
