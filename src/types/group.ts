import { User } from "./index";

export interface Group {
  id: string;
  name: string;
  description?: string;
  type?: string;
  users: User[];
}
