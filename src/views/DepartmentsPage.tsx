import { useParams } from "react-router-dom";
import Departments from "./Departments";

export default function DepartmentsPage() {
  // No params needed; Departments will list top-level and allow drill-down
  useParams();
  return <Departments />;
}
