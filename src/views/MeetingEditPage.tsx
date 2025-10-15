import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { User } from "../types";
import AppLoader from "../components/Common/Loader";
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

  if (loading) return <AppLoader />;

  return (
    <div className="p-8 mx-auto bg-white dark:bg-gray-800">
      {id ? (
        <MeetingDetails
          meetingId={id}
          users={users}
          onBack={() => navigate(-1)}
        />
      ) : (
        <div>Invalid meeting</div>
      )}
    </div>
  );
};

export default MeetingEditPage;
