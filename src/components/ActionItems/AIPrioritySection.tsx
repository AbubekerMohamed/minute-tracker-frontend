import React, { useState } from "react";
import { Brain, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { Button } from "antd";
import {
  generateAIPriority,
  approveAIPriority,
  rejectAIPriority,
} from "../../services/api";
import { toast } from "react-hot-toast";

interface AIPrioritySectionProps {
  actionItemId: string;
  aiPriority?: string;
  aiPriorityApproved?: boolean;
  priorityReasoning?: string;
  onPriorityUpdate?: () => void;
  canManage?: boolean;
}

export const AIPrioritySection: React.FC<AIPrioritySectionProps> = ({
  actionItemId,
  aiPriority,
  aiPriorityApproved,
  priorityReasoning,
  onPriorityUpdate,
  canManage = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      await generateAIPriority(actionItemId);
      toast.success("AI priority generated successfully");
      onPriorityUpdate?.();
    } catch (error) {
      toast.error("Failed to generate AI priority");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setApproving(true);
    try {
      await approveAIPriority(actionItemId);
      toast.success("AI priority approved");
      onPriorityUpdate?.();
    } catch (error) {
      toast.error("Failed to approve AI priority");
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    setApproving(true);
    try {
      await rejectAIPriority(actionItemId);
      toast.success("AI priority rejected");
      onPriorityUpdate?.();
    } catch (error) {
      toast.error("Failed to reject AI priority");
    } finally {
      setApproving(false);
    }
  };

  if (!aiPriority && !canManage) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4 border border-purple-200">
      <div className="flex items-center gap-2 mb-3">
        <Brain className="w-5 h-5 text-purple-600" />
        <h3 className="font-semibold text-purple-900">AI Priority Analysis</h3>
      </div>

      {aiPriority ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm text-gray-600">AI Suggested Priority:</span>
              <span className="ml-2 font-semibold text-purple-700 capitalize">
                {aiPriority}
              </span>
            </div>
            {aiPriorityApproved ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <XCircle className="w-5 h-5 text-orange-500" />
            )}
          </div>

          {priorityReasoning && (
            <div className="bg-white rounded p-3 text-sm text-gray-700">
              <strong>Reasoning:</strong> {priorityReasoning}
            </div>
          )}

          {!aiPriorityApproved && canManage && (
            <div className="flex gap-2">
              <Button
                type="primary"
                size="small"
                icon={<CheckCircle className="w-4 h-4" />}
                onClick={handleApprove}
                loading={approving}
              >
                Approve
              </Button>
              <Button
                size="small"
                icon={<XCircle className="w-4 h-4" />}
                onClick={handleReject}
                loading={approving}
              >
                Reject
              </Button>
            </div>
          )}
        </div>
      ) : (
        canManage && (
          <Button
            type="primary"
            size="small"
            icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            onClick={handleGenerate}
            loading={loading}
          >
            Generate AI Priority
          </Button>
        )
      )}
    </div>
  );
};
