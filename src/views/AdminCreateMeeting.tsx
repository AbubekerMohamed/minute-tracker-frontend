import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AdminMeetingForm,
  AdminMeetingFormInput,
} from "../components/Meetings/AdminMeetingForm";
import { User, Group } from "../types";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";

const AdminCreateMeeting: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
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
        const [usersRes, groupsRes] = await Promise.all([
          authFetch("/api/users"),
          authFetch("/api/groups"),
        ]);

        if (usersRes.ok) {
          const usersData = await usersRes.json();
          setUsers(usersData);
        }

        if (groupsRes.ok) {
          const groupsData = await groupsRes.json();
          setGroups(groupsData);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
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
          alsoInAttendance: Array.isArray((data as any).alsoInAttendance)
            ? (data as any).alsoInAttendance
            : [],
        }),
      });

      if (response.ok) {
        const createdMeeting = await response.json();
        console.log("Meeting created successfully:", createdMeeting);
        navigate("/meetings");
      } else {
        const errorData = await response.json();
        console.error("Error creating meeting:", errorData);
        alert(
          `Error creating meeting: ${errorData.message || "Unknown error"}`
        );
      }
    } catch (error) {
      console.error("Error creating meeting:", error);
      alert("Error creating meeting. Please try again.");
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
      <div className="container mx-auto px-4 py-8 bg-white dark:bg-gray-800">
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
      <div className="container mx-auto px-4 py-8 bg-white dark:bg-gray-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 bg-white dark:bg-gray-800">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Create Meeting Appointment
          </h1>
          <p className="text-gray-600">
            Create a new meeting appointment for attendees. This will send
            notifications to all selected attendees.
          </p>
        </div>

        <AdminMeetingForm
          users={users}
          groups={groups}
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
