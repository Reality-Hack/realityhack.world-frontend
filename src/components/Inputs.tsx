'use client';
import React, { useEffect, useRef, useState } from 'react';

export enum FocusState {
  Focused,
  Blurred
}

export const validateField = (
  type: string,
  value: any,
  isRequired: boolean = false,
  checked: boolean = false,
  maxLength: number = 0
): string => {
  // Check for required field
  if (isRequired && (!value || (typeof value === 'string' && !value.trim()))) {
    return 'This field is required.';
  }
  // Field-specific validations
  switch (type) {
    case 'email':
      const emailPattern = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]+$/i;
      if (!emailPattern.test(value)) {
        return 'Invalid email format.';
      }
      break;
    case 'text':
      // Max length check
      if (maxLength > 0 && value.trim().length > maxLength) {
        return `Input should not exceed ${maxLength} characters.`;
      }
      break;
    case 'input':
      // Max length check
      if (maxLength > 0 && value.trim().length > maxLength) {
        return `Input should not exceed ${maxLength} characters.`;
      }
      break;
    case 'textarea':
      // Max length check
      if (maxLength > 0 && value.trim().length > maxLength) {
        return `Input should not exceed ${maxLength} characters.`;
      }
      break;
    case 'url':
      // Regex for URL validation
      if (50 > 0 && value.length > 50) {
        return `URL should not exceed 50 characters. consider using a URL shortener like bit.ly.`;
      }
      const urlPattern =
        /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?(@[\w.-]+)?$/;
      if (!urlPattern.test(value)) {
        return 'Invalid URL.';
      }
      break;
    case 'radio':
      if (!['true', 'false', 'Y', 'N'].includes(value)) {
        return 'This field is required.';
      }
      break;
    default:
      break;
  }

  return ''; // Return empty string if no validation errors
};

export const formatMarkdownURL = (label: string): JSX.Element => {
  const markdownLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  
  const parts: (string | JSX.Element)[] = [];
  let lastIndex = 0;
  let match;
  
  while ((match = markdownLinkRegex.exec(label)) !== null) {
    if (match.index > lastIndex) {
      parts.push(label.substring(lastIndex, match.index));
    }
    
    const linkText = match[1];
    const url = match[2];
    parts.push(
      <a
        key={match.index}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 underline"
      >
        {linkText}
      </a>
    );
    
    lastIndex = match.index + match[0].length;
  }
  
  if (lastIndex < label.length) {
    parts.push(label.substring(lastIndex));
  }
  
  if (parts.length === 0) {
    return <span>{label}</span>;
  }
  
  return <span>{parts}</span>;
};

export const TextInput: React.FC<{
  name: string;
  placeholder: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  isFocused?: boolean;
  error?: string;
  valid?: boolean;
  required?: boolean;
  other?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
  id?: string;
  /** Accessible name when there's no visible label. */
  ariaLabel?: string;
  maxLength?: number;
  /** Replaces the wrapper's default classes (including its bottom margin). */
  wrapperClassName?: string;
}> = ({
  name,
  placeholder,
  type = 'text',
  value,
  onChange,
  onFocus,
  onBlur,
  error,
  valid = true,
  required = false,
  other = false,
  disabled = false,
  children,
  id,
  ariaLabel,
  maxLength,
  wrapperClassName = 'relative w-full mb-6'
}) => {
  const [isFocused, setIsFocused] = useState(false);

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (onBlur) onBlur(e);
  };

  let style = `h-8 placeholder:transition-all transition-all border-[1px] bg-white px-3 py-2 rounded-lg appearance-none rounded-t-md focus:z-10 sm:text-sm outline-0 hover:text-themelight hover:border-themePrimary hover:shadow-themeActive hover:border-opacity-100 '
  `;

  if (other === true) {
    style += ' w-[160px] ';
  } else {
    style += ' w-full ';
  }

  if (isFocused) {
    style +=
      'text-themelight border-themePrimary shadow-themeActive border-opacity-100 ';
  } else if (!valid) {
    style +=
      'text-themeSecondary placeholder-themeSecondary border-themeSecondary shadow-themeSecondary border-opacity-100 ';
  } else {
    style += 'text-themelight border-gray-300 ';
  }

  if (disabled) {
    style += 'bg-gray-100 text-gray-500 cursor-not-allowed pointer-events-none ';
  }

  return (
    <div className={wrapperClassName}>
      {children && <p>{children}</p>}
      <input
        type={type}
        id={id}
        aria-label={ariaLabel}
        maxLength={maxLength}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onFocus={handleInputFocus}
        onBlur={handleInputBlur}
        required={required}
        disabled={disabled}
        className={style}
        autoComplete="off"
      />
      {error && (
        <p className="absolute ml-1 text-xs text-themeSecondary">{error}</p>
      )}
    </div>
  );
};

export const TextAreaInput: React.FC<{
  name: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onFocus?: (e: React.FocusEvent<HTMLTextAreaElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLTextAreaElement>) => void;
  isFocused?: boolean;
  error?: string;
  valid?: boolean;
  children?: React.ReactNode;
  rows?: number;
  cols?: number;
  id?: string;
  /** Accessible name when there's no visible label. */
  ariaLabel?: string;
  maxLength?: number;
  autoFocus?: boolean;
  /** Replaces the wrapper's default classes (including its bottom margin). */
  wrapperClassName?: string;
}> = ({
  name,
  placeholder,
  value,
  onChange,
  onFocus,
  onBlur,
  error,
  valid = true,
  children,
  rows = 12,
  cols = 50,
  id,
  ariaLabel,
  maxLength,
  autoFocus,
  wrapperClassName = 'relative mb-6'
}) => {
  const [isFocused, setIsFocused] = useState(false);

  const handleInputFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    setIsFocused(false);
    if (onBlur) onBlur(e);
  };

  let style =
    (children ? 'mt-4 ' : '') +
    'block placeholder:transition-all transition-all border-[1px] bg-white w-full px-3 py-2 rounded-lg appearance-none rounded-t-md focus:z-10 sm:text-sm outline-0 hover:text-themelight hover:border-themePrimary hover:shadow-themeActive hover:border-opacity-100 ';
  if (isFocused) {
    style +=
      'text-themelight border-themePrimary shadow-themeActive border-opacity-100 ';
  } else if (!valid) {
    style +=
      'text-themeSecondary placeholder-themeSecondary border-themeSecondary shadow-themeSecondary border-opacity-100 ';
  } else {
    style += 'text-themelight border-gray-300 ';
  }

  return (
    <div className={wrapperClassName}>
      {children && <p>{children}</p>}
      <textarea
        id={id}
        aria-label={ariaLabel}
        maxLength={maxLength}
        autoFocus={autoFocus}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onFocus={handleInputFocus}
        onBlur={handleInputBlur}
        className={style}
        rows={rows}
        cols={cols}
      ></textarea>
      {error && (
        <p className="absolute ml-1 text-xs text-themeSecondary">{error}</p>
      )}
    </div>
  );
};

export const SelectInput: React.FC<{
  name: string;
  placeholder: string;
  options: { value: string; display_name: string }[];
  value: string;
  onChange: (
    value: string[],
    name: string,
    options: { value: string; display_name: string }[]
  ) => void;

  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  error?: string;
  valid?: boolean;
  children: React.ReactNode;
  required?: boolean;
}> = ({
  name,
  placeholder,
  options,
  value,
  onChange,
  onBlur,
  error,
  valid = true,
  children,
  required
}) => {
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [inputValue, setInputValue] = useState(value);
  const [filteredOptions, setFilteredOptions] = useState(options);
  const [isOptionsVisible, setIsOptionsVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [optionClicked, setOptionClicked] = useState<string | null>(null);
  const [validationError, setValidationError] = useState('');
  const activeOptionRef = useRef<HTMLDivElement>(null);

  const validateInput = () => {
    const isValid = options.some(option => option.display_name === inputValue);
    if (!isValid) {
      setValidationError('Invalid value');
    } else {
      setValidationError('');
    }
  };

  const manualBlur = () => {
    const syntheticEvent = {
      target: { name, value: inputValue, tagName: name, type: 'blur' },
      currentTarget: { name, value: inputValue }
    };

    if (onBlur) {
      onBlur(syntheticEvent as React.FocusEvent<HTMLInputElement>);
    }
  };

  useEffect(() => {
    if (isOptionsVisible && activeOptionRef.current) {
      activeOptionRef.current.scrollIntoView({
        behavior: 'auto',
        block: 'nearest'
      });
    }
  }, [activeIndex, isOptionsVisible]);

  useEffect(() => {
    if (options) {
      setFilteredOptions(
        options.filter(
          option =>
            option?.display_name
              ?.toLowerCase()
              ?.includes(String(inputValue).toLowerCase())
        )
      );
    }
  }, [inputValue, options]);

  useEffect(() => {
    if (inputValue === optionClicked) {
      manualBlur();
    }
  }, [inputValue, optionClicked]);

  const setVal = (val: string) => {
    setInputValue(val);
  };

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex(prevIndex => Math.max(0, prevIndex - 1));
        break;
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex(prevIndex =>
          Math.min(filteredOptions.length - 1, prevIndex + 1)
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredOptions[activeIndex]) {
          handleOptionClick(filteredOptions[activeIndex]);
          setIsOptionsVisible(false);
        }
        break;
      default:
        break;
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    setIsOptionsVisible(true);
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    validateInput();
    if (onBlur) onBlur(e);
    setIsFocused(false);
    setIsOptionsVisible(false);
    setActiveIndex(0);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value);
  };

  const handleOptionClick = (option: {
    value: string;
    display_name: string;
  }) => {
    onChange([option.value], name, options);
    setOptionClicked(option.value);
    setVal(option.value);
    setInputValue(option.display_name);
    setIsOptionsVisible(false);
    setValidationError('');
  };

  let style =
    'h-8 placeholder:transition-all transition-all border-[1px] bg-white w-full px-3 py-2 rounded-lg appearance-none rounded-t-md focus:z-10 sm:text-sm outline-0 hover:text-themelight hover:border-themePrimary hover:shadow-themeActive hover:border-opacity-100 ';

  if (isFocused) {
    style +=
      'text-themelight border-themePrimary shadow-themeActive border-opacity-100 ';
  } else if (!valid || error || validationError) {
    style +=
      'text-themeSecondary placeholder-themeSecondary border-themeSecondary shadow-themeSecondary border-opacity-100 ';
  } else {
    style += 'text-themelight border-gray-300 ';
  }

  return (
    <div className="relative mb-6">
      <p>{children}</p>
      <form autoComplete="off">
        <input
          value={inputValue}
          name={name}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          required={required}
          className={style}
          autoComplete="off"
        />
      </form>
      {isOptionsVisible && (
        <div
          className={`transition-all absolute z-20 w-full bg-white border border-gray-300 rounded-lg ${
            filteredOptions.length >= 0 ? 'shadow-lg' : ''
          } top-full max-h-[216px] overflow-auto`}
        >
          {filteredOptions.map((option, index) => (
            <div
              ref={index === activeIndex ? activeOptionRef : null}
              key={index}
              onMouseDown={() => handleOptionClick(option)}
              className={`px-4 py-2 cursor-pointer hover:bg-gray-200 ${
                index === activeIndex ? 'bg-gray-200' : ''
              }`}
            >
              <p className="text-sm">{option.display_name}</p>
            </div>
          ))}
        </div>
      )}
      {error ? (
        <p className="absolute ml-1 text-xs text-themeSecondary">{error}</p>
      ) : validationError ? (
        <p className="absolute ml-1 text-xs text-themeSecondary">
          {validationError}
        </p>
      ) : null}
    </div>
  );
};

export const CheckboxInput: React.FC<{
  name: string;
  value: string;
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  label: string;
  error?: string;
  disabled?: boolean;
  /** Replaces the wrapper's default bottom margin, e.g. when used inside a row. */
  wrapperClassName?: string;
}> = ({ name, value, checked, onChange, onBlur, label, error, disabled, wrapperClassName = 'mb-2' }) => {
  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (onBlur) onBlur(e);
  };

  return (
    <div className={wrapperClassName}>
      <label className={disabled ? 'cursor-not-allowed' : undefined}>
        <input
          type="checkbox"
          name={name}
          value={value}
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="px-3 py-3 mr-2 bg-white outline-none accent-themePrimary rounded-xl "
          onBlur={handleBlur}
        />
        {(formatMarkdownURL(label))}
      </label>
      {error && <p className="ml-1 text-xs text-themeSecondary">{error}</p>}
    </div>
  );
};

export const RadioInput: React.FC<{
  name: string;
  value: string;
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  label: string;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  /** Secondary text shown under the label. */
  description?: string;
  /** Replaces the wrapper's default bottom margin. */
  wrapperClassName?: string;
  labelClassName?: string;
}> = ({ name, value, checked, onChange, label, onBlur, description, wrapperClassName = 'mb-2', labelClassName }) => {
  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (onBlur) onBlur(e);
  };
  return (
    <div className={wrapperClassName}>
      <label className={labelClassName}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        onBlur={handleBlur}
        className="mr-2 text-black accent-themePrimary rounded-xl w-fit"
      />
      {description ? (
        <span>
          <span className="block font-medium">{formatMarkdownURL(label)}</span>
          <span className="block text-sm text-gray-600">{description}</span>
        </span>
      ) : (
        formatMarkdownURL(label)
      )}
    </label>
  </div>
  );
};
