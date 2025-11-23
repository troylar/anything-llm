import React, { useState } from "react";
import { X } from "@phosphor-icons/react";
import CustomField from "@/models/customField";
import showToast from "@/utils/toast";

export default function EditFieldModal({ field, closeModal, onRefresh }) {
  const [error, setError] = useState(null);
  const [displayLabel, setDisplayLabel] = useState(field.displayLabel || "");
  const [maxCharLimit, setMaxCharLimit] = useState(field.maxCharLimit || "");
  const [isAdminOnly, setIsAdminOnly] = useState(field.isAdminOnly || false);
  const [options, setOptions] = useState(
    field.options ? JSON.parse(field.options).join("\n") : ""
  );

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError(null);

    const updates = {
      displayLabel: displayLabel.trim(),
      isAdminOnly,
    };

    // Add field type specific updates
    if (field.fieldType === "text") {
      updates.maxCharLimit = maxCharLimit ? parseInt(maxCharLimit, 10) : null;
    } else if (field.fieldType === "dropdown" || field.fieldType === "multiselect") {
      if (!options.trim()) {
        setError("Options are required for dropdown and multiselect fields");
        return;
      }
      updates.options = options
        .split("\n")
        .map((opt) => opt.trim())
        .filter((opt) => opt.length > 0);

      if (updates.options.length < 2) {
        setError("At least 2 options are required");
        return;
      }
    }

    if (!updates.displayLabel) {
      setError("Display label is required");
      return;
    }

    try {
      const { success, error: apiError } = await CustomField.update(
        field.id,
        updates
      );
      if (success) {
        showToast("Field updated successfully", "success", { clear: true });
        if (onRefresh) onRefresh();
        closeModal();
      } else {
        setError(apiError || "Failed to update field");
      }
    } catch (error) {
      console.error("Error updating field:", error);
      setError("Failed to update field");
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-theme-bg-secondary rounded-lg shadow border-2 border-theme-modal-border max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-theme-bg-secondary z-10 p-6 border-b rounded-t border-theme-modal-border">
          <div className="w-full flex gap-x-2 items-center">
            <h3 className="text-xl font-semibold text-white overflow-hidden overflow-ellipsis whitespace-nowrap">
              Edit Field: {field.displayLabel}
            </h3>
          </div>
          <button
            onClick={closeModal}
            type="button"
            className="absolute top-4 right-4 transition-all duration-300 bg-transparent rounded-lg text-sm p-1 inline-flex items-center hover:bg-theme-modal-border hover:border-theme-modal-border hover:border-opacity-50 border-transparent border"
          >
            <X size={24} weight="bold" className="text-white" />
          </button>
        </div>
        <div className="p-6">
          <form onSubmit={handleUpdate}>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="displayLabel"
                  className="block mb-2 text-sm font-medium text-white"
                >
                  Display Label
                </label>
                <input
                  name="displayLabel"
                  type="text"
                  value={displayLabel}
                  onChange={(e) => setDisplayLabel(e.target.value)}
                  className="border-none bg-theme-settings-input-bg w-full text-white placeholder:text-theme-settings-input-placeholder text-sm rounded-lg focus:outline-primary-button active:outline-primary-button outline-none block w-full p-2.5"
                  placeholder="e.g., Department"
                  required={true}
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-white">
                  Field Name
                </label>
                <input
                  type="text"
                  value={field.fieldName}
                  disabled
                  className="border-none bg-theme-settings-input-bg/50 w-full text-white/50 text-sm rounded-lg outline-none block w-full p-2.5 cursor-not-allowed"
                />
                <p className="mt-2 text-xs text-white/60">
                  Field name cannot be changed after creation.
                </p>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium text-white">
                  Field Type
                </label>
                <input
                  type="text"
                  value={field.fieldType}
                  disabled
                  className="border-none bg-theme-settings-input-bg/50 w-full text-white/50 text-sm rounded-lg outline-none block w-full p-2.5 cursor-not-allowed capitalize"
                />
                <p className="mt-2 text-xs text-white/60">
                  Field type cannot be changed after creation.
                </p>
              </div>

              {field.fieldType === "text" && (
                <div>
                  <label
                    htmlFor="maxCharLimit"
                    className="block mb-2 text-sm font-medium text-white"
                  >
                    Character Limit (optional)
                  </label>
                  <input
                    name="maxCharLimit"
                    type="number"
                    min="1"
                    max="50000"
                    value={maxCharLimit}
                    onChange={(e) => setMaxCharLimit(e.target.value)}
                    className="border-none bg-theme-settings-input-bg w-full text-white placeholder:text-theme-settings-input-placeholder text-sm rounded-lg focus:outline-primary-button active:outline-primary-button outline-none block w-full p-2.5"
                    placeholder="e.g., 255"
                    autoComplete="off"
                  />
                  <p className="mt-2 text-xs text-white/60">
                    Maximum characters allowed (1-50,000). Leave empty for no limit.
                  </p>
                </div>
              )}

              {(field.fieldType === "dropdown" || field.fieldType === "multiselect") && (
                <div>
                  <label
                    htmlFor="options"
                    className="block mb-2 text-sm font-medium text-white"
                  >
                    Options (one per line)
                  </label>
                  <textarea
                    value={options}
                    onChange={(e) => setOptions(e.target.value)}
                    rows="5"
                    className="border-none bg-theme-settings-input-bg w-full text-white placeholder:text-theme-settings-input-placeholder text-sm rounded-lg focus:outline-primary-button active:outline-primary-button outline-none block w-full p-2.5"
                    placeholder={"Engineering\nSales\nMarketing\nSupport"}
                    required={true}
                  />
                  <p className="mt-2 text-xs text-white/60">
                    Enter at least 2 options, one per line. Existing user values
                    for removed options will be preserved.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="isAdminOnly"
                  className="block mb-2 text-sm font-medium text-white"
                >
                  Permissions
                </label>
                <select
                  name="isAdminOnly"
                  value={isAdminOnly}
                  onChange={(e) => setIsAdminOnly(e.target.value === "true")}
                  className="border-none bg-theme-settings-input-bg w-full text-white placeholder:text-theme-settings-input-placeholder text-sm rounded-lg focus:outline-primary-button active:outline-primary-button outline-none block w-full p-2.5"
                  required={true}
                >
                  <option value="false">User Editable</option>
                  <option value="true">Admin Only</option>
                </select>
                <p className="mt-2 text-xs text-white/60">
                  Admin-only fields can only be edited by administrators.
                </p>
              </div>

              {error && <p className="text-red-400 text-sm">Error: {error}</p>}
            </div>
            <div className="flex justify-between items-center mt-6 pt-6 border-t border-theme-modal-border">
              <button
                onClick={closeModal}
                type="button"
                className="transition-all duration-300 text-white hover:bg-zinc-700 px-4 py-2 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="transition-all duration-300 bg-white text-black hover:opacity-60 px-4 py-2 rounded-lg text-sm"
              >
                Update field
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
