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
  const { user, loading: authLoading } = useAuth();
  // Users are fetched by the form as needed (department-based and all-system lists)
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin,
  );

  // Redirect non-super-admins only once auth has resolved
  useEffect(() => {
    if (authLoading) return;
    if (user && !isSuperAdmin) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, isSuperAdmin, authLoading, navigate]);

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
            (data as unknown as { alsoInAttendance: string[] })
              .alsoInAttendance,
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
          `Error creating meeting: ${errorData.message || "Unknown error"}`,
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

  // Wait for auth to resolve before deciding what to render
  if (authLoading || !user) {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--form-bg)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--form-bg)]">
        <div className="text-center">
          <h1 className="text-xl font-bold text-red-600 mb-3">Access Denied</h1>
          <p className="text-sm text-gray-500">
            You need admin privileges to access this page.
          </p>
        </div>
      </div>
    );
  }

  if (dataLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--form-bg)]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-3 text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AdminMeetingForm
      groups={groups as Group[]}
      onSave={handleSave}
      onCancel={handleCancel}
      loading={loading}
      submitButtonText="Create Meeting"
      title="Create Meeting"
      breadcrumbs={[
        { label: "Meetings", href: "/meetings" },
        { label: "New Meeting" },
      ]}
    />
  );
};

export default AdminCreateMeeting;
