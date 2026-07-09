import React, { useState, useEffect } from "react";
import type { RecurringTaskConfig as RecurringTaskConfigType } from "../../types";
import { authFetch } from "../../services/api";
import { Button, Select, DatePicker, InputNumber, Modal } from "antd";
import { Calendar, Clock, Repeat } from "lucide-react";
import dayjs from "dayjs";
import { toast } from "react-hot-toast";

interface RecurringTaskConfigProps {
  existingConfig?: RecurringTaskConfigType;
  onSave?: (config: RecurringTaskConfigType) => void;
}

export const RecurringTaskConfig: React.FC<RecurringTaskConfigProps> = ({
  existingConfig,
  onSave,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    frequency: "weekly" as "daily" | "weekly" | "monthly" | "yearly",
    interval: 1,
    nextRun: dayjs().add(1, "week").toISOString(),
  });

  useEffect(() => {
    if (existingConfig) {
      setFormData({
        frequency: existingConfig.frequency as any,
        interval: existingConfig.interval,
        nextRun: existingConfig.nextRun,
      });
    }
  }, [existingConfig]);

  const handleSave = async () => {
    try {
      const res = await authFetch("/api/recurring-task-configs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        const config = await res.json();
        toast.success("Recurring task configuration saved");
        setIsModalOpen(false);
        if (onSave) onSave(config);
      } else {
        toast.error("Failed to save recurring task configuration");
      }
    } catch (error) {
      toast.error("Failed to save recurring task configuration");
    }
  };

  const calculateNextRun = () => {
    const now = dayjs();
    let nextRun = now;

    switch (formData.frequency) {
      case "daily":
        nextRun = now.add(formData.interval, "day");
        break;
      case "weekly":
        nextRun = now.add(formData.interval, "week");
        break;
      case "monthly":
        nextRun = now.add(formData.interval, "month");
        break;
      case "yearly":
        nextRun = now.add(formData.interval, "year");
        break;
    }

    return nextRun.format("MMM D, YYYY");
  };

  return (
    <div className="space-y-2">
      {existingConfig ? (
        <div className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-100 dark:border-slate-800">
          <Repeat className="w-4 h-4 text-slate-400" />
          <div className="flex-1">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Every {formData.interval} {formData.frequency}
            </div>
            <div className="text-[10px] text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Next run: {dayjs(existingConfig.nextRun).format("MMM D, YYYY")}
            </div>
          </div>
          <Button
            size="small"
            onClick={() => setIsModalOpen(true)}
            className="text-[10px]"
          >
            Edit
          </Button>
        </div>
      ) : (
        <Button
          size="small"
          onClick={() => setIsModalOpen(true)}
          icon={<Repeat className="w-3 h-3" />}
          className="text-[10px]"
        >
          Set Recurring
        </Button>
      )}

      <Modal
        title="Recurring Task Configuration"
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        okText="Save Configuration"
      >
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Frequency
            </label>
            <Select
              value={formData.frequency}
              onChange={(value) => setFormData({ ...formData, frequency: value })}
              className="w-full"
              options={[
                { value: "daily", label: "Daily" },
                { value: "weekly", label: "Weekly" },
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly" },
              ]}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Interval
            </label>
            <InputNumber
              value={formData.interval}
              onChange={(value) => setFormData({ ...formData, interval: value || 1 })}
              min={1}
              max={365}
              className="w-full"
            />
            <div className="text-[10px] text-slate-400 mt-1">
              Repeat every {formData.interval} {formData.frequency}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Next Run Date
            </label>
            <DatePicker
              value={dayjs(formData.nextRun)}
              onChange={(date) =>
                setFormData({
                  ...formData,
                  nextRun: date ? date.toISOString() : formData.nextRun,
                })
              }
              className="w-full"
            />
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-100 dark:border-blue-800">
            <div className="text-[11px] text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Calculated next run: {calculateNextRun()}</span>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
