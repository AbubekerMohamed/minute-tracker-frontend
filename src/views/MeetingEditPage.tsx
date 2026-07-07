import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { User } from "../types";
import PageLoader from "../components/Common/PageLoader";
import { MeetingDetails } from "./MeetingDetails";
import { authFetch } from "../services/api";
import { filterAssignableUsers } from "../utils/userFilter";

export const MeetingEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    authFetch(`/api/users`)
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data) => setUsers(filterAssignableUsers(Array.isArray(data) ? data : [])))
      .finally(() => setLoading(false));
  }, [id]);

  const location = useLocation();
  const isEditing = location.pathname.endsWith("/edit");

  if (loading) return <PageLoader />;

  return (
    <>
      {id ? (
        <MeetingDetails
          meetingId={id}
          users={users}
          onBack={() => navigate(-1)}
          initialMode={isEditing ? "edit" : "view"}
        />
      ) : (
        <div className="p-8">Invalid meeting</div>
      )}
    </>
  );
};

export default MeetingEditPage;
