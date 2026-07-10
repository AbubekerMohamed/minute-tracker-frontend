import React, { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Building2,
  Users,
  Pencil,
  Settings,
} from "lucide-react";

export interface DepartmentNode {
  id: string;
  name: string;
  parentId?: string | null;
  path?: string;
  depth?: number;
  createdAt?: string;
  children?: DepartmentNode[];
  memberships?: { user: { name: string; id: string } }[];
  _count?: { memberships: number; children: number };
}

interface DepartmentTreeProps {
  departments: DepartmentNode[];
  onDepartmentClick?: (department: DepartmentNode) => void;
  onEditClick?: (department: DepartmentNode, e: React.MouseEvent) => void;
  onManageClick?: (department: DepartmentNode, e: React.MouseEvent) => void;
  className?: string;
  /** If true, all nodes start expanded */
  defaultExpanded?: boolean;
}

/** Build a nested tree from a flat array using parentId links */
function buildTree(flatDepartments: DepartmentNode[]): DepartmentNode[] {
  const map = new Map<string, DepartmentNode>();
  const roots: DepartmentNode[] = [];

  flatDepartments.forEach((dept) => {
    map.set(dept.id, { ...dept, children: [] });
  });

  flatDepartments.forEach((dept) => {
    const node = map.get(dept.id)!;
    if (dept.parentId && map.has(dept.parentId)) {
      const parent = map.get(dept.parentId)!;
      parent.children!.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export const DepartmentTree: React.FC<DepartmentTreeProps> = ({
  departments,
  onDepartmentClick,
  onEditClick,
  onManageClick,
  className = "",
  defaultExpanded = false,
}) => {
  const treeData = buildTree(departments);

  /** Collect all ids for default-expanded state */
  const allIds = departments.map((d) => d.id);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    defaultExpanded ? new Set(allIds) : new Set(),
  );

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const renderNode = (
    node: DepartmentNode,
    level: number = 0,
  ): React.ReactNode => {
    const hasChildren =
      (node.children && node.children.length > 0) ||
      (node._count?.children ?? 0) > 0;
    const isExpanded = expandedIds.has(node.id);
    const memberCount =
      node._count?.memberships ?? node.memberships?.length ?? 0;

    return (
      <div key={node.id} className="select-none">
        <div
          className={`group flex items-center gap-1.5 py-2 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 cursor-pointer transition-colors`}
          style={{ paddingLeft: `${level * 20 + 12}px` }}
          onClick={() => onDepartmentClick?.(node)}
        >
          {/* Expand / collapse toggle */}
          {hasChildren ? (
            <button
              className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors shrink-0"
              onClick={(e) => toggleExpand(node.id, e)}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </button>
          ) : (
            <div className="w-5 shrink-0" />
          )}

          {/* Icon */}
          <div className="p-1.5 bg-blue-50 dark:bg-blue-900/30 rounded-md shrink-0">
            <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>

          {/* Name + member count */}
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
              {node.name}
            </span>
            {memberCount > 0 && (
              <div className="flex items-center gap-1 text-xs text-slate-400 shrink-0">
                <Users className="w-3 h-3" />
                <span>{memberCount}</span>
              </div>
            )}
            {hasChildren && (
              <span className="text-xs text-slate-400 font-medium shrink-0">
                {node.children?.length ?? node._count?.children} sub
              </span>
            )}
          </div>

          {/* Action buttons — visible on hover */}
          {(onEditClick || onManageClick) && (
            <div
              className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {onEditClick && (
                <button
                  onClick={(e) => onEditClick(node, e)}
                  className="p-1.5 rounded text-slate-400 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 transition-colors"
                  title="Edit department"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {onManageClick && (
                <button
                  onClick={(e) => onManageClick(node, e)}
                  className="p-1.5 rounded text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                  title="Manage members"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Children */}
        {hasChildren &&
          isExpanded &&
          node.children &&
          node.children.length > 0 && (
            <div>
              {node.children.map((child) => renderNode(child, level + 1))}
            </div>
          )}
      </div>
    );
  };

  if (treeData.length === 0) {
    return (
      <div className={`text-center py-8 text-slate-400 ${className}`}>
        <Building2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No departments found</p>
      </div>
    );
  }

  return (
    <div className={`space-y-0.5 ${className}`}>
      {treeData.map((node) => renderNode(node, 0))}
    </div>
  );
};
