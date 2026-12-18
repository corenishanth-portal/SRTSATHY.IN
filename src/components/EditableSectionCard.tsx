import React, { useState, useRef } from 'react';
import { Pencil, Check, X, Loader2 } from 'lucide-react';
import { useSchoolConfig, type SchoolConfigType } from '../context/schoolContextCore';

interface EditableSectionCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  onSaved?: (message: string) => void;
}

/**
 * Wraps an Admin settings section so fields are read-only until the user clicks "Edit".
 * Clicking "Save Changes" persists the updated configuration to Supabase and re-locks the section.
 * Clicking "Cancel" restores the pre-edit snapshot and re-locks the section.
 */
export const EditableSectionCard: React.FC<EditableSectionCardProps> = ({
  title,
  subtitle,
  children,
  className = '',
  onSaved
}) => {
  const { config, saveConfig } = useSchoolConfig();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const snapshotRef = useRef<SchoolConfigType | null>(null);

  const handleStartEdit = () => {
    snapshotRef.current = JSON.parse(JSON.stringify(config)) as SchoolConfigType;
    setErrorMsg(null);
    setIsEditing(true);
  };

  const handleCancel = async () => {
    if (snapshotRef.current) {
      await saveConfig(snapshotRef.current);
      snapshotRef.current = null;
    }
    setErrorMsg(null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    const { error } = await saveConfig();
    setIsSaving(false);
    if (error) {
      setErrorMsg(error);
      return;
    }
    snapshotRef.current = null;
    setIsEditing(false);
    if (onSaved) {
      onSaved(`${title} saved to Supabase.`);
    }
  };

  return (
    <div
      className={`rounded-2xl border bg-slate-50/70 dark:bg-slate-950/60 p-3 sm:p-5 space-y-4 transition-colors min-w-0 max-w-full ${
        isEditing
          ? 'border-amber-500 ring-2 ring-amber-500/20'
          : 'border-slate-200 dark:border-slate-800'
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
            <span>{title}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                isEditing
                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {isEditing ? 'Editing' : 'Locked'}
            </span>
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isEditing ? (
            <button
              type="button"
              onClick={handleStartEdit}
              className="px-3.5 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
          {errorMsg}
        </div>
      )}

      <fieldset
        disabled={!isEditing}
        className={`space-y-4 w-full min-w-0 max-w-full ${
          !isEditing
            ? 'opacity-80 [&_input]:cursor-not-allowed [&_textarea]:cursor-not-allowed [&_select]:cursor-not-allowed'
            : ''
        }`}
      >
        {children}
      </fieldset>

      {isEditing && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSaving}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
