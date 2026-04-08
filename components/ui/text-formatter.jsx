import React from 'react';
import { CaseConverter } from '@/lib/utils/case-converter';

// Text formatting components for consistent case conversion
export const FormattedText = ({ children, type = 'title', className = '', ...props }) => {
  const formatter = CaseConverter[type] || CaseConverter.title;
  const formattedText = typeof children === 'string' ? formatter(children) : children;
  
  return (
    <span className={className} {...props}>
      {formattedText}
    </span>
  );
};

export const FormattedHeading = ({ children, level = 1, className = '', ...props }) => {
  const HeadingTag = `h${level}`;
  const formattedText = typeof children === 'string' ? CaseConverter.heading(children) : children;
  
  return React.createElement(
    HeadingTag,
    { className, ...props },
    formattedText
  );
};

export const FormattedButton = ({ children, className = '', ...props }) => {
  const formattedText = typeof children === 'string' ? CaseConverter.button(children) : children;
  
  return (
    <button className={className} {...props}>
      {formattedText}
    </button>
  );
};

export const FormattedLabel = ({ children, className = '', ...props }) => {
  const formattedText = typeof children === 'string' ? CaseConverter.label(children) : children;
  
  return (
    <label className={className} {...props}>
      {formattedText}
    </label>
  );
};

export const FormattedTitle = ({ children, className = '', ...props }) => {
  const formattedText = typeof children === 'string' ? CaseConverter.title(children) : children;
  
  return (
    <span className={className} {...props}>
      {formattedText}
    </span>
  );
};

export const FormattedDescription = ({ children, className = '', ...props }) => {
  const formattedText = typeof children === 'string' ? CaseConverter.sentence(children) : children;
  
  return (
    <p className={className} {...props}>
      {formattedText}
    </p>
  );
};

export const FormattedStatus = ({ children, className = '', ...props }) => {
  const formattedText = typeof children === 'string' ? CaseConverter.status(children) : children;
  
  return (
    <span className={className} {...props}>
      {formattedText}
    </span>
  );
};

export const FormattedError = ({ children, className = '', ...props }) => {
  const formattedText = typeof children === 'string' ? CaseConverter.error(children) : children;
  
  return (
    <div className={`text-red-600 ${className}`} {...props}>
      {formattedText}
    </div>
  );
};

export const FormattedSuccess = ({ children, className = '', ...props }) => {
  const formattedText = typeof children === 'string' ? CaseConverter.success(children) : children;
  
  return (
    <div className={`text-green-600 ${className}`} {...props}>
      {formattedText}
    </div>
  );
};

// Higher-order component for automatic text formatting
export const withTextFormatting = (Component, defaultType = 'title') => {
  return React.forwardRef((props, ref) => {
    const { textType = defaultType, ...otherProps } = props;
    const formatter = CaseConverter[textType] || CaseConverter.title;
    
    // Format string props
    const formattedProps = { ...otherProps };
    Object.keys(formattedProps).forEach(key => {
      if (typeof formattedProps[key] === 'string' && 
          ['title', 'label', 'placeholder', 'children'].includes(key)) {
        formattedProps[key] = formatter(formattedProps[key]);
      }
    });
    
    return <Component ref={ref} {...formattedProps} />;
  });
};

export default FormattedText;