import React, { useState } from "react";
import { ChevronRight, ChevronDown, Building2, Users } from "lucide-react";

interface Department {
  id: string;
  name: string;
  parentId?: string | null;
  path: string;
  depth: number;
  children?: Department[];
  memberships?: { user: { name: string; id: string } }[];
}

interface DepartmentTreeProps {
  departments: Department[];
  onDepartmentClick?: (department: Department) => void;
  className?: string;
}

export const DepartmentTree: React.FC<DepartmentTreeProps> = ({
  departments,
  onDepartmentClick,
  className = "",
}) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Build tree structure from flat list
  const buildTree = (flatDepartments: Department[]): Department[] => {
    const map = new Map<string, Department>();
    const roots: Department[] = [];

    // First pass: create map
    flatDepartments.forEach(dept => {
      map.set(dept.id, { ...dept, children: [] });
    });

    // Second pass: build hierarchy
    flatDepartments.forEach(dept => {
      const node = map.get(dept.id)!;
      if (dept.parentId && map.has(dept.parentId)) {
        const parent = map.get(dept.parentId)!;
        parent.children!.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  };

  const treeData = buildTree(departments);

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const renderNode = (node: Department, level: number = 0): React.ReactNode => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedIds.has(node.id);
    const memberCount = node.memberships?.length || 0;

    return (
      <div key={node.id} className="select-none">
        <div
          className={`flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 cursor-pointer transition-colors ${
            level > 0 ? "ml-4" : ""
          }`}
          onClick={() => {
            if (hasChildren) {
              toggleExpand(node.id);
            }
            onDepartmentClick?.(node);
          }}
        >
          {hasChildren ? (
            <button
              className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(node.id);
              }}
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
            </button>
          ) : (
            <div className="w-5" />
          )}

          <div className="p-1.5 bg-blue-50 dark:bg-blue-900/30 rounded-md">
            <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                {node.name}
              </span>
              {memberCount > 0 && (
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <Users className="w-3 h-3" />
                  <span>{memberCount}</span>
                </div>
              )}
            </div>
          </div>

          {hasChildren && (
            <span className="text-xs text-slate-400 font-medium">
              {node.children!.length}
            </span>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div className="mt-1">
            {node.children!.map(child => renderNode(child, level + 1))}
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
    <div className={`space-y-1 ${className}`}>
      {treeData.map(node => renderNode(node))}
    </div>
  );
};
