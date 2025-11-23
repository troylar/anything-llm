import { useTranslation } from "react-i18next";
import { Info } from "@phosphor-icons/react";
import { Tooltip } from "react-tooltip";

export default function CustomFieldInput({ field, value, onChange, readOnly = false }) {
  const { t } = useTranslation();

  // Handle field value changes
  const handleChange = (newValue) => {
    if (!readOnly && onChange) {
      onChange(field.fieldName, newValue);
    }
  };

  // Render different input types based on field type
  switch (field.fieldType) {
    case "text":
      return (
        <TextFieldInput
          field={field}
          value={value}
          onChange={handleChange}
          readOnly={readOnly}
        />
      );
    case "dropdown":
      return (
        <DropdownFieldInput
          field={field}
          value={value}
          onChange={handleChange}
          readOnly={readOnly}
        />
      );
    case "multiselect":
      return (
        <MultiselectFieldInput
          field={field}
          value={value}
          onChange={handleChange}
          readOnly={readOnly}
        />
      );
    default:
      return null;
  }
}

function TextFieldInput({ field, value, onChange, readOnly }) {
  const currentLength = (value || "").length;
  const maxCharLimit = field.maxCharLimit;
  const isNearLimit = maxCharLimit && currentLength > maxCharLimit * 0.8;

  return (
    <div>
      <div className="flex items-center gap-x-1 mb-2">
        <label
          htmlFor={field.fieldName}
          className="block text-sm font-medium text-theme-text-primary"
        >
          {field.displayLabel}
          {readOnly && (
            <span className="ml-2 text-xs text-theme-text-secondary">
              (Admin Only)
            </span>
          )}
        </label>
        {field.isDeprecated && (
          <div
            data-tooltip-id={`deprecated-${field.fieldName}`}
            data-tooltip-content="This field value is no longer in the available options"
            className="cursor-pointer h-fit"
          >
            <Info size={16} weight="bold" className="text-orange-500" />
          </div>
        )}
      </div>
      <input
        id={field.fieldName}
        name={field.fieldName}
        type="text"
        className={`border-none bg-theme-settings-input-bg placeholder:text-theme-settings-input-placeholder text-white text-sm rounded-lg focus:outline-primary-button active:outline-primary-button outline-none block w-full p-2.5 ${
          readOnly ? "opacity-60 cursor-not-allowed" : ""
        }`}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={readOnly}
        maxLength={maxCharLimit || undefined}
        placeholder={field.defaultValue || `Enter ${field.displayLabel.toLowerCase()}`}
      />
      {maxCharLimit && (
        <p
          className={`mt-1 text-xs ${
            isNearLimit ? "text-orange-500" : "text-white/60"
          }`}
        >
          {currentLength}/{maxCharLimit} characters
        </p>
      )}
      {field.isDeprecated && (
        <Tooltip
          id={`deprecated-${field.fieldName}`}
          place="bottom"
          delayShow={300}
          className="allm-tooltip !allm-text-xs"
        />
      )}
    </div>
  );
}

function DropdownFieldInput({ field, value, onChange, readOnly }) {
  const options = field.options || [];
  const hasDeprecatedValue = field.isDeprecated && value && !options.includes(value);

  return (
    <div>
      <div className="flex items-center gap-x-1 mb-2">
        <label
          htmlFor={field.fieldName}
          className="block text-sm font-medium text-theme-text-primary"
        >
          {field.displayLabel}
          {readOnly && (
            <span className="ml-2 text-xs text-theme-text-secondary">
              (Admin Only)
            </span>
          )}
        </label>
        {hasDeprecatedValue && (
          <div
            data-tooltip-id={`deprecated-${field.fieldName}`}
            data-tooltip-content="This option is no longer available. Please select a different option."
            className="cursor-pointer h-fit"
          >
            <Info size={16} weight="bold" className="text-orange-500" />
          </div>
        )}
      </div>
      <select
        id={field.fieldName}
        name={field.fieldName}
        className={`border-none bg-theme-settings-input-bg text-white text-sm rounded-lg focus:outline-primary-button active:outline-primary-button outline-none block w-full p-2.5 ${
          readOnly ? "opacity-60 cursor-not-allowed" : ""
        }`}
        value={value || ""}
        onChange={(e) => onChange(e.target.value || null)}
        disabled={readOnly}
      >
        <option value="">-- Select --</option>
        {hasDeprecatedValue && (
          <option value={value} className="text-orange-500">
            {value} (deprecated)
          </option>
        )}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {hasDeprecatedValue && (
        <Tooltip
          id={`deprecated-${field.fieldName}`}
          place="bottom"
          delayShow={300}
          className="allm-tooltip !allm-text-xs"
        />
      )}
    </div>
  );
}

function MultiselectFieldInput({ field, value, onChange, readOnly }) {
  const options = field.options || [];
  const selectedValues = Array.isArray(value) ? value : [];
  const hasDeprecatedValues = field.isDeprecated && selectedValues.some(v => !options.includes(v));

  const toggleOption = (option) => {
    if (selectedValues.includes(option)) {
      onChange(selectedValues.filter((v) => v !== option));
    } else {
      onChange([...selectedValues, option]);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-x-1 mb-2">
        <label
          htmlFor={field.fieldName}
          className="block text-sm font-medium text-theme-text-primary"
        >
          {field.displayLabel}
          {readOnly && (
            <span className="ml-2 text-xs text-theme-text-secondary">
              (Admin Only)
            </span>
          )}
        </label>
        {hasDeprecatedValues && (
          <div
            data-tooltip-id={`deprecated-${field.fieldName}`}
            data-tooltip-content="Some selected options are no longer available"
            className="cursor-pointer h-fit"
          >
            <Info size={16} weight="bold" className="text-orange-500" />
          </div>
        )}
      </div>
      <div className="space-y-2">
        {selectedValues.filter(v => !options.includes(v)).map((deprecatedValue) => (
          <label
            key={deprecatedValue}
            className={`flex items-center gap-x-2 p-2 rounded bg-orange-500/10 ${
              readOnly ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-orange-500/20"
            }`}
          >
            <input
              type="checkbox"
              checked={true}
              onChange={() => toggleOption(deprecatedValue)}
              disabled={readOnly}
              className="w-4 h-4 text-primary-button bg-theme-settings-input-bg border-gray-500 rounded focus:ring-primary-button"
            />
            <span className="text-sm text-orange-500">
              {deprecatedValue} (deprecated)
            </span>
          </label>
        ))}
        {options.map((option) => (
          <label
            key={option}
            className={`flex items-center gap-x-2 p-2 rounded bg-theme-settings-input-bg ${
              readOnly ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-theme-bg-secondary"
            }`}
          >
            <input
              type="checkbox"
              checked={selectedValues.includes(option)}
              onChange={() => toggleOption(option)}
              disabled={readOnly}
              className="w-4 h-4 text-primary-button bg-theme-settings-input-bg border-gray-500 rounded focus:ring-primary-button"
            />
            <span className="text-sm text-white">{option}</span>
          </label>
        ))}
      </div>
      {hasDeprecatedValues && (
        <Tooltip
          id={`deprecated-${field.fieldName}`}
          place="bottom"
          delayShow={300}
          className="allm-tooltip !allm-text-xs"
        />
      )}
    </div>
  );
}
