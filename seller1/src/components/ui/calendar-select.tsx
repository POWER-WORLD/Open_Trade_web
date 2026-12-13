'use client';

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  addMonths,
  addYears,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
  subYears,
} from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CalendarSelectProps {
  label?: string;
  ariaLabel?: string;
  mode: 'year' | 'month' | 'date';
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  helperText?: string;
  size?: 'sm' | 'default';
  clearable?: boolean;
  align?: 'left' | 'right';
  minYear?: number;
  maxYear?: number;
  minDate?: string;
  maxDate?: string;
  minMonth?: string;
  maxMonth?: string;
  id?: string;
  className?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const YEARS_PER_PAGE = 12;
const POPOVER_WIDTH_PX = 288;
const POPOVER_ESTIMATED_HEIGHT_PX = 340;
const VIEWPORT_MARGIN_PX = 8;

const safeParseIsoDate = (raw: string | undefined): Date | null => {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) return null;
  const parsed = parseISO(raw.trim());
  return isValid(parsed) ? parsed : null;
};

const safeParseIsoMonth = (raw: string | undefined): Date | null => {
  if (!raw || !/^\d{4}-(0[1-9]|1[0-2])$/.test(raw.trim())) return null;
  const parsed = parseISO(`${raw.trim()}-01`);
  return isValid(parsed) ? startOfMonth(parsed) : null;
};

export const CalendarSelect: React.FC<CalendarSelectProps> = ({
  label,
  ariaLabel,
  mode,
  value,
  onChange,
  placeholder,
  disabled = false,
  required = false,
  error,
  helperText,
  size = 'default',
  clearable = false,
  align = 'left',
  minYear: minYearProp,
  maxYear: maxYearProp,
  minDate,
  maxDate,
  minMonth,
  maxMonth,
  id,
  className,
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const feedbackId = `${inputId}-feedback`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputWrapperRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  const currentYear = new Date().getFullYear();

  const minBoundDate = useMemo(() => {
    const parsedDate = safeParseIsoDate(minDate);
    if (parsedDate) return mode === 'month' ? startOfMonth(parsedDate) : parsedDate;
    return safeParseIsoMonth(minMonth);
  }, [minDate, minMonth, mode]);

  const maxBoundDate = useMemo(() => {
    const parsedDate = safeParseIsoDate(maxDate);
    if (parsedDate) return mode === 'month' ? startOfMonth(parsedDate) : parsedDate;
    const parsedMonth = safeParseIsoMonth(maxMonth);
    if (!parsedMonth) return null;
    return mode === 'date' ? endOfMonth(parsedMonth) : parsedMonth;
  }, [maxDate, maxMonth, mode]);

  const resolvedMinYear =
    minYearProp ?? (minBoundDate ? minBoundDate.getFullYear() : mode === 'year' ? 1800 : 1900);
  const resolvedMaxYear =
    maxYearProp ??
    (maxBoundDate ? maxBoundDate.getFullYear() : mode === 'year' ? currentYear : currentYear + 50);

  const selectedDate = useMemo(
    () => (mode === 'date' ? safeParseIsoDate(value) : null),
    [mode, value]
  );

  const selectedMonth = useMemo(
    () => (mode === 'month' ? safeParseIsoMonth(value) : null),
    [mode, value]
  );

  const parsedSelectedYear = useMemo(() => {
    if (mode !== 'year') return null;
    const n = Number(value);
    if (!Number.isInteger(n) || n < resolvedMinYear || n > resolvedMaxYear) return null;
    return n;
  }, [mode, resolvedMaxYear, resolvedMinYear, value]);

  const [isOpen, setIsOpen] = useState(false);
  const [yearSubView, setYearSubView] = useState<'years' | 'calendar'>('years');
  const [viewMonth, setViewMonth] = useState<Date>(() => selectedDate || selectedMonth || new Date());
  const [yearPageEnd, setYearPageEnd] = useState<number>(() =>
    parsedSelectedYear ? Math.min(resolvedMaxYear, parsedSelectedYear + 5) : resolvedMaxYear
  );
  const [popoverCoords, setPopoverCoords] = useState<PopoverCoords | null>(null);

  const updatePopoverPosition = useCallback(() => {
    const anchor = inputWrapperRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const measuredHeight = popoverRef.current?.offsetHeight || POPOVER_ESTIMATED_HEIGHT_PX;

    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN_PX;
    const spaceAbove = rect.top - VIEWPORT_MARGIN_PX;
    const placeAbove = spaceBelow < measuredHeight && spaceAbove > spaceBelow;

    const top = placeAbove
      ? Math.max(VIEWPORT_MARGIN_PX, rect.top - measuredHeight - 8)
      : Math.min(
          window.innerHeight - measuredHeight - VIEWPORT_MARGIN_PX,
          rect.bottom + 8
        );

    const rawLeft = align === 'right' ? rect.right - POPOVER_WIDTH_PX : rect.left;
    const left = Math.max(
      VIEWPORT_MARGIN_PX,
      Math.min(rawLeft, window.innerWidth - POPOVER_WIDTH_PX - VIEWPORT_MARGIN_PX)
    );

    setPopoverCoords({ top, left });
  }, [align]);

  // Sync popover view when opened or value changes externally
  useEffect(() => {
    if (!isOpen) return;
    const now = new Date();
    const clampedToday =
      maxBoundDate && isAfter(now, maxBoundDate)
        ? maxBoundDate
        : minBoundDate && isBefore(now, minBoundDate)
          ? minBoundDate
          : now;

    if (mode === 'date') {
      setViewMonth(selectedDate || clampedToday);
    } else if (mode === 'month') {
      setViewMonth(selectedMonth || startOfMonth(clampedToday));
    } else {
      setYearSubView('years');
      const anchorYear = parsedSelectedYear ?? Math.min(resolvedMaxYear, currentYear);
      const alignedEnd = Math.min(
        resolvedMaxYear,
        Math.max(resolvedMinYear + YEARS_PER_PAGE - 1, anchorYear + 5)
      );
      setYearPageEnd(alignedEnd);
      setViewMonth(new Date(anchorYear, 0, 1));
    }
  }, [
    currentYear,
    isOpen,
    maxBoundDate,
    minBoundDate,
    mode,
    parsedSelectedYear,
    resolvedMaxYear,
    resolvedMinYear,
    selectedDate,
    selectedMonth,
  ]);

  useLayoutEffect(() => {
    if (!isOpen) {
      setPopoverCoords(null);
      return;
    }
    updatePopoverPosition();
  }, [isOpen, mode, yearSubView, updatePopoverPosition]);

  // Close on outside click / Escape and keep portal aligned on scroll or resize
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const inAnchor = containerRef.current?.contains(target);
      const inPopover = popoverRef.current?.contains(target);
      if (!inAnchor && !inPopover) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        setIsOpen(false);
        triggerBtnRef.current?.focus();
      }
    };

    const handleViewportChange = () => {
      updatePopoverPosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isOpen, updatePopoverPosition]);

  const yearDropdownOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = resolvedMaxYear; y >= resolvedMinYear; y -= 1) {
      years.push(y);
    }
    return years;
  }, [resolvedMaxYear, resolvedMinYear]);

  const yearGridItems = useMemo(() => {
    const start = Math.max(resolvedMinYear, yearPageEnd - YEARS_PER_PAGE + 1);
    const items: number[] = [];
    for (let y = start; y <= yearPageEnd; y += 1) {
      items.push(y);
    }
    return items;
  }, [resolvedMinYear, yearPageEnd]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(viewMonth);
    const monthEnd = endOfMonth(viewMonth);
    const gridStart = startOfWeek(monthStart);
    const gridEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [viewMonth]);

  const isDayDisabled = useCallback(
    (day: Date): boolean => {
      const year = day.getFullYear();
      if (year < resolvedMinYear || year > resolvedMaxYear) return true;
      if (minBoundDate && isBefore(day, minBoundDate)) return true;
      if (maxBoundDate && isAfter(day, maxBoundDate)) return true;
      return false;
    },
    [maxBoundDate, minBoundDate, resolvedMaxYear, resolvedMinYear]
  );

  const isMonthDisabled = useCallback(
    (monthDate: Date): boolean => {
      const year = monthDate.getFullYear();
      if (year < resolvedMinYear || year > resolvedMaxYear) return true;
      const normalized = startOfMonth(monthDate);
      if (minBoundDate && isBefore(normalized, startOfMonth(minBoundDate))) return true;
      if (maxBoundDate && isAfter(normalized, startOfMonth(maxBoundDate))) return true;
      return false;
    },
    [maxBoundDate, minBoundDate, resolvedMaxYear, resolvedMinYear]
  );

  const handleSelectDay = (day: Date) => {
    if (isDayDisabled(day)) return;
    if (mode === 'year') {
      onChange(String(day.getFullYear()));
    } else {
      onChange(format(day, 'yyyy-MM-dd'));
    }
    setIsOpen(false);
    triggerBtnRef.current?.focus();
  };

  const handleSelectMonth = (monthIndex: number) => {
    const monthDate = new Date(viewMonth.getFullYear(), monthIndex, 1);
    if (isMonthDisabled(monthDate)) return;
    onChange(format(monthDate, 'yyyy-MM'));
    setIsOpen(false);
    triggerBtnRef.current?.focus();
  };

  const handleSelectYear = (year: number) => {
    onChange(String(year));
    setIsOpen(false);
    triggerBtnRef.current?.focus();
  };

  const handleDirectInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (mode === 'year') {
      const digitsOnly = raw.replace(/\D/g, '').slice(0, 4);
      onChange(digitsOnly);
      return;
    }
    onChange(raw);
  };

  const handleClearValue = () => {
    onChange('');
    setIsOpen(false);
    triggerBtnRef.current?.focus();
  };

  const canPagePrevYears = yearPageEnd - YEARS_PER_PAGE + 1 > resolvedMinYear;
  const canPageNextYears = yearPageEnd < resolvedMaxYear;
  const canStepPrevYear = viewMonth.getFullYear() > resolvedMinYear;
  const canStepNextYear = viewMonth.getFullYear() < resolvedMaxYear;

  const todayDate = new Date();
  const isTodaySelectable = !isDayDisabled(todayDate);
  const currentMonthStart = startOfMonth(todayDate);
  const isThisMonthSelectable = !isMonthDisabled(currentMonthStart);

  const showInlineClear = clearable && Boolean(value) && !disabled;
  const showFooterClear = Boolean(value) && (clearable || !required);

  const resolvedPlaceholder =
    placeholder || (mode === 'year' ? 'e.g. 2021' : mode === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD');

  const resolvedAriaLabel =
    ariaLabel ||
    label ||
    (mode === 'year' ? 'Year' : mode === 'month' ? 'Month and year' : 'Date');

  const maxInputLength = mode === 'year' ? 4 : mode === 'month' ? 7 : 10;

  const popoverAriaLabel =
    mode === 'year' ? 'Select year' : mode === 'month' ? 'Select month' : 'Select date';

  const triggerAriaLabel =
    mode === 'year'
      ? 'Open year calendar selector'
      : mode === 'month'
        ? 'Open month calendar selector'
        : 'Open calendar date selector';

  const popoverNode =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={popoverAriaLabel}
            style={
              popoverCoords
                ? { top: `${popoverCoords.top}px`, left: `${popoverCoords.left}px` }
                : { top: '-9999px', left: '-9999px' }
            }
            className="animate-fadeInUp fixed z-[70] w-72 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl"
          >
            {mode === 'year' && yearSubView === 'years' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setYearPageEnd((prev) =>
                        Math.max(resolvedMinYear + YEARS_PER_PAGE - 1, prev - YEARS_PER_PAGE)
                      )
                    }
                    disabled={!canPagePrevYears}
                    aria-label="Previous years"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    {yearGridItems[0]} – {yearGridItems[yearGridItems.length - 1]}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setYearPageEnd((prev) => Math.min(resolvedMaxYear, prev + YEARS_PER_PAGE))
                    }
                    disabled={!canPageNextYears}
                    aria-label="Next years"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {yearGridItems.map((year) => {
                    const isSelected = parsedSelectedYear === year;
                    return (
                      <button
                        key={year}
                        type="button"
                        onClick={() => handleSelectYear(year)}
                        className={cn(
                          'rounded-xl py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
                          isSelected
                            ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 shadow-sm'
                            : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950'
                        )}
                      >
                        {year}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setYearSubView('calendar')}
                    className="font-semibold text-amber-600 hover:underline"
                  >
                    Pick via Calendar
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectYear(Math.min(resolvedMaxYear, currentYear))}
                      className="font-semibold text-slate-700 hover:text-amber-600"
                    >
                      This Year
                    </button>
                    {showFooterClear && (
                      <button
                        type="button"
                        onClick={handleClearValue}
                        className="font-medium text-slate-400 hover:text-rose-600"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : mode === 'month' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={!canStepPrevYear}
                    onClick={() => setViewMonth((prev) => subYears(prev, 1))}
                    aria-label="Previous year"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <select
                    aria-label="Select year"
                    value={viewMonth.getFullYear()}
                    onChange={(e) => setViewMonth(new Date(Number(e.target.value), 0, 1))}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800 focus:border-amber-500 focus:outline-none"
                  >
                    {yearDropdownOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={!canStepNextYear}
                    onClick={() => setViewMonth((prev) => addYears(prev, 1))}
                    aria-label="Next year"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {MONTH_NAMES.map((monthLabel, monthIdx) => {
                    const monthDate = new Date(viewMonth.getFullYear(), monthIdx, 1);
                    const disabledMonth = isMonthDisabled(monthDate);
                    const isSelectedMonth = Boolean(
                      selectedMonth && isSameMonth(monthDate, selectedMonth)
                    );

                    return (
                      <button
                        key={monthLabel}
                        type="button"
                        disabled={disabledMonth}
                        onClick={() => handleSelectMonth(monthIdx)}
                        className={cn(
                          'rounded-xl py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
                          isSelectedMonth
                            ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 shadow-sm'
                            : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950',
                          disabledMonth && 'cursor-not-allowed opacity-35 hover:bg-transparent'
                        )}
                      >
                        {monthLabel.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <button
                    type="button"
                    disabled={!isThisMonthSelectable}
                    onClick={() => {
                      onChange(format(currentMonthStart, 'yyyy-MM'));
                      setIsOpen(false);
                      triggerBtnRef.current?.focus();
                    }}
                    className="font-semibold text-amber-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    This Month
                  </button>

                  {showFooterClear && (
                    <button
                      type="button"
                      onClick={handleClearValue}
                      className="font-medium text-slate-400 hover:text-rose-600"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Month & Year Navigation Header */}
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewMonth((prev) => subMonths(prev, 1))}
                    aria-label="Previous month"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="flex flex-1 items-center justify-center gap-1">
                    <select
                      aria-label="Select month"
                      value={viewMonth.getMonth()}
                      onChange={(e) =>
                        setViewMonth(new Date(viewMonth.getFullYear(), Number(e.target.value), 1))
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-800 focus:border-amber-500 focus:outline-none"
                    >
                      {MONTH_NAMES.map((monthLabel, monthIdx) => (
                        <option key={monthLabel} value={monthIdx}>
                          {monthLabel.slice(0, 3)}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Select year"
                      value={viewMonth.getFullYear()}
                      onChange={(e) =>
                        setViewMonth(new Date(Number(e.target.value), viewMonth.getMonth(), 1))
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-800 focus:border-amber-500 focus:outline-none"
                    >
                      {yearDropdownOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setViewMonth((prev) => addMonths(prev, 1))}
                    aria-label="Next month"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 text-center text-[11px] font-bold uppercase text-slate-400">
                  {WEEKDAY_LABELS.map((dayLabel) => (
                    <div key={dayLabel} className="py-1">
                      {dayLabel}
                    </div>
                  ))}
                </div>

                {/* Day Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day) => {
                    const outsideMonth = !isSameMonth(day, viewMonth);
                    const isDisabledDay = isDayDisabled(day);
                    const isSelectedDay =
                      mode === 'date'
                        ? Boolean(selectedDate && isSameDay(day, selectedDate))
                        : parsedSelectedYear === day.getFullYear() && !outsideMonth;

                    return (
                      <button
                        key={day.toISOString()}
                        type="button"
                        disabled={isDisabledDay}
                        onClick={() => handleSelectDay(day)}
                        className={cn(
                          'flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
                          isSelectedDay
                            ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 shadow-sm'
                            : outsideMonth
                              ? 'text-slate-300 hover:bg-slate-50'
                              : 'text-slate-700 hover:bg-amber-50 hover:text-amber-950',
                          isDisabledDay && 'cursor-not-allowed opacity-35 hover:bg-transparent'
                        )}
                      >
                        {format(day, 'd')}
                      </button>
                    );
                  })}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  {mode === 'year' ? (
                    <button
                      type="button"
                      onClick={() => setYearSubView('years')}
                      className="font-semibold text-amber-600 hover:underline"
                    >
                      Year Grid
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!isTodaySelectable}
                      onClick={() => handleSelectDay(todayDate)}
                      className="font-semibold text-amber-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Today
                    </button>
                  )}

                  {showFooterClear && (
                    <button
                      type="button"
                      onClick={handleClearValue}
                      className="font-medium text-slate-400 hover:text-rose-600"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-foreground">
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
        </label>
      )}

      <div ref={inputWrapperRef} className="relative">
        <input
          id={inputId}
          type="text"
          inputMode={mode === 'year' ? 'numeric' : 'text'}
          maxLength={maxInputLength}
          value={value}
          onChange={handleDirectInputChange}
          disabled={disabled}
          required={required}
          placeholder={resolvedPlaceholder}
          aria-label={label ? undefined : resolvedAriaLabel}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helperText ? feedbackId : undefined}
          className={cn(
            'w-full border bg-card text-foreground transition-all duration-200 placeholder:text-muted-foreground',
            'focus:border-transparent focus:outline-none focus:ring-2',
            size === 'sm'
              ? cn('rounded-xl px-3 py-1.5 text-xs', showInlineClear ? 'pr-14' : 'pr-9')
              : cn('rounded-lg px-4 py-2.5 text-sm', showInlineClear ? 'pr-16' : 'pr-11'),
            error ? 'border-destructive focus:ring-destructive' : 'border-input focus:ring-ring',
            disabled && 'cursor-not-allowed bg-muted opacity-60'
          )}
        />

        {showInlineClear && (
          <button
            type="button"
            onClick={handleClearValue}
            aria-label="Clear selection"
            className={cn(
              'absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
              size === 'sm' ? 'right-7 h-6 w-6' : 'right-10 h-7 w-7'
            )}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <button
          ref={triggerBtnRef}
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={triggerAriaLabel}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          className={cn(
            'absolute top-1/2 flex -translate-y-1/2 items-center justify-center text-slate-500 transition-colors',
            'hover:bg-amber-50 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
            size === 'sm' ? 'right-1.5 h-6 w-6 rounded-md' : 'right-2 h-8 w-8 rounded-lg',
            isOpen && 'bg-amber-50 text-amber-600',
            disabled && 'pointer-events-none opacity-50'
          )}
        >
          <Calendar className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
        </button>
      </div>

      {popoverNode}

      {(error || helperText) && (
        <p
          id={feedbackId}
          className={cn('mt-1.5 text-xs', error ? 'text-destructive' : 'text-muted-foreground')}
        >
          {error || helperText}
        </p>
      )}
    </div>
  );
};

export default CalendarSelect;
