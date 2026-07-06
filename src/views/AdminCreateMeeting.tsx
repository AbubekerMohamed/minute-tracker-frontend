import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AdminMeetingForm,
  AdminMeetingFormInput,
} from "../components/Meetings/AdminMeetingForm";
import { Group } from "../types";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import toast from "react-hot-toast";

const AdminCreateMeeting: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Users are fetched by the form as needed (department-based and all-system lists)
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  // Redirect if not super-admin (department admin checks require department context)
  useEffect(() => {
    const isSuperAdmin = Boolean(
      (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
    );
    if (user && !isSuperAdmin) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const groupsRes = await authFetch("/api/groups");

        if (groupsRes.ok) {
          const groupsData = await groupsRes.json();
          setGroups(groupsData);
        }
      } catch {
        // console.error("Error fetching data:", error);
      } finally {
        setDataLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSave = async (data: AdminMeetingFormInput) => {
    setLoading(true);
    try {
      const response = await authFetch("/api/meetings/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          // ensure arrays exist
          attendees: Array.isArray(data.attendees) ? data.attendees : [],
          alsoInAttendance: Array.isArray(
            (data as unknown as { alsoInAttendance: string[] }).alsoInAttendance
          )
            ? (data as unknown as { alsoInAttendance: string[] })
                .alsoInAttendance
            : [],
        }),
      });

      if (response.ok) {
        toast.success("Meeting created successfully!");
        navigate("/meetings");
      } else {
        const errorData = await response.json();
        // console.error("Error creating meeting:", errorData);
        toast.error(
          `Error creating meeting: ${errorData.message || "Unknown error"}`
        );
      }
    } catch {
      toast.error("Failed to create meeting. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate("/meetings");
  };

  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  if (!user || !isSuperAdmin) {
    return (
      <div className="container mx-auto px-4 py-8 bg-[var(--theme-surface)] dark:bg-gray-800">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You need admin privileges to access this page.
          </p>
        </div>
      </div>
    );
  }

  if (dataLoading) {
    return (
      <div className="container mx-auto px-4 py-8 bg-[var(--theme-surface)] dark:bg-gray-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 bg-[var(--theme-surface)] dark:bg-gray-800">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-300 mb-2">
            Create Meeting Appointment
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Create a new meeting appointment for attendees. This will send
            notifications to all selected attendees.
          </p>
        </div>

        <AdminMeetingForm
          groups={groups as Group[]}
          onSave={handleSave}
          onCancel={handleCancel}
          loading={loading}
          submitButtonText="Create Meeting"
        />
      </div>
    </div>
  );
};

export default AdminCreateMeeting;
