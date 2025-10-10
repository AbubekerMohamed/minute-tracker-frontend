/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import {
  UseFormWatch,
  UseFormSetValue,
  FieldArrayWithId,
} from "react-hook-form";

type Props = {
  fields: FieldArrayWithId<any, "documents", "id">[];
  watch: UseFormWatch<any>;
  setValue: UseFormSetValue<any>;
  isAdmin: boolean;
  remove?: (idx: number) => void;
};

const DocumentsPanel: React.FC<Props> = ({
  fields,
  watch,
  setValue,
  isAdmin,
  remove,
}) => {
  return (
    <div>
      {(fields || []).map((d, i) => (
        <div
          key={d.id || i}
          className="bg-white dark:bg-gray-800 p-3 border rounded"
        >
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Document title"
              value={(watch(`documents.${i}.title`) as string) || ""}
              onChange={(e) =>
                isAdmin && setValue(`documents.${i}.title`, e.target.value)
              }
              className="flex-1 border rounded px-2 py-1 dark:bg-gray-700 dark:text-gray-300"
              readOnly={!isAdmin}
            />
            {isAdmin ? (
              <button
                type="button"
                onClick={() => remove && remove(i)}
                className="text-red-500 dark:text-red-500"
              >
                Remove
              </button>
            ) : null}
          </div>
          <div className="mt-2">
            <textarea
              value={(watch(`documents.${i}.description`) as string) || ""}
              onChange={(e) =>
                isAdmin &&
                setValue(`documents.${i}.description`, e.target.value)
              }
              placeholder="Description"
              className="w-full border rounded px-2 py-1 dark:bg-gray-700 dark:text-gray-300"
              readOnly={!isAdmin}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default DocumentsPanel;
