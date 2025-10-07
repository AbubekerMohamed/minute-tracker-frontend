import { ReactNode } from "react";

export function Guard({
  can,
  children,
}: {
  can: boolean;
  children: ReactNode;
}) {
  return can ? <>{children}</> : null;
}

