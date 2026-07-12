import React, { useState } from "react";
import { Lightbulb, Loader2, RefreshCw, TrendingUp, AlertTriangle } from "lucide-react";
import { Button, Card, List, Tag, Alert } from "antd";
import { getDepartmentInsights, regenerateDepartmentInsights } from "../../services/api";
import { toast } from "react-hot-toast";

interface InsightsProps {
  departmentId: string;
  canManage?: boolean;
}

interface Insight {
  id: string;
  title: string;
  content: string;
  insightType: string;
  affectedTaskIds: string[];
  generatedAt: string;
}

export const Insights: React.FC<InsightsProps> = ({
  departmentId,
  canManage = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [insights, setInsights] = useState<Insight[]>([]);

  const handleGetInsights = async () => {
    setLoading(true);
    try {
      const data = await getDepartmentInsights(departmentId);
      setInsights(data.insights || []);
    } catch (error) {
      toast.error("Failed to get insights");
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const data = await regenerateDepartmentInsights(departmentId);
      setInsights(data.insights || []);
      toast.success("Insights regenerated");
    } catch (error) {
      toast.error("Failed to regenerate insights");
    } finally {
      setRegenerating(false);
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'risk':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'opportunity':
        return <TrendingUp className="w-5 h-5 text-green-500" />;
      default:
        return <Lightbulb className="w-5 h-5 text-blue-500" />;
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'risk':
        return 'red';
      case 'opportunity':
        return 'green';
      default:
        return 'blue';
    }
  };

  return (
    <Card
      title={
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-blue-600" />
          <span>Cross-Project Insights</span>
        </div>
      }
      extra={
        <div className="flex gap-2">
          <Button
            size="small"
            icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
            onClick={handleGetInsights}
            loading={loading}
          >
            Load
          </Button>
          {canManage && (
            <Button
              size="small"
              icon={regenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              onClick={handleRegenerate}
              loading={regenerating}
            >
              Regenerate
            </Button>
          )}
        </div>
      }
      className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200"
    >
      {insights.length > 0 ? (
        <List
          dataSource={insights}
          renderItem={(insight) => (
            <List.Item>
              <List.Item.Meta
                avatar={getInsightIcon(insight.insightType)}
                title={
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{insight.title}</span>
                    <Tag color={getInsightColor(insight.insightType)}>
                      {insight.insightType}
                    </Tag>
                  </div>
                }
                description={
                  <div className="text-sm text-gray-700">
                    <p>{insight.content}</p>
                    {insight.affectedTaskIds.length > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        Affected tasks: {insight.affectedTaskIds.length}
                      </p>
                    )}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      ) : (
        <Alert
          message="No insights available"
          description="Generate insights to see cross-project analysis and recommendations"
          type="info"
          showIcon
        />
      )}
    </Card>
  );
};
