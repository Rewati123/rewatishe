/**
 * =====================================================================================
 * CONTENT MODERATION COMPONENTS - SHECONOMY PLATFORM
 * =====================================================================================
 * Reusable React components for content moderation and user guidance
 * Provides visual feedback and violation details to users
 * =====================================================================================
 */

'use client';

import React from 'react';
import { useContentModeration, useProhibitedCategories } from '@/hooks/useContentModeration';
import { AlertTriangle, CheckCircle, XCircle, Clock, Search, Shield, AlertCircle } from 'lucide-react';

/**
 * Content Moderation Indicator
 * Shows real-time moderation status for any text input
 */
export const ModerationIndicator = ({ 
  content, 
  contentType = 'general',
  className = '',
  showDetails = true 
}) => {
  const { 
    isChecking, 
    isAllowed, 
    violations, 
    riskLevel, 
    getStatusMessage, 
    getStatusColor,
    getViolationGuidance 
  } = useContentModeration({ autoCheck: true });

  React.useEffect(() => {
    if (content) {
      // Use debounced check for real-time validation
      // checkContentDebounced(content, contentType);
    }
  }, [content, contentType]);

  const statusColor = getStatusColor();
  const statusMessage = getStatusMessage();
  const violationGuidance = getViolationGuidance();

  const getIcon = () => {
    if (isChecking) return <Clock className="w-4 h-4 animate-spin" />;
    if (isAllowed) return <CheckCircle className="w-4 h-4" />;
    
    switch (riskLevel) {
      case 'low_risk':
        return <AlertTriangle className="w-4 h-4" />;
      case 'medium_risk':
      case 'high_risk':
      case 'critical_risk':
        return <XCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getColorClasses = () => {
    const baseClasses = 'flex items-center gap-2 text-sm';
    switch (statusColor) {
      case 'blue': return `${baseClasses} text-blue-600`;
      case 'green': return `${baseClasses} text-green-600`;
      case 'yellow': return `${baseClasses} text-yellow-600`;
      case 'orange': return `${baseClasses} text-orange-600`;
      case 'red': return `${baseClasses} text-red-600`;
      default: return `${baseClasses} text-gray-600`;
    }
  };

  if (!content) return null;

  return (
    <div className={`mt-2 ${className}`}>
      <div className={getColorClasses()}>
        {getIcon()}
        <span>{statusMessage}</span>
      </div>
      
      {showDetails && violationGuidance && violationGuidance.length > 0 && (
        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md">
          <h4 className="text-sm font-medium text-red-800 mb-2">Content Issues Found:</h4>
          <ul className="space-y-1">
            {violationGuidance.map((guidance, index) => (
              <li key={index} className="text-sm text-red-700">
                <strong>{guidance.category}:</strong> {guidance.guidance}
                {guidance.keywords.length > 0 && (
                  <div className="mt-1 text-xs text-red-600">
                    Flagged terms: {guidance.keywords.join(', ')}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

/**
 * Moderated Text Input
 * Enhanced input with built-in content moderation
 */
export const ModeratedTextInput = ({ 
  value, 
  onChange, 
  contentType = 'general',
  placeholder = '',
  className = '',
  showIndicator = true,
  ...props 
}) => {
  const { validateField, isAllowed, canPublish } = useContentModeration();
  const [fieldValidation, setFieldValidation] = React.useState({ isValid: true });

  const handleChange = (e) => {
    const newValue = e.target.value;
    onChange?.(e);
    
    // Quick validation for immediate feedback
    const validation = validateField(newValue);
    setFieldValidation(validation);
  };

  const getBorderColor = () => {
    if (!value) return 'border-gray-300';
    if (fieldValidation.isValid) return 'border-green-300';
    return 'border-red-300';
  };

  return (
    <div className="w-full">
      <input
        {...props}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getBorderColor()} ${className}`}
      />
      {showIndicator && (
        <ModerationIndicator 
          content={value} 
          contentType={contentType}
          className="mt-1"
        />
      )}
    </div>
  );
};

/**
 * Moderated Text Area
 * Enhanced textarea with built-in content moderation
 */
export const ModeratedTextArea = ({ 
  value, 
  onChange, 
  contentType = 'general',
  placeholder = '',
  className = '',
  rows = 4,
  showIndicator = true,
  ...props 
}) => {
  const { validateField } = useContentModeration();
  const [fieldValidation, setFieldValidation] = React.useState({ isValid: true });

  const handleChange = (e) => {
    const newValue = e.target.value;
    onChange?.(e);
    
    const validation = validateField(newValue);
    setFieldValidation(validation);
  };

  const getBorderColor = () => {
    if (!value) return 'border-gray-300';
    if (fieldValidation.isValid) return 'border-green-300';
    return 'border-red-300';
  };

  return (
    <div className="w-full">
      <textarea
        {...props}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        rows={rows}
        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-vertical ${getBorderColor()} ${className}`}
      />
      {showIndicator && (
        <ModerationIndicator 
          content={value} 
          contentType={contentType}
          className="mt-1"
        />
      )}
    </div>
  );
};

/**
 * Prohibited Categories Guide
 * Shows users what content is not allowed
 */
export const ProhibitedCategoriesGuide = ({ 
  searchable = true, 
  collapsible = true,
  className = '' 
}) => {
  const { categories, searchTerm, setSearchTerm, totalCount } = useProhibitedCategories();
  const [isExpanded, setIsExpanded] = React.useState(false);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'low': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'medium': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'critical': return 'bg-red-200 text-red-900 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'low': return <AlertTriangle className="w-3 h-3" />;
      case 'medium': return <AlertTriangle className="w-3 h-3" />;
      case 'high': return <XCircle className="w-3 h-3" />;
      case 'critical': return <Shield className="w-3 h-3" />;
      default: return <AlertCircle className="w-3 h-3" />;
    }
  };

  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}>
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-500" />
            Prohibited Content Guidelines
          </h3>
          {collapsible && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              {isExpanded ? 'Hide' : 'Show'} Guidelines
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          {totalCount} categories of prohibited content to ensure platform safety and compliance.
        </p>
      </div>

      {(isExpanded || !collapsible) && (
        <div className="p-4">
          {searchable && (
            <div className="mb-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search prohibited categories..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {categories.map((category) => (
              <div
                key={category.id}
                className="p-3 border border-gray-200 rounded-md hover:bg-gray-50"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 mb-1">
                      {category.title}
                    </h4>
                    <p className="text-sm text-gray-600 mb-2">
                      {category.description}
                    </p>
                  </div>
                  <div className={`ml-3 px-2 py-1 rounded-full text-xs font-medium border flex items-center gap-1 ${getSeverityColor(category.severity)}`}>
                    {getSeverityIcon(category.severity)}
                    {category.severity}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {categories.length === 0 && searchTerm && (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="w-8 h-8 mx-auto mb-2" />
              <p>No prohibited categories found matching "{searchTerm}"</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Content Moderation Summary
 * Shows overall moderation status for forms
 */
export const ModerationSummary = ({ 
  moderationResults = [], 
  className = '',
  showActions = true 
}) => {
  const totalItems = moderationResults.length;
  const allowedItems = moderationResults.filter(r => r.isAllowed).length;
  const blockedItems = totalItems - allowedItems;
  const highRiskItems = moderationResults.filter(r => ['high_risk', 'critical_risk'].includes(r.riskLevel)).length;

  const canProceed = blockedItems === 0;

  return (
    <div className={`bg-white border rounded-lg shadow-sm ${className}`}>
      <div className="p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Content Moderation Summary
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div className="text-center p-3 bg-gray-50 rounded-md">
            <div className="text-2xl font-bold text-gray-900">{totalItems}</div>
            <div className="text-sm text-gray-600">Total Items</div>
          </div>
          <div className="text-center p-3 bg-green-50 rounded-md">
            <div className="text-2xl font-bold text-green-600">{allowedItems}</div>
            <div className="text-sm text-gray-600">Approved</div>
          </div>
          <div className="text-center p-3 bg-red-50 rounded-md">
            <div className="text-2xl font-bold text-red-600">{blockedItems}</div>
            <div className="text-sm text-gray-600">Blocked</div>
          </div>
          <div className="text-center p-3 bg-orange-50 rounded-md">
            <div className="text-2xl font-bold text-orange-600">{highRiskItems}</div>
            <div className="text-sm text-gray-600">High Risk</div>
          </div>
        </div>

        <div className={`p-3 rounded-md flex items-center gap-2 ${canProceed ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {canProceed ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
          <span className="font-medium">
            {canProceed 
              ? 'All content approved - ready to publish' 
              : `${blockedItems} item(s) need revision before publishing`
            }
          </span>
        </div>

        {showActions && !canProceed && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <h4 className="font-medium text-yellow-800 mb-2">Action Required:</h4>
            <ul className="text-sm text-yellow-700 space-y-1">
              <li>• Review and revise flagged content</li>
              <li>• Remove prohibited materials</li>
              <li>• Ensure compliance with platform guidelines</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};