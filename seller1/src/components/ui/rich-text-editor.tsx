import React from 'react';

type RichTextEditorProps = {
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  minHeight?: number;
  [key: string]: unknown;
};

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  label,
  value = '',
  onChange,
  placeholder,
  disabled,
  className,
  minHeight
}) => {
  return (
    <div className={className}>
      {label ? <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label> : null}
      <textarea
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        style={minHeight ? { minHeight } : undefined}
        className="min-h-[120px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-gray-100"
      />
    </div>
  );
};

export default RichTextEditor;
