import { useRef } from "react";
import CustomField from "@/models/customField";
import showToast from "@/utils/toast";
import { useModal } from "@/hooks/useModal";
import ModalWrapper from "@/components/ModalWrapper";
import EditFieldModal from "./EditFieldModal";
import { Trash } from "@phosphor-icons/react";
import { titleCase } from "text-case";

/**
 * A row component for displaying a custom field definition
 * @param {Object} props
 * @param {Object} props.field - The custom field definition to display
 * @param {Function} props.onRefresh - A function to call when the field is refreshed
 * @returns {JSX.Element} A JSX element for displaying the field
 */
export default function FieldRow({ field, onRefresh }) {
  const rowRef = useRef(null);
  const { isOpen, openModal, closeModal } = useModal();

  const handleDelete = async () => {
    if (!field.id) return;
    if (
      !window.confirm(
        `Are you sure you want to delete the field "${field.displayLabel}"?\nThis will remove this field from all user profiles. This action is irreversible.`
      )
    )
      return false;

    try {
      const { success, error } = await CustomField.delete(field.id);
      if (success) {
        rowRef?.current?.remove();
        showToast("Field deleted successfully", "success", { clear: true });
        if (onRefresh) onRefresh();
      } else {
        showToast(error || "Failed to delete field", "error", { clear: true });
      }
    } catch (error) {
      console.error("Error deleting field:", error);
      showToast("Failed to delete field", "error", { clear: true });
    }
  };

  const getTypeColorTheme = (type) => {
    switch (type) {
      case "text":
        return {
          bg: "bg-blue-600/20",
          text: "text-blue-400 light:text-blue-800",
        };
      case "dropdown":
        return {
          bg: "bg-green-600/20",
          text: "text-green-400 light:text-green-800",
        };
      case "multiselect":
        return {
          bg: "bg-purple-600/20",
          text: "text-purple-400 light:text-purple-800",
        };
      default:
        return {
          bg: "bg-gray-600/20",
          text: "text-gray-400 light:text-gray-800",
        };
    }
  };

  const colorTheme = getTypeColorTheme(field.fieldType);

  return (
    <>
      <tr
        ref={rowRef}
        className="bg-transparent text-white text-opacity-80 text-xs font-medium border-b border-white/10 h-10"
      >
        <th scope="row" className="px-4 py-2 whitespace-nowrap font-semibold">
          {field.displayLabel}
        </th>
        <td className="px-4 py-2 font-mono text-xs">
          {field.fieldName}
        </td>
        <td className="px-4 py-2">
          <span
            className={`rounded-full ${colorTheme.bg} px-2 py-0.5 text-xs leading-5 font-semibold ${colorTheme.text} shadow-sm`}
          >
            {titleCase(field.fieldType)}
          </span>
        </td>
        <td className="px-4 py-2">
          {field.isAdminOnly ? (
            <span className="rounded-full bg-red-600/20 px-2 py-0.5 text-xs leading-5 font-semibold text-red-400 light:text-red-800 shadow-sm">
              Admin Only
            </span>
          ) : (
            <span className="rounded-full bg-emerald-600/20 px-2 py-0.5 text-xs leading-5 font-semibold text-emerald-400 light:text-emerald-800 shadow-sm">
              User Editable
            </span>
          )}
        </td>
        <td className="px-4 py-2">
          {field.isInstanceWide ? (
            <span className="text-theme-text-secondary">Instance-wide</span>
          ) : (
            <span className="text-theme-text-secondary">
              Workspace {field.workspaceId}
            </span>
          )}
        </td>
        <td className="px-4 py-2 flex items-center justify-end gap-x-4">
          <button
            onClick={openModal}
            className="text-xs font-medium text-white/80 light:text-black/80 rounded-lg hover:text-white hover:light:text-gray-500 px-2 py-1 hover:bg-white hover:bg-opacity-10"
          >
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="text-xs font-medium text-white/80 light:text-black/80 hover:light:text-red-500 hover:text-red-300 rounded-lg px-2 py-1 hover:bg-white hover:light:bg-red-50 hover:bg-opacity-10"
          >
            <Trash className="h-4 w-4" />
          </button>
        </td>
      </tr>
      <ModalWrapper isOpen={isOpen}>
        <EditFieldModal
          field={field}
          closeModal={closeModal}
          onRefresh={onRefresh}
        />
      </ModalWrapper>
    </>
  );
}
