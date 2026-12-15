import {
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flower2,
  GripVertical,
  HelpCircle,
  Landmark,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Send,
  Trash2,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaButton,
  CampaignEvent,
  DEFAULT_SUBSCRIBE_FORM_CONFIG,
  EventStatus,
  EventTypeOption,
  FIELD_LIMITS,
  PHONE_REGEX,
  SubscribeFormConfig,
  VillageOption,
  WARDS,
  compressAndUploadImage,
  formatFancyEventDate,
  normalizeKenyanPhone,
} from '../types';

interface EventsSectionProps {
  events: CampaignEvent[];
  areaButtons: AreaButton[];
  villages: VillageOption[];
  eventTypes: EventTypeOption[];
  subscribeFormConfig: SubscribeFormConfig;
  defaultName: string;
  onSubmitSubscription: (payload: {
    fullName: string;
    email?: string;
    phoneNumber: string;
    villageName: string;
    eventIds: string[];
    channel: 'sms' | 'whatsapp' | 'both';
  }) => Promise<void>;
  initialWardFilter?: string;
  adminMode?: boolean;
  onAdminSaveEvent?: (ev: CampaignEvent) => Promise<void>;
  onAdminDeleteEvent?: (eventId: string) => Promise<void>;
  onAdminSaveAreaButton?: (btn: AreaButton) => Promise<void>;
  onAdminDeleteAreaButton?: (areaId: string) => Promise<void>;
  onAdminReorderAreaButtons?: (buttons: AreaButton[]) => Promise<void>;
  onAdminSaveVillage?: (v: VillageOption) => Promise<void>;
  onAdminDeleteVillage?: (villageId: string) => Promise<void>;
  onAdminSaveEventType?: (et: EventTypeOption) => Promise<void>;
  onAdminDeleteEventType?: (typeId: string) => Promise<void>;
  onAdminReorderEventTypes?: (types: EventTypeOption[]) => Promise<void>;
  onAdminSaveSubscribeFormConfig?: (cfg: SubscribeFormConfig) => Promise<void>;
}

export function EventsSection({
  events,
  areaButtons,
  villages,
  eventTypes,
  subscribeFormConfig,
  defaultName,
  onSubmitSubscription,
  initialWardFilter = 'All Areas',
  adminMode = false,
  onAdminSaveEvent,
  onAdminDeleteEvent,
  onAdminSaveAreaButton,
  onAdminDeleteAreaButton,
  onAdminReorderAreaButtons,
  onAdminSaveVillage,
  onAdminDeleteVillage,
  onAdminSaveEventType,
  onAdminDeleteEventType,
  onAdminReorderEventTypes,
  onAdminSaveSubscribeFormConfig,
}: EventsSectionProps) {
  const activeVillages = useMemo(
    () => villages.filter((v) => v.active !== false),
    [villages],
  );
  const villageNames = useMemo(() => {
    const names = activeVillages.map((v) => v.name);
    return names.length > 0 ? names : [...WARDS];
  }, [activeVillages]);

  const activeEventTypes = useMemo(
    () => eventTypes.filter((t) => t.active !== false),
    [eventTypes],
  );

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedWardFilter, setSelectedWardFilter] = useState<string>(initialWardFilter);
  const areaScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollAreasLeft, setCanScrollAreasLeft] = useState(false);
  const [canScrollAreasRight, setCanScrollAreasRight] = useState(false);
  const dragStateRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [draggingAreaId, setDraggingAreaId] = useState<string | null>(null);
  const [dragAreaList, setDragAreaList] = useState<AreaButton[] | null>(null);
  const dragAreaListRef = useRef<AreaButton[] | null>(null);

  const [draggingTypeId, setDraggingTypeId] = useState<string | null>(null);
  const [dragTypeList, setDragTypeList] = useState<EventTypeOption[] | null>(null);
  const dragTypeListRef = useRef<EventTypeOption[] | null>(null);

  const [fullName, setFullName] = useState(defaultName);
  const [emailInput, setEmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [villageName, setVillageName] = useState<string>(villageNames[0] || WARDS[0]);
  const [smsActive, setSmsActive] = useState(true);
  const [whatsappActive, setWhatsappActive] = useState(false);
  const [showChannelHint, setShowChannelHint] = useState(false);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(() =>
    events.slice(0, 2).map((e) => e.id),
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [successDetails, setSuccessDetails] = useState('');

  // Admin inline modal states (visually preserves exact user-side Events section)
  const [editingAreaButton, setEditingAreaButton] = useState<AreaButton | null>(null);
  const [savingArea, setSavingArea] = useState(false);
  const [areaError, setAreaError] = useState<string | null>(null);

  const [editingEventType, setEditingEventType] = useState<EventTypeOption | null>(null);
  const [savingEventType, setSavingEventType] = useState(false);
  const [eventTypeError, setEventTypeError] = useState<string | null>(null);

  const [formEditorTab, setFormEditorTab] = useState<'villages' | 'form' | null>(null);
  const [draftFormConfig, setDraftFormConfig] = useState<SubscribeFormConfig>(subscribeFormConfig);
  const [savingFormConfig, setSavingFormConfig] = useState(false);
  const [formConfigError, setFormConfigError] = useState<string | null>(null);
  const [newVillageInput, setNewVillageInput] = useState('');
  const [savingVillage, setSavingVillage] = useState(false);
  const [villageError, setVillageError] = useState<string | null>(null);

  const [editingEvent, setEditingEvent] = useState<CampaignEvent | null>(null);
  const [eventUploading, setEventUploading] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [adminEventError, setAdminEventError] = useState<string | null>(null);

  useEffect(() => {
    if (villageNames.length > 0 && !villageNames.includes(villageName)) {
      setVillageName(villageNames[0]);
    }
  }, [villageNames, villageName]);

  useEffect(() => {
    if (
      selectedCategory !== 'All' &&
      !activeEventTypes.some((et) => et.id === selectedCategory)
    ) {
      setSelectedCategory('All');
    }
  }, [activeEventTypes, selectedCategory]);

  const channel: 'sms' | 'whatsapp' | 'both' =
    smsActive && whatsappActive ? 'both' : whatsappActive ? 'whatsapp' : 'sms';

  const toggleSms = () => {
    if (smsActive && !whatsappActive) {
      setWhatsappActive(true);
      setSmsActive(false);
    } else {
      setSmsActive((prev) => !prev);
    }
  };

  const toggleWhatsapp = () => {
    if (whatsappActive && !smsActive) {
      setSmsActive(true);
      setWhatsappActive(false);
    } else {
      setWhatsappActive((prev) => !prev);
    }
  };

  const visibleAreaButtons = useMemo(() => {
    if (areaButtons.length > 0) {
      return areaButtons.filter((b) => b.active !== false);
    }
    const list: AreaButton[] = [
      { id: 'area-all', label: 'All Areas', filterValue: 'All Areas', order: 0, active: true },
    ];
    const seen = new Set<string>();
    events.forEach((ev, idx) => {
      const area = ev.venue || ev.ward;
      if (area && !seen.has(area)) {
        seen.add(area);
        list.push({
          id: `area-auto-${idx}`,
          label: area,
          filterValue: area,
          order: idx + 1,
          active: true,
        });
      }
    });
    return list;
  }, [areaButtons, events]);

  const displayedAreaButtons = dragAreaList ?? visibleAreaButtons;
  const displayedEventTypes = dragTypeList ?? activeEventTypes;

  const updateAreaScrollArrows = () => {
    const el = areaScrollRef.current;
    if (!el) return;
    setCanScrollAreasLeft(el.scrollLeft > 4);
    setCanScrollAreasRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateAreaScrollArrows();
    const timer = window.setTimeout(updateAreaScrollArrows, 80);
    window.addEventListener('resize', updateAreaScrollArrows);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', updateAreaScrollArrows);
    };
  }, [displayedAreaButtons.length, selectedWardFilter, adminMode]);

  const startAreaDrag = (e: React.PointerEvent, sourceId: string) => {
    if (!adminMode || !onAdminReorderAreaButtons) return;
    e.stopPropagation();
    e.preventDefault();
    const initialList = [...visibleAreaButtons];
    setDraggingAreaId(sourceId);
    setDragAreaList(initialList);
    dragAreaListRef.current = initialList;

    const onPointerMove = (moveEv: PointerEvent) => {
      const elUnderPointer = document.elementFromPoint(moveEv.clientX, moveEv.clientY);
      const targetBtn = elUnderPointer?.closest<HTMLElement>('[data-area-item]');
      const targetId = targetBtn?.dataset.areaItem;
      if (!targetId || targetId === sourceId) return;

      const current = dragAreaListRef.current;
      if (!current) return;
      const fromIdx = current.findIndex((b) => b.id === sourceId);
      const toIdx = current.findIndex((b) => b.id === targetId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

      const next = [...current];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      dragAreaListRef.current = next;
      setDragAreaList(next);
    };

    const finishDrag = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      const finalOrder = dragAreaListRef.current;
      setDraggingAreaId(null);
      setDragAreaList(null);
      dragAreaListRef.current = null;
      if (finalOrder && finalOrder.length > 0) {
        const normalized = finalOrder.map((btn, idx) => ({ ...btn, order: idx }));
        void onAdminReorderAreaButtons(normalized);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  };

  const startEventTypeDrag = (e: React.PointerEvent, sourceId: string) => {
    if (!adminMode || !onAdminReorderEventTypes) return;
    e.stopPropagation();
    e.preventDefault();
    const initialList = [...activeEventTypes];
    setDraggingTypeId(sourceId);
    setDragTypeList(initialList);
    dragTypeListRef.current = initialList;

    const onPointerMove = (moveEv: PointerEvent) => {
      const elUnderPointer = document.elementFromPoint(moveEv.clientX, moveEv.clientY);
      const targetEl = elUnderPointer?.closest<HTMLElement>('[data-etype-item]');
      const targetId = targetEl?.dataset.etypeItem;
      if (!targetId || targetId === sourceId) return;

      const current = dragTypeListRef.current;
      if (!current) return;
      const fromIdx = current.findIndex((t) => t.id === sourceId);
      const toIdx = current.findIndex((t) => t.id === targetId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

      const next = [...current];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      dragTypeListRef.current = next;
      setDragTypeList(next);
    };

    const finishDrag = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      const finalOrder = dragTypeListRef.current;
      setDraggingTypeId(null);
      setDragTypeList(null);
      dragTypeListRef.current = null;
      if (finalOrder && finalOrder.length > 0) {
        const normalized = finalOrder.map((t, idx) => ({ ...t, order: idx }));
        void onAdminReorderEventTypes(normalized);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  };

  const resolveEventType = (categoryValue: string) =>
    activeEventTypes.find(
      (et) =>
        et.id === categoryValue ||
        et.legacyKey === categoryValue ||
        et.name.toLowerCase() === categoryValue.toLowerCase(),
    );

  const getEventTypeLabel = (categoryValue: string) =>
    resolveEventType(categoryValue)?.name || categoryValue;

  const filteredEvents = useMemo(() => {
    const selectedType =
      selectedCategory === 'All'
        ? null
        : activeEventTypes.find((et) => et.id === selectedCategory);

    return events.filter((ev) => {
      const catOk =
        selectedCategory === 'All' ||
        (selectedType
          ? ev.category === selectedType.id ||
            (Boolean(selectedType.legacyKey) && ev.category === selectedType.legacyKey) ||
            ev.category.toLowerCase() === selectedType.name.toLowerCase()
          : ev.category === selectedCategory);
      const filterLower = selectedWardFilter.toLowerCase();
      const wardOk =
        selectedWardFilter === 'All Areas' ||
        ev.venue === selectedWardFilter ||
        ev.ward === selectedWardFilter ||
        ev.venue.toLowerCase().includes(filterLower) ||
        ev.ward.toLowerCase().includes(filterLower);
      return catOk && wardOk;
    });
  }, [events, selectedCategory, selectedWardFilter, activeEventTypes]);

  const toggleEventSelection = (eventId: string) => {
    setSelectedEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId],
    );
  };

  const handleQuickFollowEvent = (ev: CampaignEvent) => {
    setVillageName(ev.ward);
    setSelectedEventIds((prev) => (prev.includes(ev.id) ? prev : [...prev, ev.id]));
    const formEl = document.getElementById('phone-subscribe-panel');
    formEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = (fullName || defaultName).trim();
    const normalizedPhone = normalizeKenyanPhone(phoneInput);

    if (trimmedName.length < 2 || trimmedName.length > FIELD_LIMITS.displayNameMax) {
      setErrorMsg('Please enter your name (2–100 characters).');
      return;
    }
    if (!PHONE_REGEX.test(normalizedPhone)) {
      setErrorMsg('Please enter a valid phone number (for example 0712345678).');
      return;
    }
    if (selectedEventIds.length === 0) {
      setErrorMsg('Please choose at least one event to follow.');
      return;
    }
    if (selectedEventIds.length > FIELD_LIMITS.eventIdsMax) {
      setErrorMsg(`You can follow up to ${FIELD_LIMITS.eventIdsMax} events at a time.`);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitSubscription({
        fullName: trimmedName,
        email: emailInput.trim() || undefined,
        phoneNumber: normalizedPhone,
        villageName,
        eventIds: selectedEventIds,
        channel,
      });
      setSuccessDetails(
        `Successfully subscribed ${normalizedPhone} for reminders in ${villageName} via ${channel.toUpperCase()}!`,
      );
      setSuccessModalOpen(true);
      setPhoneInput('');
      setEmailInput('');
      window.setTimeout(() => {
        setSuccessModalOpen(false);
      }, 4500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save phone reminder.');
    } finally {
      setSubmitting(false);
    }
  };

  const startNewEvent = () => {
    setAdminEventError(null);
    const defaultCategory =
      activeEventTypes[0]?.legacyKey || activeEventTypes[0]?.name || 'Duvet Drive';
    setEditingEvent({
      id: `evt-${Date.now()}`,
      title: '',
      category: defaultCategory,
      ward: villageNames[0] || WARDS[0],
      venue: '',
      eventDateIso: '2027-01-20',
      timeLabel: '10:00 AM',
      summary: '',
      duvetAllocation: 250,
      status: 'upcoming',
      imageUrl: '/src/assets/images/hero_eduve_rally_1796992321998.jpg',
      showImage: true,
    });
  };

  const openFormEditor = (tab: 'villages' | 'form') => {
    setFormConfigError(null);
    setVillageError(null);
    setDraftFormConfig({ ...subscribeFormConfig });
    setFormEditorTab(tab);
  };

  const handleSaveEventTypeForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEventType || !onAdminSaveEventType) return;
    setEventTypeError(null);
    const cleanName = editingEventType.name.trim();
    if (cleanName.length < 2) {
      setEventTypeError('Event type name must be at least 2 characters.');
      return;
    }
    setSavingEventType(true);
    try {
      await onAdminSaveEventType({
        ...editingEventType,
        name: cleanName,
        active: true,
      });
      setEditingEventType(null);
    } catch (err) {
      setEventTypeError(err instanceof Error ? err.message : 'Unable to save event type.');
    } finally {
      setSavingEventType(false);
    }
  };

  const handleAddVillageOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdminSaveVillage) return;
    setVillageError(null);
    const cleanName = newVillageInput.trim();
    if (cleanName.length < 2) {
      setVillageError('Please enter a village name (at least 2 characters).');
      return;
    }
    if (activeVillages.some((v) => v.name.toLowerCase() === cleanName.toLowerCase())) {
      setVillageError('That village name is already in the list.');
      return;
    }
    setSavingVillage(true);
    try {
      await onAdminSaveVillage({
        id: `vil-${Date.now()}`,
        name: cleanName,
        order: villages.length,
        active: true,
      });
      setNewVillageInput('');
      setVillageName(cleanName);
    } catch (err) {
      setVillageError(err instanceof Error ? err.message : 'Unable to add village.');
    } finally {
      setSavingVillage(false);
    }
  };

  const handleSaveFormConfigModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdminSaveSubscribeFormConfig) return;
    setFormConfigError(null);
    setSavingFormConfig(true);
    try {
      await onAdminSaveSubscribeFormConfig(draftFormConfig);
      setFormEditorTab(null);
    } catch (err) {
      setFormConfigError(err instanceof Error ? err.message : 'Unable to save form details.');
    } finally {
      setSavingFormConfig(false);
    }
  };

  const handleSaveAreaButtonForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAreaButton || !onAdminSaveAreaButton) return;
    setAreaError(null);
    const cleanLabel = editingAreaButton.label.trim();
    const cleanFilter = (editingAreaButton.filterValue || cleanLabel).trim();
    if (!cleanLabel) return;
    setSavingArea(true);
    try {
      await onAdminSaveAreaButton({
        ...editingAreaButton,
        label: cleanLabel,
        filterValue: cleanFilter,
        active: true,
      });
      setEditingAreaButton(null);
    } catch (err) {
      setAreaError(err instanceof Error ? err.message : 'Unable to save area button.');
    } finally {
      setSavingArea(false);
    }
  };

  const handleSaveEventForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !onAdminSaveEvent) return;
    setAdminEventError(null);
    setSavingEvent(true);
    try {
      await onAdminSaveEvent(editingEvent);
      setEditingEvent(null);
    } catch (err) {
      setAdminEventError(err instanceof Error ? err.message : 'Could not publish event.');
    } finally {
      setSavingEvent(false);
    }
  };

  return (
    <section id="events" className="bg-white text-neutral-950 py-16 lg:py-20 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Event Area Buttons placed right above Events title */}
        <div className="mb-8">
          <div className="flex items-center justify-between gap-2.5 mb-2.5 min-h-[24px]">
            <span className="font-mono text-xs font-bold text-neutral-500 uppercase tracking-wider shrink-0">
              EVENT AREA:
            </span>

            {adminMode && onAdminSaveAreaButton && (
              <button
                type="button"
                onClick={() => {
                  setAreaError(null);
                  setEditingAreaButton({
                    id: `area-${Date.now()}`,
                    label: '',
                    filterValue: '',
                    order: areaButtons.length,
                    active: true,
                  });
                }}
                className="inline-flex items-center gap-1 px-3 py-1 bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Area</span>
              </button>
            )}
          </div>

          <div className="relative">
            <div
              ref={areaScrollRef}
              onScroll={updateAreaScrollArrows}
              onMouseDown={(e) => {
                if (draggingAreaId) return;
                const el = areaScrollRef.current;
                if (!el) return;
                dragStateRef.current = {
                  active: true,
                  startX: e.pageX - el.offsetLeft,
                  scrollLeft: el.scrollLeft,
                  moved: false,
                };
              }}
              onMouseMove={(e) => {
                if (draggingAreaId) return;
                const el = areaScrollRef.current;
                if (!el || !dragStateRef.current.active) return;
                const x = e.pageX - el.offsetLeft;
                const walk = x - dragStateRef.current.startX;
                if (Math.abs(walk) > 4) {
                  dragStateRef.current.moved = true;
                }
                el.scrollLeft = dragStateRef.current.scrollLeft - walk;
              }}
              onMouseUp={() => {
                dragStateRef.current.active = false;
              }}
              onMouseLeave={() => {
                dragStateRef.current.active = false;
              }}
              className={`flex items-center gap-2.5 overflow-x-auto no-scrollbar touch-pan-x pb-2 cursor-grab active:cursor-grabbing ${
                canScrollAreasRight ? 'pr-10' : ''
              } ${canScrollAreasLeft ? 'pl-8' : ''}`}
            >
              {displayedAreaButtons.map((item) => {
                const isSelected = selectedWardFilter === item.filterValue;
                const isDragging = draggingAreaId === item.id;
                return (
                  <div
                    key={item.id}
                    data-area-item={item.id}
                    className={`relative shrink-0 group/area transition-transform ${
                      isDragging ? 'scale-[1.03] opacity-90 z-10' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (dragStateRef.current.moved) {
                          dragStateRef.current.moved = false;
                          return;
                        }
                        setSelectedWardFilter(item.filterValue);
                      }}
                      className={`relative w-[164px] sm:w-[180px] h-[44px] ${
                        adminMode ? 'pl-7 pr-12' : 'px-3'
                      } rounded-lg font-mono text-xs font-bold tracking-tight border transition-all text-center flex items-center justify-center cursor-pointer select-none overflow-hidden ${
                        isSelected
                          ? 'bg-[#D91E2A] text-white border-red-700 shadow-[0_2px_0_0_#99131c] ring-2 ring-red-400/40'
                          : 'bg-neutral-900 text-neutral-100 border-neutral-700/80 hover:bg-neutral-800 shadow-[0_2px_0_0_#171717] active:shadow-none active:translate-y-0.5'
                      }`}
                    >
                      <span className="truncate block w-full">{item.label}</span>
                    </button>

                    {adminMode && onAdminReorderAreaButtons && (
                      <button
                        type="button"
                        aria-label={`Drag to reorder ${item.label}`}
                        title="Drag to reorder"
                        onPointerDown={(e) => startAreaDrag(e, item.id)}
                        className="absolute left-1 top-1/2 -translate-y-1/2 p-1 rounded text-white/75 hover:text-white hover:bg-white/15 touch-none cursor-grab active:cursor-grabbing"
                      >
                        <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}

                    {adminMode && onAdminSaveAreaButton && (
                      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                        <button
                          type="button"
                          aria-label={`Rename ${item.label}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setAreaError(null);
                            setEditingAreaButton({ ...item });
                          }}
                          className="p-1 rounded bg-white/15 hover:bg-white text-white hover:text-neutral-950 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        {onAdminDeleteAreaButton && (
                          <button
                            type="button"
                            aria-label={`Remove ${item.label}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdminDeleteAreaButton(item.id);
                            }}
                            className="p-1 rounded bg-white/15 hover:bg-red-600 text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {canScrollAreasLeft && (
              <button
                type="button"
                aria-label="Scroll area buttons left"
                onClick={() => areaScrollRef.current?.scrollBy({ left: -220, behavior: 'smooth' })}
                className="absolute left-0 top-[2px] h-[40px] w-7 rounded-lg bg-white/95 border border-neutral-300 text-neutral-800 hover:text-[#D91E2A] hover:border-[#D91E2A] shadow-sm flex items-center justify-center transition-colors cursor-pointer z-10"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            {canScrollAreasRight && (
              <div className="absolute right-0 top-0 bottom-2 flex items-center pl-4 bg-gradient-to-l from-white via-white/90 to-transparent pointer-events-none z-10">
                <button
                  type="button"
                  aria-label="More event areas to the right"
                  title="See more event areas"
                  onClick={() => areaScrollRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
                  className="pointer-events-auto h-[40px] w-7 rounded-lg bg-neutral-950 hover:bg-[#D91E2A] text-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Events Heading & Leftward-Expanding Event Type Strip */}
        <div className="mb-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950">
                Events
              </h2>
              {adminMode && onAdminSaveEvent && (
                <button
                  type="button"
                  onClick={startNewEvent}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Schedule Event</span>
                </button>
              )}
            </div>

            {adminMode && onAdminSaveEventType && (
              <button
                type="button"
                onClick={() => {
                  setEventTypeError(null);
                  setEditingEventType({
                    id: `et-${Date.now()}`,
                    name: '',
                    order: eventTypes.length,
                    active: true,
                  });
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Event Type</span>
              </button>
            )}
          </div>

          <div className="w-full flex justify-start lg:justify-end">
            <div className="inline-flex flex-wrap justify-start lg:justify-end items-center gap-1 p-1 bg-neutral-100 rounded-lg max-w-full">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === 'All'
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-700 hover:text-neutral-950'
                }`}
              >
                All
              </button>

              {displayedEventTypes.map((et) => (
                <div
                  key={et.id}
                  data-etype-item={et.id}
                  className={`inline-flex items-center gap-0.5 shrink-0 rounded-md transition-transform ${
                    draggingTypeId === et.id ? 'bg-white shadow-sm scale-[1.03]' : ''
                  }`}
                >
                  {adminMode && onAdminReorderEventTypes && (
                    <button
                      type="button"
                      aria-label={`Drag to reorder ${et.name}`}
                      title="Drag to reorder"
                      onPointerDown={(e) => startEventTypeDrag(e, et.id)}
                      className="p-1.5 rounded text-neutral-500 hover:text-neutral-950 hover:bg-neutral-200 touch-none cursor-grab active:cursor-grabbing"
                    >
                      <GripVertical className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedCategory(et.id)}
                    className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === et.id
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-700 hover:text-neutral-950'
                    }`}
                  >
                    {et.name}
                  </button>

                  {adminMode && onAdminSaveEventType && (
                    <button
                      type="button"
                      aria-label={`Edit event type ${et.name}`}
                      onClick={() => {
                        setEventTypeError(null);
                        setEditingEventType({ ...et });
                      }}
                      className="p-1.5 rounded text-neutral-500 hover:text-neutral-950 hover:bg-neutral-200 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  )}

                  {adminMode && onAdminDeleteEventType && activeEventTypes.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove event type ${et.name}`}
                      onClick={() => onAdminDeleteEventType(et.id)}
                      className="p-1.5 rounded text-neutral-500 hover:text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Events Schedule List */}
          <div className="lg:col-span-7 space-y-5">
            {filteredEvents.length === 0 ? (
              <div className="border border-neutral-200 rounded-xl p-10 text-center bg-neutral-50">
                <p className="font-display font-bold text-lg text-neutral-900 mb-1">
                  No events in this area yet
                </p>
                <p className="text-sm text-neutral-600">
                  Switch your area or type filter above to see all scheduled events.
                </p>
              </div>
            ) : (
              filteredEvents.map((ev, index) => {
                const isSelected = selectedEventIds.includes(ev.id);
                const fancyDate = formatFancyEventDate(ev.eventDateIso);
                const displayPhoto = Boolean(ev.showImage && ev.imageUrl);

                return (
                  <motion.article
                    key={ev.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.35, delay: index * 0.04 }}
                    className="group bg-white border border-neutral-200 hover:border-neutral-400 rounded-xl overflow-hidden transition-all"
                  >
                    <div className="flex flex-col sm:flex-row">
                      {displayPhoto && (
                        <div className="sm:w-48 md:w-52 shrink-0 bg-neutral-100 relative overflow-hidden aspect-[16/10] sm:aspect-auto">
                          <img
                            src={ev.imageUrl}
                            alt={ev.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      )}

                      <div className="flex-1 p-5 flex flex-col sm:flex-row gap-4 items-start">
                        {/* Fancy Editorial Date Plaque */}
                        <div className="rounded-xl overflow-hidden border border-neutral-200 bg-neutral-50 min-w-[96px] shrink-0 text-center">
                          <div className="bg-[#D91E2A] text-white text-[11px] font-semibold py-1 px-2.5">
                            {fancyDate.monthLong || 'Event'}
                          </div>
                          <div className="px-3 py-2 space-y-0.5">
                            <div className="font-display text-3xl font-extrabold text-neutral-950 leading-none">
                              {fancyDate.dayNum}
                            </div>
                            <div className="text-xs font-semibold text-neutral-700">
                              {fancyDate.weekday}
                            </div>
                            <div className="text-[11px] text-neutral-500 pt-0.5 border-t border-neutral-200">
                              {ev.timeLabel}
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                            <span className="font-semibold text-[#D91E2A]">
                              {getEventTypeLabel(ev.category)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{ev.ward}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-neutral-700 font-medium">
                              {ev.duvetAllocation} Duvets
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-neutral-950 leading-snug">
                            {ev.title}
                          </h3>

                          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                            <CalendarDays className="w-3.5 h-3.5 text-[#D91E2A]" aria-hidden="true" />
                            <span>
                              {fancyDate.fullLabel} at {ev.timeLabel}
                            </span>
                          </div>

                          <p className="text-sm text-neutral-600 leading-relaxed">{ev.summary}</p>

                          <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                              <MapPin className="w-3.5 h-3.5 text-[#D91E2A]" aria-hidden="true" />
                              <span>{ev.venue}</span>
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {adminMode && onAdminSaveEvent && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onAdminSaveEvent({ ...ev, showImage: !ev.showImage })}
                                    title={ev.showImage ? 'Hide event photo' : 'Show event photo'}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border border-neutral-300 hover:bg-neutral-100 cursor-pointer"
                                  >
                                    {ev.showImage ? (
                                      <Eye className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                                    ) : (
                                      <EyeOff className="w-3.5 h-3.5 text-neutral-500" aria-hidden="true" />
                                    )}
                                    <span>{ev.showImage ? 'Photo On' : 'Photo Off'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAdminEventError(null);
                                      setEditingEvent({ ...ev });
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg bg-neutral-950 text-white hover:bg-[#D91E2A] cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                    <span>Edit</span>
                                  </button>

                                  {onAdminDeleteEvent && (
                                    <button
                                      type="button"
                                      onClick={() => onAdminDeleteEvent(ev.id)}
                                      aria-label={`Delete ${ev.title}`}
                                      className="p-2 min-h-[34px] border border-neutral-300 rounded-lg text-neutral-600 hover:text-red-700 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => handleQuickFollowEvent(ev)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                  isSelected
                                    ? 'bg-neutral-950 text-white'
                                    : 'bg-neutral-100 hover:bg-[#D91E2A] hover:text-white text-neutral-900'
                                }`}
                              >
                                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{isSelected ? 'Reminded' : 'Remind me'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })
            )}
          </div>

          {/* Right Column: Glowing Crimson-Black Subscription Form matching exact visual design */}
          <div id="phone-subscribe-panel" className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="relative rounded-[28px] bg-[#0B0406] text-white p-6 sm:p-7 border-2 border-[#E11D2E] shadow-[0_0_32px_rgba(225,29,46,0.38),inset_0_0_24px_rgba(225,29,46,0.14)] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -left-16 w-72 h-72 rounded-full bg-[#D91E2A]/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -right-12 w-64 h-64 rounded-full bg-[#D91E2A]/15 blur-3xl"
              />

              {adminMode && (onAdminSaveSubscribeFormConfig || onAdminSaveVillage) && (
                <div className="relative flex flex-wrap items-center justify-end gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => openFormEditor('villages')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-[#D91E2A] text-white text-[11px] font-semibold rounded-md border border-white/15 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    <span>Villages ({villageNames.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openFormEditor('form')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-[#D91E2A] text-white text-[11px] font-semibold rounded-md border border-white/15 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    <span>Edit Form Details</span>
                  </button>
                </div>
              )}

              <div className="relative flex items-start justify-between gap-3 mb-6">
                <div className="flex items-start gap-3.5">
                  <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#3C070C] via-[#1B0507] to-[#0D0304] border border-[#E11D2E]/85 shadow-[0_0_20px_rgba(225,29,46,0.55)] flex items-center justify-center shrink-0">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-4 border-l-2 border-[#FF2E3B] rounded-full mr-0.5 opacity-90"
                    />
                    <Bell className="w-6 h-6 text-white fill-white/95" aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-4 border-r-2 border-[#FF2E3B] rounded-full ml-0.5 opacity-90"
                    />
                  </div>

                  <div>
                    <h3 className="font-display text-2xl sm:text-[26px] font-extrabold leading-[1.1] tracking-tight text-white">
                      {subscribeFormConfig.headingTop}
                      <span className="block text-[#FF2434]">
                        {subscribeFormConfig.headingHighlight}
                      </span>
                    </h3>
                    <p className="text-xs sm:text-[13px] italic text-neutral-300 mt-1.5">
                      {subscribeFormConfig.subtitle}
                    </p>
                  </div>
                </div>

                <div aria-hidden="true" className="grid grid-cols-4 gap-1.5 pt-1 shrink-0">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <span
                      key={idx}
                      className="w-1.5 h-1.5 rounded-full bg-[#D91E2A]/80"
                    />
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="relative space-y-4">
                <div>
                  <label
                    htmlFor="sub-name"
                    className="flex items-center gap-2 text-xs font-semibold text-white mb-1.5"
                  >
                    <User className="w-3.5 h-3.5 text-[#E11D2E]" aria-hidden="true" />
                    <span aria-hidden="true" className="h-3.5 w-px bg-[#E11D2E]/60" />
                    <span>{subscribeFormConfig.nameLabel}</span>
                  </label>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-neutral-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="sub-name"
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.displayNameMax}
                      value={fullName || defaultName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={subscribeFormConfig.namePlaceholder}
                      className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] bg-[#160B0D]/95 border border-[#D91E2A]/75 rounded-xl shadow-[0_0_12px_rgba(217,30,42,0.16)] text-sm text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#FF2E3B] focus:shadow-[0_0_16px_rgba(255,46,59,0.4)]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sub-email"
                    className="flex items-center gap-2 text-xs font-semibold text-white mb-1.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#E11D2E]" aria-hidden="true" />
                    <span aria-hidden="true" className="h-3.5 w-px bg-[#E11D2E]/60" />
                    <span>{subscribeFormConfig.emailLabel}</span>
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-neutral-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="sub-email"
                      type="email"
                      required
                      maxLength={160}
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder={subscribeFormConfig.emailPlaceholder}
                      className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] bg-[#160B0D]/95 border border-[#D91E2A]/75 rounded-xl shadow-[0_0_12px_rgba(217,30,42,0.16)] text-sm text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#FF2E3B] focus:shadow-[0_0_16px_rgba(255,46,59,0.4)]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sub-phone"
                    className="flex items-center gap-2 text-xs font-semibold text-white mb-1.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#E11D2E]" aria-hidden="true" />
                    <span aria-hidden="true" className="h-3.5 w-px bg-[#E11D2E]/60" />
                    <span>{subscribeFormConfig.phoneLabel}</span>
                  </label>
                  <div className="relative">
                    <Phone
                      className="w-4 h-4 text-neutral-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="sub-phone"
                      type="tel"
                      required
                      maxLength={16}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder={subscribeFormConfig.phonePlaceholder}
                      className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] bg-[#160B0D]/95 border border-[#D91E2A]/75 rounded-xl shadow-[0_0_12px_rgba(217,30,42,0.16)] text-sm font-mono text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#FF2E3B] focus:shadow-[0_0_16px_rgba(255,46,59,0.4)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-5">
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <label
                        htmlFor="sub-ward"
                        className="flex items-center gap-1.5 text-xs font-semibold text-white"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#E11D2E]" aria-hidden="true" />
                        <span aria-hidden="true" className="h-3.5 w-px bg-[#E11D2E]/60" />
                        <span>{subscribeFormConfig.villageLabel}</span>
                      </label>
                      {adminMode && onAdminSaveVillage && (
                        <button
                          type="button"
                          onClick={() => openFormEditor('villages')}
                          title="Add or remove village names"
                          className="text-[10px] font-semibold text-[#FF4A57] hover:text-white underline cursor-pointer shrink-0"
                        >
                          Edit List
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Landmark
                        className="w-4 h-4 text-neutral-200 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        id="sub-ward"
                        value={villageName}
                        onChange={(e) => setVillageName(e.target.value)}
                        className="appearance-none w-full pl-9 pr-8 py-2.5 min-h-[44px] bg-[#160B0D]/95 border border-[#D91E2A]/75 rounded-xl shadow-[0_0_12px_rgba(217,30,42,0.16)] text-xs sm:text-sm text-white focus:outline-none focus:border-[#FF2E3B]"
                      >
                        {villageNames.map((w) => (
                          <option key={w} value={w} className="bg-neutral-950 text-white">
                            {w}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-neutral-300 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-7">
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-[#FF3B47] flex items-center gap-1">
                        <span aria-hidden="true" className="text-[#FF3B47] font-bold">
                          ╲│╱
                        </span>
                        <span>{subscribeFormConfig.reachPrompt}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowChannelHint((prev) => !prev)}
                        title="Select SMS, WhatsApp, or both to receive updates on both."
                        aria-label="Channel selection help"
                        className="text-[#FF3B47] hover:text-white cursor-pointer shrink-0"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 min-h-[44px]">
                      <button
                        type="button"
                        onClick={toggleSms}
                        className={`px-3 py-2.5 min-h-[44px] text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          smsActive
                            ? 'bg-gradient-to-r from-[#D91E2A] to-[#FF2A38] text-white border-[#FF6B75]/75 shadow-[0_0_18px_rgba(225,29,46,0.6)]'
                            : 'bg-[#161012] text-neutral-300 border-neutral-600/80 hover:border-neutral-400 hover:text-white'
                        }`}
                      >
                        {smsActive && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        <span>{subscribeFormConfig.smsLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleWhatsapp}
                        className={`px-3 py-2.5 min-h-[44px] text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          whatsappActive
                            ? 'bg-gradient-to-r from-[#D91E2A] to-[#FF2A38] text-white border-[#FF6B75]/75 shadow-[0_0_18px_rgba(225,29,46,0.6)]'
                            : 'bg-[#161012] text-neutral-300 border-neutral-600/80 hover:border-neutral-400 hover:text-white'
                        }`}
                      >
                        {whatsappActive ? (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        ) : (
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{subscribeFormConfig.whatsappLabel}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {(showChannelHint || (smsActive && whatsappActive)) && (
                  <p className="text-[11px] text-red-300 font-medium text-right">
                    {smsActive && whatsappActive
                      ? `Both ${subscribeFormConfig.smsLabel} & ${subscribeFormConfig.whatsappLabel} alerts are selected`
                      : `Click both ${subscribeFormConfig.smsLabel} and ${subscribeFormConfig.whatsappLabel} to get alerts on both.`}
                  </p>
                )}

                <div>
                  <span className="flex items-center gap-2 text-xs font-semibold text-white mb-2">
                    <CalendarDays className="w-3.5 h-3.5 text-[#E11D2E]" aria-hidden="true" />
                    <span aria-hidden="true" className="h-3.5 w-px bg-[#E11D2E]/60" />
                    <span>
                      {subscribeFormConfig.eventsLabel} ({selectedEventIds.length} picked)
                    </span>
                  </span>

                  <div className="max-h-44 overflow-y-auto space-y-2 pr-1 md:pr-2 no-scrollbar md:eduve-red-scroll touch-pan-y">
                    {events.map((ev) => {
                      const checked = selectedEventIds.includes(ev.id);
                      const fancy = formatFancyEventDate(ev.eventDateIso);
                      return (
                        <label
                          key={ev.id}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                            checked
                              ? 'bg-[#1B090C] border-[#E11D2E] text-white shadow-[0_0_12px_rgba(225,29,46,0.2)]'
                              : 'bg-[#161113]/90 border-neutral-700/80 text-neutral-300 hover:border-neutral-500'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleEventSelection(ev.id)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-[#E11D2E] text-white shadow-[0_0_8px_rgba(225,29,46,0.6)]'
                                : 'bg-neutral-400/80 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                          <span className="leading-snug truncate">
                            <span className="font-bold text-white">{ev.ward}</span>
                            <span aria-hidden="true" className="mx-1 text-neutral-400">
                              ·
                            </span>
                            <span className={checked ? 'text-neutral-200' : 'text-neutral-400'}>
                              {fancy.shortLabel}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs text-red-300 bg-red-950/70 border border-red-700 rounded-xl px-3 py-2">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 min-h-[48px] rounded-full bg-gradient-to-r from-[#D91E2A] via-[#F02331] to-[#C41622] hover:brightness-110 disabled:opacity-60 text-white text-base font-bold shadow-[0_0_24px_rgba(225,29,46,0.55)] flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Subscribing...' : subscribeFormConfig.submitLabel}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Cheerful Flower Pop-Up Modal upon successful subscription */}
      {successModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
        >
          <div className="bg-white text-neutral-950 rounded-2xl max-w-sm w-full p-6 text-center space-y-4 border border-neutral-200 shadow-2xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-red-100 rounded-full blur-xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-28 h-28 bg-pink-100 rounded-full blur-xl pointer-events-none" />

            <div className="w-16 h-16 bg-[#D91E2A]/10 text-[#D91E2A] rounded-full flex items-center justify-center mx-auto">
              <Flower2 className="w-9 h-9 animate-spin" style={{ animationDuration: '12s' }} />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-extrabold text-neutral-950">
                {subscribeFormConfig.successTitle}
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">{successDetails}</p>
            </div>

            <div className="pt-2 border-t border-neutral-100 flex flex-col items-center gap-1.5">
              <span className="font-display font-extrabold text-lg text-[#D91E2A] tracking-wide">
                {subscribeFormConfig.successSignature}
              </span>
              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSuccessModalOpen(false)}
              className="w-full py-2.5 px-4 bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Admin Modal: Add / Rename Area Button */}
      {adminMode && editingAreaButton && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveAreaButtonForm}
            className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {areaButtons.some((b) => b.id === editingAreaButton.id)
                  ? `Rename / Edit Button "${editingAreaButton.label}"`
                  : 'Add New Area Button'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingAreaButton(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Button Name (Displayed on button)
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editingAreaButton.label}
                  onChange={(e) =>
                    setEditingAreaButton({ ...editingAreaButton, label: e.target.value })
                  }
                  placeholder="e.g. Boitang'are Grounds"
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Matches Area / Venue Filter (Optional)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={editingAreaButton.filterValue}
                  onChange={(e) =>
                    setEditingAreaButton({ ...editingAreaButton, filterValue: e.target.value })
                  }
                  placeholder="e.g. Keumbu Market Square or All Areas"
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>

            {areaError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {areaError}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={savingArea}
                className="px-4 py-2 min-h-[38px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingArea ? 'Saving...' : 'Save Button'}
              </button>
              <button
                type="button"
                onClick={() => setEditingAreaButton(null)}
                className="px-4 py-2 min-h-[38px] border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg hover:bg-neutral-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Modal: Schedule / Edit Event */}
      {adminMode && editingEvent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEventForm}
            className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {events.some((ev) => ev.id === editingEvent.id)
                  ? `Edit "${editingEvent.title}"`
                  : 'Schedule & Publish New Event'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingEvent(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Event Type
                </label>
                <select
                  value={editingEvent.category}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      category: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  {activeEventTypes.map((et) => {
                    const optionVal = et.legacyKey || et.name;
                    return (
                      <option key={et.id} value={optionVal}>
                        {et.name}
                      </option>
                    );
                  })}
                  {!activeEventTypes.some(
                    (et) =>
                      (et.legacyKey || et.name) === editingEvent.category ||
                      et.name === editingEvent.category,
                  ) && (
                    <option value={editingEvent.category}>{editingEvent.category}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Area / Ward
                </label>
                <select
                  value={editingEvent.ward}
                  onChange={(e) => setEditingEvent({ ...editingEvent, ward: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  {villageNames.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                  {!villageNames.includes(editingEvent.ward) && (
                    <option value={editingEvent.ward}>{editingEvent.ward}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Venue / Meeting Place
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={editingEvent.venue}
                  onChange={(e) => setEditingEvent({ ...editingEvent, venue: e.target.value })}
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={editingEvent.eventDateIso}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, eventDateIso: e.target.value })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Time</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={editingEvent.timeLabel}
                  onChange={(e) => setEditingEvent({ ...editingEvent, timeLabel: e.target.value })}
                  placeholder="10:00 AM"
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Duvets Allocated
                </label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  required
                  value={editingEvent.duvetAllocation}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      duvetAllocation: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Status</label>
                <select
                  value={editingEvent.status}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      status: e.target.value as EventStatus,
                    })
                  }
                  className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="live">Happening Now</option>
                  <option value="completed">Finished</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Event Details
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={500}
                value={editingEvent.summary}
                onChange={(e) => setEditingEvent({ ...editingEvent, summary: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] border border-dashed border-neutral-400 rounded-lg text-xs font-semibold cursor-pointer hover:border-[#D91E2A]">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setEventUploading(true);
                    try {
                      const url = await compressAndUploadImage(file);
                      setEditingEvent({ ...editingEvent, imageUrl: url, showImage: true });
                    } catch (err) {
                      setAdminEventError(
                        err instanceof Error ? err.message : 'Event photo upload failed.',
                      );
                    } finally {
                      setEventUploading(false);
                    }
                  }}
                  className="sr-only"
                />
                <UploadCloud className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                <span>{eventUploading ? 'Uploading...' : 'Upload Event Photo'}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingEvent.showImage}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, showImage: e.target.checked })
                  }
                  className="accent-[#D91E2A]"
                />
                <span>Show this photo next to the event on the website</span>
              </label>
            </div>

            {adminEventError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {adminEventError}
              </p>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={eventUploading || savingEvent}
                className="px-5 py-2.5 min-h-[40px] bg-neutral-950 hover:bg-[#D91E2A] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingEvent ? 'Publishing...' : 'Publish Event to All Members'}
              </button>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2.5 min-h-[40px] border border-neutral-300 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Modal: Add / Edit Event Type */}
      {adminMode && editingEventType && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEventTypeForm}
            className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {activeEventTypes.some((t) => t.id === editingEventType.id)
                  ? `Edit Event Type "${editingEventType.name}"`
                  : 'Add New Event Type'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingEventType(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Event Type Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={editingEventType.name}
                onChange={(e) =>
                  setEditingEventType({ ...editingEventType, name: e.target.value })
                }
                placeholder="e.g. Women Empowerment, Ward Health Camp"
                className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
              />
            </div>

            {eventTypeError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {eventTypeError}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={savingEventType}
                className="px-4 py-2 min-h-[38px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savingEventType ? 'Saving...' : 'Save Event Type'}
              </button>
              <button
                type="button"
                onClick={() => setEditingEventType(null)}
                className="px-4 py-2 min-h-[38px] border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg hover:bg-neutral-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Modal: Manage Village Names & Edit Subscribe Form Details */}
      {adminMode && formEditorTab && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white text-neutral-950 border border-neutral-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold">
                  Manage Subscribe Form & Village List
                </h3>
                <p className="text-xs text-neutral-500">
                  Add or remove village names and edit the subscribe form labels and details.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setFormEditorTab(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-neutral-100 rounded-lg">
              <button
                type="button"
                onClick={() => setFormEditorTab('villages')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  formEditorTab === 'villages'
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-700 hover:text-neutral-950'
                }`}
              >
                Village Name List ({activeVillages.length})
              </button>
              <button
                type="button"
                onClick={() => setFormEditorTab('form')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  formEditorTab === 'form'
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-700 hover:text-neutral-950'
                }`}
              >
                Form Details & Text
              </button>
            </div>

            {formEditorTab === 'villages' ? (
              <div className="space-y-4">
                <form onSubmit={handleAddVillageOption} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={newVillageInput}
                    onChange={(e) => setNewVillageInput(e.target.value)}
                    placeholder="Enter a village or ward name (e.g. Nyamataro)"
                    className="flex-1 px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm bg-white"
                  />
                  <button
                    type="submit"
                    disabled={savingVillage}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{savingVillage ? 'Adding...' : 'Add Village'}</span>
                  </button>
                </form>

                {villageError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {villageError}
                  </p>
                )}

                <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-xl max-h-72 overflow-y-auto">
                  {activeVillages.map((vil) => (
                    <div
                      key={vil.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white"
                    >
                      <span className="text-sm font-medium text-neutral-900">{vil.name}</span>
                      {onAdminDeleteVillage && activeVillages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onAdminDeleteVillage(vil.id)}
                          aria-label={`Remove ${vil.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 border border-red-200 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveFormConfigModal} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Form Title (Top Line)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.headingTop}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, headingTop: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Form Title (Red Highlight)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.headingHighlight}
                      onChange={(e) =>
                        setDraftFormConfig({
                          ...draftFormConfig,
                          headingHighlight: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Form Subtitle
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={draftFormConfig.subtitle}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, subtitle: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Name Field Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.nameLabel}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, nameLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Name Placeholder
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={draftFormConfig.namePlaceholder}
                      onChange={(e) =>
                        setDraftFormConfig({
                          ...draftFormConfig,
                          namePlaceholder: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Email Field Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.emailLabel}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, emailLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Email Placeholder
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={draftFormConfig.emailPlaceholder}
                      onChange={(e) =>
                        setDraftFormConfig({
                          ...draftFormConfig,
                          emailPlaceholder: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Phone Field Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.phoneLabel}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, phoneLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Phone Placeholder
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.phonePlaceholder}
                      onChange={(e) =>
                        setDraftFormConfig({
                          ...draftFormConfig,
                          phonePlaceholder: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Village Dropdown Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.villageLabel}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, villageLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Channel Prompt Text
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={draftFormConfig.reachPrompt}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, reachPrompt: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      First Channel Button Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={draftFormConfig.smsLabel}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, smsLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Second Channel Button Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={draftFormConfig.whatsappLabel}
                      onChange={(e) =>
                        setDraftFormConfig({
                          ...draftFormConfig,
                          whatsappLabel: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Events Checklist Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={draftFormConfig.eventsLabel}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, eventsLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Submit Button Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={draftFormConfig.submitLabel}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, submitLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Success Pop-up Heading
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.successTitle}
                      onChange={(e) =>
                        setDraftFormConfig({ ...draftFormConfig, successTitle: e.target.value })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Success Pop-up Signature
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftFormConfig.successSignature}
                      onChange={(e) =>
                        setDraftFormConfig({
                          ...draftFormConfig,
                          successSignature: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 min-h-[38px] border border-neutral-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                {formConfigError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {formConfigError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200">
                  <button
                    type="button"
                    onClick={() => setDraftFormConfig({ ...DEFAULT_SUBSCRIBE_FORM_CONFIG })}
                    className="px-3.5 py-2 min-h-[38px] border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg hover:bg-neutral-50 cursor-pointer"
                  >
                    Reset to Defaults
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormEditorTab(null)}
                      className="px-4 py-2 min-h-[38px] border border-neutral-300 text-neutral-700 text-xs font-semibold rounded-lg hover:bg-neutral-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingFormConfig}
                      className="px-4 py-2 min-h-[38px] bg-[#D91E2A] hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      {savingFormConfig ? 'Saving...' : 'Save Form Details'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
