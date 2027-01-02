"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FolderPlus,
  Image as ImageIcon,
  Images,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Photo, School, StudioSettings } from "@/lib/db";
import { ImageUploader } from "@/components/ImageUploader";
import { EventDatePicker } from "@/components/EventDatePicker";
import { ScrollingImagesManager } from "@/components/ScrollingImagesManager";

const ADMIN_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function extractAdminYearAndMonth(
  rawDate: string,
  academicYear: string
): { year: string; month: string } {
  const firstPart = rawDate.split(/[–,]/)[0]?.trim() || "";
  const parsed = Date.parse(firstPart);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return {
      year: String(d.getFullYear()),
      month: ADMIN_MONTH_NAMES[d.getMonth()] || "General",
    };
  }
  const yearMatch = rawDate.match(/\b(20\d{2})\b/) || academicYear.match(/\b(20\d{2})\b/);
  const monthMatch = ADMIN_MONTH_NAMES.find((m) =>
    rawDate.toLowerCase().includes(m.slice(0, 3).toLowerCase())
  );
  return {
    year: yearMatch ? yearMatch[1] : "Other",
    month: monthMatch || "General",
  };
}

export interface AdminEventRow {
  id: number;
  school_id: number;
  school_name: string;
  title: string;
  share_code: string;
  event_date: string;
  academic_year: string;
  category: string;
  description: string;
  cover_image_url: string | null;
  is_public: number;
  allow_downloads: number;
  watermark_enabled: number;
  is_protected: number;
  expires_at: string | null;
  view_count: number;
  photo_count: number;
  created_at: string;
}

const CATEGORIES = [
  "School Photography",
  "Annual Day Functions",
  "Cultural Events",
  "Graduation Ceremonies",
  "Group Photography",
  "Special Events",
];

type TabKey = "overview" | "schools" | "events" | "r2-gallery" | "scrolling" | "settings";

export function AdminDashboardClient({
  initialSettings,
  initialSchools,
  initialEvents,
  initialAnalytics,
}: {
  initialSettings: StudioSettings;
  initialSchools: School[];
  initialEvents: AdminEventRow[];
  initialAnalytics: { pageViews: number; imageDownloads: number };
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [settings, setSettings] = useState<StudioSettings>(initialSettings);
  const [schools, setSchools] = useState<School[]>(initialSchools);
  const [events, setEvents] = useState<AdminEventRow[]>(initialEvents);

  const [toast, setToast] = useState<string>("");
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  // School state
  const [schoolForm, setSchoolForm] = useState({ name: "", city: "", contact_person: "" });
  const [editingSchoolId, setEditingSchoolId] = useState<number | null>(null);
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState<string>("all");
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>("all");
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>("all");
  const [selectedEventFilter, setSelectedEventFilter] = useState<string>("all");
  const [collapsedYears, setCollapsedYears] = useState<Record<string, boolean>>({});
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});
  const [showInlineSchoolForm, setShowInlineSchoolForm] = useState(false);
  const [inlineSchoolName, setInlineSchoolName] = useState("");
  const [inlineSchoolCity, setInlineSchoolCity] = useState("");
  const [savingInlineSchool, setSavingInlineSchool] = useState(false);

  // Event modal/form state
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [galleryAccessMode, setGalleryAccessMode] = useState<"public" | "private" | "link-only">(
    "public"
  );
  const [eventForm, setEventForm] = useState({
    school_id: String(initialSchools[0]?.id || ""),
    title: "",
    event_date: "",
    academic_year: "2026-27",
    category: "Annual Day Functions",
    description: "",
    is_public: true,
    allow_downloads: true,
    watermark_enabled: false,
    password: "",
    clear_password: false,
    expires_at: "",
  });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  // Photo manager state
  const [activeEvent, setActiveEvent] = useState<AdminEventRow | null>(null);
  const [eventPhotos, setEventPhotos] = useState<Photo[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);

  // Studio settings form
  const [settingsForm, setSettingsForm] = useState({ ...initialSettings });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const [copiedId, setCopiedId] = useState<number | null>(null);

  const totalPhotos = events.reduce((acc, e) => acc + (e.photo_count || 0), 0);
  const totalViews = events.reduce((acc, e) => acc + (e.view_count || 0), 0);

  async function refreshData() {
    const [sRes, eRes] = await Promise.all([
      fetch("/api/schools"),
      fetch("/api/events?includePrivate=1"),
    ]);
    if (sRes.ok) setSchools(await sRes.json());
    if (eRes.ok) setEvents(await eRes.json());
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  // SCHOOL HANDLERS
  async function handleSaveSchool(e: React.FormEvent) {
    e.preventDefault();
    const url = editingSchoolId ? `/api/schools/${editingSchoolId}` : "/api/schools";
    const method = editingSchoolId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(schoolForm),
    });
    if (res.ok) {
      setSchoolForm({ name: "", city: "", contact_person: "" });
      setEditingSchoolId(null);
      await refreshData();
      showToast(editingSchoolId ? "School updated." : "School added.");
    }
  }

  async function handleDeleteSchool(id: number) {
    if (!confirm("Delete this school and all its event galleries?")) return;
    const res = await fetch(`/api/schools/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshData();
      showToast("School deleted.");
    }
  }

  async function handleSaveInlineSchool(e: React.FormEvent) {
    e.preventDefault();
    if (!inlineSchoolName.trim() || savingInlineSchool) return;
    setSavingInlineSchool(true);
    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inlineSchoolName.trim(),
          city: inlineSchoolCity.trim(),
          contact_person: "",
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as { id: number };
        setInlineSchoolName("");
        setInlineSchoolCity("");
        setShowInlineSchoolForm(false);
        await refreshData();
        setSelectedSchoolFilter(String(created.id));
        setEventForm((prev) => ({ ...prev, school_id: String(created.id) }));
        showToast("School / College added.");
      }
    } finally {
      setSavingInlineSchool(false);
    }
  }

  // EVENT HANDLERS
  function openNewEventForm() {
    setEditingEventId(null);
    setGalleryAccessMode("public");
    setEventForm({
      school_id:
        selectedSchoolFilter !== "all"
          ? selectedSchoolFilter
          : String(schools[0]?.id || ""),
      title: "",
      event_date: "",
      academic_year: "2026-27",
      category: "Annual Day Functions",
      description: "",
      is_public: true,
      allow_downloads: true,
      watermark_enabled: false,
      password: "",
      clear_password: false,
      expires_at: "",
    });
    setCoverFile(null);
    setShowEventForm(true);
  }

  function openEditEventForm(ev: AdminEventRow) {
    setEditingEventId(ev.id);
    setGalleryAccessMode(
      ev.is_protected === 1 ? "private" : ev.is_public === 1 ? "public" : "link-only"
    );
    setEventForm({
      school_id: String(ev.school_id),
      title: ev.title,
      event_date: ev.event_date,
      academic_year: ev.academic_year,
      category: ev.category,
      description: ev.description,
      is_public: ev.is_public === 1,
      allow_downloads: ev.allow_downloads === 1,
      watermark_enabled: ev.watermark_enabled === 1,
      password: "",
      clear_password: false,
      expires_at: ev.expires_at || "",
    });
    setCoverFile(null);
    setShowEventForm(true);
  }

  async function uploadFileToSupabase(
    folder: "tmp-photos" | "tmp-covers" | "tmp-branding",
    file: File
  ): Promise<{ path: string; originalName: string }> {
    const signRes = await fetch("/api/uploads/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder, filename: file.name }),
    });
    if (!signRes.ok) {
      throw new Error("Failed to get signed upload URL.");
    }
    const { signedUrl, path } = (await signRes.json()) as {
      signedUrl: string;
      path: string;
    };

    const uploadRes = await fetch(signedUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!uploadRes.ok) {
      throw new Error(`Storage upload failed for ${file.name}.`);
    }
    return { path, originalName: file.name };
  }

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    setSavingEvent(true);
    try {
      let cover_path: string | undefined;
      let cover_name: string | undefined;
      if (coverFile) {
        const uploaded = await uploadFileToSupabase("tmp-covers", coverFile);
        cover_path = uploaded.path;
        cover_name = uploaded.originalName;
      }

      const payload: Record<string, unknown> = {
        school_id: Number(eventForm.school_id),
        title: eventForm.title,
        event_date: eventForm.event_date,
        academic_year: eventForm.academic_year,
        category: eventForm.category,
        description: eventForm.description,
        is_public: eventForm.is_public ? 1 : 0,
        allow_downloads: eventForm.allow_downloads ? 1 : 0,
        watermark_enabled: eventForm.watermark_enabled ? 1 : 0,
        expires_at: eventForm.expires_at,
        clear_password: eventForm.clear_password,
      };
      if (eventForm.password) payload.password = eventForm.password;
      if (cover_path) {
        payload.cover_path = cover_path;
        payload.cover_name = cover_name;
      }

      const url = editingEventId ? `/api/events/${editingEventId}` : "/api/events";
      const method = editingEventId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setShowEventForm(false);
        await refreshData();
        showToast(editingEventId ? "Event updated." : "Event created.");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save event.");
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleDeleteEvent(id: number) {
    if (!confirm("Delete this event and all its uploaded photos?")) return;
    const res = await fetch(`/api/events/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (activeEvent?.id === id) setActiveEvent(null);
      await refreshData();
      showToast("Event deleted.");
    }
  }

  async function toggleEventFlag(ev: AdminEventRow, field: "allow_downloads" | "is_public" | "watermark_enabled") {
    const nextVal = ev[field] === 1 ? 0 : 1;
    const res = await fetch(`/api/events/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: nextVal }),
    });
    if (res.ok) {
      await refreshData();
      showToast("Gallery setting updated.");
    }
  }

  function getGalleryUrl(shareCode: string) {
    if (typeof window === "undefined") return `/gallery/${shareCode}`;
    return `${window.location.origin}/gallery/${shareCode}`;
  }

  function copyGalleryLink(ev: AdminEventRow) {
    navigator.clipboard.writeText(getGalleryUrl(ev.share_code));
    setCopiedId(ev.id);
    setTimeout(() => setCopiedId(null), 2000);
    showToast("Gallery link copied to clipboard.");
  }

  function shareOnWhatsApp(ev: AdminEventRow) {
    const link = getGalleryUrl(ev.share_code);
    const msg = `Hello! Photographs for *${ev.title}* (${ev.school_name}) are now ready to view:\n${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }

  // PHOTO MANAGER HANDLERS
  async function openPhotoManager(ev: AdminEventRow) {
    setActiveEvent(ev);
    setLoadingPhotos(true);
    const res = await fetch(`/api/events/${ev.id}/photos`);
    if (res.ok) {
      setEventPhotos(await res.json());
    }
    setLoadingPhotos(false);
  }

  async function handleBulkUpload(fileList: FileList | null) {
    if (!fileList || !activeEvent) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploadProgress({ done: 0, total: files.length });
    let nextIndex = 0;
    let succeeded = 0;
    let firstError: string | null = null;
    const concurrency = Math.min(3, files.length);

    async function worker() {
      while (nextIndex < files.length) {
        const currentIndex = nextIndex++;
        const file = files[currentIndex];
        try {
          const uploaded = await uploadFileToSupabase("tmp-photos", file);
          const res = await fetch(`/api/events/${activeEvent!.id}/photos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: [uploaded] }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || `Failed to save ${file.name}.`);
          }
          succeeded++;
        } catch (err) {
          if (!firstError) {
            firstError = err instanceof Error ? err.message : `Failed to upload ${file.name}.`;
          }
        } finally {
          setUploadProgress((prev) =>
            prev ? { ...prev, done: Math.min(prev.done + 1, prev.total) } : null
          );
        }
      }
    }

    try {
      await Promise.all(Array.from({ length: concurrency }, () => worker()));
      if (succeeded > 0) {
        await openPhotoManager(activeEvent);
        await refreshData();
      }
      if (firstError) {
        showToast(
          succeeded > 0
            ? `${succeeded} of ${files.length} uploaded. Error: ${firstError}`
            : firstError
        );
      } else {
        showToast(`${succeeded} photo(s) uploaded.`);
      }
    } finally {
      setUploadProgress(null);
    }
  }

  async function handleDeletePhoto(photoId: number) {
    if (!activeEvent) return;
    const res = await fetch(`/api/photos/${photoId}`, { method: "DELETE" });
    if (res.ok) {
      setEventPhotos((prev) => prev.filter((p) => p.id !== photoId));
      await refreshData();
      showToast("Photo removed.");
    }
  }

  async function handleReplacePhoto(photoId: number, file: File | undefined) {
    if (!file || !activeEvent) return;
    try {
      const uploaded = await uploadFileToSupabase("tmp-photos", file);
      const res = await fetch(`/api/photos/${photoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(uploaded),
      });
      if (res.ok) {
        await openPhotoManager(activeEvent);
        showToast("Photo replaced.");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Photo replacement failed.");
    }
  }

  async function handleSetCover(photoUrl: string) {
    if (!activeEvent) return;
    const res = await fetch(`/api/events/${activeEvent.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cover_image_url: photoUrl }),
    });
    if (res.ok) {
      setActiveEvent({ ...activeEvent, cover_image_url: photoUrl });
      await refreshData();
      showToast("Album cover updated.");
    }
  }

  // STUDIO SETTINGS HANDLER
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      let logo_path: string | undefined;
      let logo_name: string | undefined;
      if (logoFile) {
        const uploaded = await uploadFileToSupabase("tmp-branding", logoFile);
        logo_path = uploaded.path;
        logo_name = uploaded.originalName;
      }

      const payload: Record<string, unknown> = {
        studio_name: settingsForm.studio_name,
        tagline: settingsForm.tagline,
        phone: settingsForm.phone,
        whatsapp: settingsForm.whatsapp,
        email: settingsForm.email,
        address: settingsForm.address,
        maps_embed_url: settingsForm.maps_embed_url,
        instagram_url: settingsForm.instagram_url,
        facebook_url: settingsForm.facebook_url,
        youtube_url: settingsForm.youtube_url,
        watermark_text: settingsForm.watermark_text,
      };
      if (logo_path) {
        payload.logo_path = logo_path;
        payload.logo_name = logo_name;
      }

      const res = await fetch("/api/studio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated = await res.json();
        setSettings(updated);
        setSettingsForm(updated);
        setLogoFile(null);
        showToast("Studio branding & settings saved.");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  const schoolScopedEvents = useMemo(() => {
    if (selectedSchoolFilter === "all") return events;
    return events.filter((ev) => String(ev.school_id) === selectedSchoolFilter);
  }, [events, selectedSchoolFilter]);

  const availableAdminYears = useMemo(() => {
    const years = new Set<string>();
    for (const ev of schoolScopedEvents) {
      years.add(extractAdminYearAndMonth(ev.event_date, ev.academic_year).year);
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [schoolScopedEvents]);

  const availableAdminMonths = useMemo(() => {
    const months = new Set<string>();
    for (const ev of schoolScopedEvents) {
      const { year, month } = extractAdminYearAndMonth(ev.event_date, ev.academic_year);
      if (selectedYearFilter !== "all" && year !== selectedYearFilter) continue;
      months.add(month);
    }
    return Array.from(months).sort(
      (a, b) => ADMIN_MONTH_NAMES.indexOf(b) - ADMIN_MONTH_NAMES.indexOf(a)
    );
  }, [schoolScopedEvents, selectedYearFilter]);

  const eventsInYearMonth = useMemo(() => {
    return schoolScopedEvents.filter((ev) => {
      const { year, month } = extractAdminYearAndMonth(ev.event_date, ev.academic_year);
      if (selectedYearFilter !== "all" && year !== selectedYearFilter) return false;
      if (selectedMonthFilter !== "all" && month !== selectedMonthFilter) return false;
      return true;
    });
  }, [schoolScopedEvents, selectedYearFilter, selectedMonthFilter]);

  const filteredAdminEvents = useMemo(() => {
    if (selectedEventFilter === "all") return eventsInYearMonth;
    return eventsInYearMonth.filter((ev) => String(ev.id) === selectedEventFilter);
  }, [eventsInYearMonth, selectedEventFilter]);

  const groupedAdminEvents = useMemo(() => {
    const yearMap = new Map<string, Map<string, AdminEventRow[]>>();
    for (const ev of filteredAdminEvents) {
      const { year, month } = extractAdminYearAndMonth(ev.event_date, ev.academic_year);
      if (!yearMap.has(year)) yearMap.set(year, new Map());
      const monthMap = yearMap.get(year)!;
      if (!monthMap.has(month)) monthMap.set(month, []);
      monthMap.get(month)!.push(ev);
    }
    return Array.from(yearMap.entries())
      .sort(([a], [b]) => Number(b) - Number(a))
      .map(([yr, monthMap]) => {
        const months = Array.from(monthMap.entries())
          .sort(([a], [b]) => ADMIN_MONTH_NAMES.indexOf(b) - ADMIN_MONTH_NAMES.indexOf(a))
          .map(([mo, list]) => ({ month: mo, events: list }));
        const totalEvents = months.reduce((sum, m) => sum + m.events.length, 0);
        return { year: yr, months, totalEvents };
      });
  }, [filteredAdminEvents]);

  return (
    <div className="min-h-screen bg-slate-50/60 text-[#0F172A]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-2xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {settings.logo_url && (
              <img
                src={settings.logo_url}
                alt={settings.studio_name}
                className="h-9 w-auto max-w-[130px] object-contain"
              />
            )}
            <div className="border-l border-[#E5DEC9] pl-3">
              <p className="font-editorial text-lg font-semibold leading-none">
                {settings.studio_name}
              </p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-[#B8924A]">
                Admin Dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-3.5 py-1.5 text-xs font-medium text-[#57514A] transition hover:border-[#B8924A] hover:text-[#121110]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Public Site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#121110] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F5] transition hover:bg-[#272420]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {[
            { key: "overview", label: "Overview", icon: LayoutDashboard },
            { key: "events", label: "Events & Photos", icon: Images },
            { key: "r2-gallery", label: "Photo Gallery Upload", icon: Upload },
            { key: "scrolling", label: "Scrolling Images", icon: Sparkles },
            { key: "settings", label: "Studio Branding", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as TabKey)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition ${
                  active
                    ? "border-[#B8924A] text-[#121110]"
                    : "border-transparent text-[#6D675F] hover:text-[#121110]"
                }`}
              >
                <Icon className="h-4 w-4 text-[#B8924A]" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-full bg-[#121110] px-5 py-2.5 text-xs font-medium text-[#FAF8F5] shadow-lg ring-1 ring-[#C9A45C]">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-8">
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white via-slate-50 to-amber-50/60 px-6 py-6 shadow-sm sm:flex-row">
              <div className="flex items-center gap-4">
                {settings.logo_url && (
                  <img
                    src={settings.logo_url}
                    alt={settings.studio_name}
                    className="h-14 w-14 rounded-full bg-white p-0.5 object-cover ring-2 ring-[#D4AF37]/70"
                  />
                )}
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#9A7420]">
                    <Sparkles className="h-3.5 w-3.5 text-[#C81E2B]" />
                    {settings.studio_name}
                  </p>
                  <h2 className="font-editorial text-2xl font-bold text-[#132247] sm:text-3xl">
                    Happy New Year 2026
                  </h2>
                  <p className="text-sm font-semibold text-[#C81E2B]">
                    మీకు మరియు మీ కుటుంబ సభ్యులకు నూతన సంవత్సర శుభాకాంక్షలు
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 sm:text-sm">
                Wishing your studio and every partner school a bright year ahead.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: "Total Schools", value: schools.length, icon: Building2 },
                { label: "Event Galleries", value: events.length, icon: Calendar },
                { label: "Uploaded Photos", value: totalPhotos, icon: Images },
                { label: "Website Viewers", value: initialAnalytics.pageViews, icon: Eye },
                { label: "Gallery Views", value: totalViews, icon: Eye },
                { label: "Image Downloads", value: initialAnalytics.imageDownloads, icon: Download },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6D675F]">
                        {stat.label}
                      </p>
                      <Icon className="h-5 w-5 text-[#B8924A]" />
                    </div>
                    <p className="font-editorial mt-3 text-4xl font-semibold text-[#121110]">
                      {stat.value}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold">Recent Event Albums</h2>
                  <p className="text-xs text-[#6D675F]">
                    Quickly copy links, share on WhatsApp, or upload more photos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTab("events");
                    openNewEventForm();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#121110] px-5 py-2.5 text-xs font-semibold text-[#FAF8F5] hover:bg-[#272420]"
                >
                  <Plus className="h-4 w-4 text-[#C9A45C]" />
                  New Event Album
                </button>
              </div>

              <div className="mt-5 divide-y divide-[#F1ECE3]">
                {events.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={ev.cover_image_url || "/samples/hero-studio.jpg"}
                        alt={ev.title}
                        className="h-14 w-20 rounded-lg object-cover bg-[#1C1A17]"
                      />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8924A]">
                          {ev.school_name}
                        </p>
                        <h3 className="font-editorial text-xl font-semibold">{ev.title}</h3>
                        <p className="text-xs text-[#6D675F]">
                          {ev.event_date} • {ev.photo_count} photos • {ev.view_count} views
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyGalleryLink(ev)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-3 py-1.5 text-xs font-medium hover:border-[#B8924A]"
                      >
                        {copiedId === ev.id ? (
                          <Check className="h-3.5 w-3.5 text-green-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy Link
                      </button>
                      <button
                        type="button"
                        onClick={() => shareOnWhatsApp(ev)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] px-3 py-1.5 text-xs font-medium hover:border-[#25D366]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTab("events");
                          openPhotoManager(ev);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECE3] px-3.5 py-1.5 text-xs font-semibold text-[#121110] hover:bg-[#E6DDD0]"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#B8924A]" />
                        Manage Photos
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SCHOOLS TAB */}
        {tab === "schools" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="font-editorial text-2xl font-semibold">
                  {editingSchoolId ? "Edit School" : "Add New School"}
                </h2>
                <form onSubmit={handleSaveSchool} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      School Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={schoolForm.name}
                      onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                      placeholder="e.g., Delhi Public School"
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B8924A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      City
                    </label>
                    <input
                      type="text"
                      value={schoolForm.city}
                      onChange={(e) => setSchoolForm({ ...schoolForm, city: e.target.value })}
                      placeholder="e.g., Bengaluru"
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B8924A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Contact Person
                    </label>
                    <input
                      type="text"
                      value={schoolForm.contact_person}
                      onChange={(e) =>
                        setSchoolForm({ ...schoolForm, contact_person: e.target.value })
                      }
                      placeholder="e.g., Principal / Coordinator"
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#B8924A] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-full bg-[#121110] px-5 py-2.5 text-xs font-semibold text-[#FAF8F5] hover:bg-[#272420]"
                    >
                      {editingSchoolId ? "Save Changes" : "Add School"}
                    </button>
                    {editingSchoolId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSchoolId(null);
                          setSchoolForm({ name: "", city: "", contact_person: "" });
                        }}
                        className="rounded-full border border-[#E5DEC9] px-4 py-2.5 text-xs font-medium"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="font-editorial text-2xl font-semibold">Registered Schools</h2>
                <div className="mt-4 divide-y divide-[#F1ECE3]">
                  {schools.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <h3 className="font-editorial text-xl font-semibold">{s.name}</h3>
                        <p className="text-xs text-[#6D675F]">
                          {s.city || "—"} • Contact: {s.contact_person || "—"} •{" "}
                          <span className="font-semibold text-[#B8924A]">
                            {s.event_count ?? 0} events
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSchoolId(s.id);
                            setSchoolForm({
                              name: s.name,
                              city: s.city,
                              contact_person: s.contact_person,
                            });
                          }}
                          className="rounded-full border border-[#E5DEC9] p-2 text-[#57514A] hover:border-[#B8924A] hover:text-[#121110]"
                          aria-label="Edit school"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSchool(s.id)}
                          className="rounded-full border border-[#E5DEC9] p-2 text-red-600 hover:bg-red-50"
                          aria-label="Delete school"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EVENTS & PHOTOS TAB */}
        {tab === "events" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-3xl font-semibold">Event Galleries</h2>
                <p className="text-sm text-[#6D675F]">
                  Create a school or college, select it to view its events, and upload photos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowInlineSchoolForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#121110] bg-white px-4 py-2.5 text-xs font-semibold text-[#121110] hover:bg-[#F1ECE3]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#B8924A]" />
                  Add School / College
                </button>
                <button
                  type="button"
                  onClick={openNewEventForm}
                  className="inline-flex items-center gap-2 rounded-full bg-[#121110] px-5 py-2.5 text-xs font-semibold text-[#FAF8F5] hover:bg-[#272420]"
                >
                  <FolderPlus className="h-4 w-4 text-[#C9A45C]" />
                  Create New Event
                </button>
              </div>
            </div>

            {/* Inline Create School / College Form */}
            {showInlineSchoolForm && (
              <form
                onSubmit={handleSaveInlineSchool}
                className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-xs"
              >
                <div className="min-w-[220px] flex-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                    School or College Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={inlineSchoolName}
                    onChange={(e) => setInlineSchoolName(e.target.value)}
                    placeholder="e.g., Rainbow School Repalle / ASN Degree College"
                    className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="w-full sm:w-56">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                    City / Location (Optional)
                  </label>
                  <input
                    type="text"
                    value={inlineSchoolCity}
                    onChange={(e) => setInlineSchoolCity(e.target.value)}
                    placeholder="e.g., Vijayawada / Guntur"
                    className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInlineSchoolForm(false)}
                    className="rounded-full border border-[#E5DEC9] px-4 py-2.5 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingInlineSchool}
                    className="rounded-full bg-[#121110] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#272420]"
                  >
                    {savingInlineSchool ? "Saving..." : "Save School / College"}
                  </button>
                </div>
              </form>
            )}

            {/* School / College -> Year -> Month -> Event Filter Bar */}
            <div className="rounded-2xl border border-[#E5DEC9] bg-white p-4 shadow-xs">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#57514A]">
                    <Building2 className="h-3.5 w-3.5 text-[#B8924A]" />
                    1. School / College
                  </label>
                  <select
                    value={selectedSchoolFilter}
                    onChange={(e) => {
                      setSelectedSchoolFilter(e.target.value);
                      setSelectedYearFilter("all");
                      setSelectedMonthFilter("all");
                      setSelectedEventFilter("all");
                    }}
                    className="w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3 py-2 text-sm font-medium text-[#121110]"
                  >
                    <option value="all">All Schools &amp; Colleges ({events.length})</option>
                    {schools.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.name} {s.city ? `— ${s.city}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#57514A]">
                    <Calendar className="h-3.5 w-3.5 text-[#B8924A]" />
                    2. Year
                  </label>
                  <select
                    value={selectedYearFilter}
                    onChange={(e) => {
                      setSelectedYearFilter(e.target.value);
                      setSelectedMonthFilter("all");
                      setSelectedEventFilter("all");
                    }}
                    className="w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3 py-2 text-sm font-medium text-[#121110]"
                  >
                    <option value="all">All Years ({availableAdminYears.length})</option>
                    {availableAdminYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#57514A]">
                    3. Month
                  </label>
                  <select
                    value={selectedMonthFilter}
                    onChange={(e) => {
                      setSelectedMonthFilter(e.target.value);
                      setSelectedEventFilter("all");
                    }}
                    className="w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3 py-2 text-sm font-medium text-[#121110]"
                  >
                    <option value="all">All Months ({availableAdminMonths.length})</option>
                    {availableAdminMonths.map((mo) => (
                      <option key={mo} value={mo}>
                        {mo}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#57514A]">
                    4. Event (Christmas, New Year, etc.)
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedEventFilter}
                      onChange={(e) => setSelectedEventFilter(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3 py-2 text-sm font-medium text-[#121110]"
                    >
                      <option value="all">All Events ({eventsInYearMonth.length})</option>
                      {eventsInYearMonth.map((ev) => (
                        <option key={ev.id} value={String(ev.id)}>
                          {ev.title} ({ev.photo_count})
                        </option>
                      ))}
                    </select>
                    {selectedEventFilter !== "all" && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = eventsInYearMonth.find(
                            (ev) => String(ev.id) === selectedEventFilter
                          );
                          if (target) void openPhotoManager(target);
                        }}
                        className="shrink-0 rounded-xl bg-[#121110] px-3 py-2 text-xs font-semibold text-white hover:bg-[#272420]"
                      >
                        Photos
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Event Create / Edit Panel */}
            {showEventForm && (
              <form
                onSubmit={handleSaveEvent}
                className="rounded-2xl border border-[#B8924A]/50 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-[#F1ECE3] pb-4">
                  <h3 className="font-editorial text-2xl font-semibold">
                    {editingEventId ? "Edit Event Gallery" : "Create Event Gallery"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowEventForm(false)}
                    className="rounded-full p-1.5 hover:bg-[#F1ECE3]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      School / College *
                    </label>
                    <select
                      required
                      value={eventForm.school_id}
                      onChange={(e) => setEventForm({ ...eventForm, school_id: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                    >
                      {schools.map((s) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Event Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={eventForm.title}
                      onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                      placeholder="e.g., Christmas Event, New Year Event, Annual Day"
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {[
                        "Christmas Event",
                        "New Year Event",
                        "Annual Day",
                        "Sports Day",
                        "Farewell Day",
                        "Graduation Day",
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setEventForm({ ...eventForm, title: preset })}
                          className="rounded-full border border-[#E5DEC9] bg-[#FAF8F5] px-2.5 py-0.5 text-[11px] font-medium text-[#57514A] hover:border-[#B8924A] hover:text-[#121110]"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Event Date *
                    </label>
                    <EventDatePicker
                      value={eventForm.event_date}
                      onChange={(nextValue) =>
                        setEventForm({ ...eventForm, event_date: nextValue })
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Academic Year
                    </label>
                    <input
                      type="text"
                      value={eventForm.academic_year}
                      onChange={(e) =>
                        setEventForm({ ...eventForm, academic_year: e.target.value })
                      }
                      placeholder="e.g., 2026-27"
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Category
                    </label>
                    <select
                      value={eventForm.category}
                      onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Cover Image
                    </label>
                    <label className="mt-1.5 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[#C9A45C] bg-[#FAF8F5] px-3.5 py-2.5 text-xs transition hover:border-[#B8924A] hover:bg-[#F1ECE3]/50">
                      <span className="inline-flex items-center gap-2 truncate font-medium text-[#121110]">
                        <ImageIcon className="h-4 w-4 shrink-0 text-[#B8924A]" />
                        <span className="truncate">
                          {coverFile ? coverFile.name : "Choose Cover Image"}
                        </span>
                      </span>
                      {coverFile && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setCoverFile(null);
                          }}
                          className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                        >
                          Remove
                        </button>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={eventForm.description}
                      onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                      placeholder="Short note about the event for parents and students..."
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Gallery Visibility &amp; Access *
                    </label>
                    <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                      {(
                        [
                          {
                            id: "public",
                            label: "Public",
                            desc: "Visible to everyone in Galleries",
                          },
                          {
                            id: "private",
                            label: "Private (Password)",
                            desc: "Requires password to view",
                          },
                          {
                            id: "link-only",
                            label: "Link-Only",
                            desc: "Hidden from list; share link only",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setGalleryAccessMode(opt.id);
                            if (opt.id === "public") {
                              setEventForm({
                                ...eventForm,
                                is_public: true,
                                password: "",
                                clear_password: true,
                              });
                            } else if (opt.id === "private") {
                              setEventForm({
                                ...eventForm,
                                is_public: true,
                                clear_password: false,
                              });
                            } else {
                              setEventForm({
                                ...eventForm,
                                is_public: false,
                                password: "",
                                clear_password: true,
                              });
                            }
                          }}
                          className={`rounded-xl border p-3 text-left transition ${
                            galleryAccessMode === opt.id
                              ? "border-[#B8924A] bg-[#FAF8F5] ring-1 ring-[#B8924A]"
                              : "border-[#E5DEC9] bg-white hover:bg-[#FAF8F5]"
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#121110]">{opt.label}</p>
                          <p className="mt-0.5 text-[11px] text-[#6D675F]">{opt.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {galleryAccessMode === "private" && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                        Gallery Password {editingEventId ? "" : "*"}
                      </label>
                      <input
                        type="text"
                        required={!editingEventId}
                        value={eventForm.password}
                        onChange={(e) => setEventForm({ ...eventForm, password: e.target.value })}
                        placeholder={
                          editingEventId ? "Leave blank to keep current" : "Enter password"
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2 text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                      Expiration Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={eventForm.expires_at}
                      onChange={(e) => setEventForm({ ...eventForm, expires_at: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div className="flex flex-col justify-end gap-2 text-xs">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={eventForm.allow_downloads}
                        onChange={(e) =>
                          setEventForm({ ...eventForm, allow_downloads: e.target.checked })
                        }
                      />
                      Allow Photo Downloads
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={eventForm.watermark_enabled}
                        onChange={(e) =>
                          setEventForm({ ...eventForm, watermark_enabled: e.target.checked })
                        }
                      />
                      Watermark Downloads
                    </label>
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowEventForm(false)}
                    className="rounded-full border border-[#E5DEC9] px-5 py-2 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEvent}
                    className="rounded-full bg-[#121110] px-6 py-2 text-xs font-semibold text-[#FAF8F5] hover:bg-[#272420]"
                  >
                    {savingEvent ? "Saving..." : editingEventId ? "Update Event" : "Create Event"}
                  </button>
                </div>
              </form>
            )}

            {/* Year-wise & Month-wise Events List */}
            {groupedAdminEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5DEC9] bg-white p-10 text-center text-sm text-[#6D675F]">
                No events match the selected School, Year, Month, or Event filter. Click{" "}
                <span className="font-semibold text-[#121110]">Create New Event</span> to add one.
              </div>
            ) : (
              <div className="space-y-5">
                {groupedAdminEvents.map(({ year: yr, months, totalEvents }) => {
                  const yearCollapsed = Boolean(collapsedYears[yr]);
                  return (
                    <div
                      key={yr}
                      className="overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedYears((prev) => ({ ...prev, [yr]: !prev[yr] }))
                        }
                        className="flex w-full items-center justify-between bg-[#FAF8F5] px-5 py-3.5 text-left transition hover:bg-[#F1ECE3]"
                      >
                        <div className="flex items-center gap-2.5">
                          {yearCollapsed ? (
                            <ChevronRight className="h-4 w-4 text-[#B8924A]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-[#B8924A]" />
                          )}
                          <span className="font-editorial text-xl font-bold text-[#121110]">
                            {yr}
                          </span>
                          <span className="rounded-full bg-[#E5DEC9]/70 px-2.5 py-0.5 text-xs font-semibold text-[#57514A]">
                            {totalEvents} {totalEvents === 1 ? "event" : "events"}
                          </span>
                        </div>
                      </button>

                      {!yearCollapsed && (
                        <div className="divide-y divide-[#F1ECE3]">
                          {months.map(({ month: mo, events: monthEvents }) => {
                            const monthKey = `${yr}-${mo}`;
                            const monthCollapsed = Boolean(collapsedMonths[monthKey]);
                            return (
                              <div key={monthKey} className="p-4 sm:p-5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedMonths((prev) => ({
                                      ...prev,
                                      [monthKey]: !prev[monthKey],
                                    }))
                                  }
                                  className="mb-3 flex items-center gap-2 text-left"
                                >
                                  {monthCollapsed ? (
                                    <ChevronRight className="h-4 w-4 text-[#B8924A]" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4 text-[#B8924A]" />
                                  )}
                                  <span className="text-sm font-bold uppercase tracking-wider text-[#B8924A]">
                                    {mo} {yr}
                                  </span>
                                  <span className="text-xs text-[#6D675F]">
                                    ({monthEvents.length})
                                  </span>
                                </button>

                                {!monthCollapsed && (
                                  <div className="grid gap-5 md:grid-cols-2">
                                    {monthEvents.map((ev) => (
                                      <div
                                        key={ev.id}
                                        className="flex flex-col overflow-hidden rounded-2xl border border-[#E5DEC9] bg-white shadow-xs"
                                      >
                                        <div className="flex gap-4 p-5">
                                          <img
                                            src={ev.cover_image_url || "/samples/hero-studio.jpg"}
                                            alt={ev.title}
                                            className="h-24 w-28 shrink-0 rounded-xl bg-[#1C1A17] object-cover"
                                          />
                                          <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-semibold uppercase tracking-wider text-[#B8924A]">
                                              {ev.school_name}
                                            </p>
                                            <h3 className="font-editorial truncate text-xl font-semibold">
                                              {ev.title}
                                            </h3>
                                            <p className="mt-1 text-xs text-[#6D675F]">
                                              {ev.event_date} • {ev.academic_year} • {ev.photo_count}{" "}
                                              photos
                                            </p>
                                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => toggleEventFlag(ev, "is_public")}
                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                                  ev.is_public
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-stone-100 text-stone-600"
                                                }`}
                                              >
                                                {ev.is_public ? "Public" : "Link-Only"}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => toggleEventFlag(ev, "allow_downloads")}
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                                  ev.allow_downloads
                                                    ? "bg-amber-50 text-amber-800"
                                                    : "bg-stone-100 text-stone-500"
                                                }`}
                                              >
                                                <Download className="h-3 w-3" />
                                                {ev.allow_downloads
                                                  ? "Downloads On"
                                                  : "Downloads Off"}
                                              </button>
                                              {ev.is_protected === 1 && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#121110] px-2.5 py-0.5 text-[11px] text-[#C9A45C]">
                                                  <Lock className="h-3 w-3" />
                                                  Protected
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#F1ECE3] bg-[#FAF8F5]/70 px-5 py-3">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => openPhotoManager(ev)}
                                              className="inline-flex items-center gap-1.5 rounded-full bg-[#121110] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F5] hover:bg-[#272420]"
                                            >
                                              <Upload className="h-3.5 w-3.5 text-[#C9A45C]" />
                                              Photos ({ev.photo_count})
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => copyGalleryLink(ev)}
                                              className="inline-flex items-center gap-1 rounded-full border border-[#E5DEC9] bg-white px-3 py-1.5 text-xs font-medium hover:border-[#B8924A]"
                                            >
                                              <Copy className="h-3 w-3" />
                                              Link
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => shareOnWhatsApp(ev)}
                                              className="inline-flex items-center gap-1 rounded-full border border-[#E5DEC9] bg-white px-3 py-1.5 text-xs font-medium hover:border-[#25D366]"
                                            >
                                              <MessageCircle className="h-3 w-3 text-[#25D366]" />
                                              WhatsApp
                                            </button>
                                          </div>

                                          <div className="flex items-center gap-1.5">
                                            <Link
                                              href={`/gallery/${ev.share_code}`}
                                              target="_blank"
                                              className="rounded-full p-1.5 text-[#57514A] hover:bg-[#F1ECE3]"
                                              title="Open gallery"
                                            >
                                              <ExternalLink className="h-3.5 w-3.5" />
                                            </Link>
                                            <button
                                              type="button"
                                              onClick={() => openEditEventForm(ev)}
                                              className="rounded-full p-1.5 text-[#57514A] hover:bg-[#F1ECE3]"
                                              title="Edit event"
                                            >
                                              <Pencil className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteEvent(ev.id)}
                                              className="rounded-full p-1.5 text-red-600 hover:bg-red-50"
                                              title="Delete event"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Uploaded Gallery Photos (Public & Private) */}
            <div className="mt-8">
              <ImageUploader manageOnly />
            </div>

            {/* PHOTO MANAGER MODAL / DRAWER */}
            {activeEvent && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
                <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-[#FAF8F5] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#E5DEC9] bg-white px-6 py-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#B8924A]">
                        {activeEvent.school_name}
                      </p>
                      <h3 className="font-editorial text-2xl font-semibold">
                        {activeEvent.title} — Photo Manager
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveEvent(null)}
                      className="rounded-full p-2 hover:bg-[#F1ECE3]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Upload Dropzone */}
                  <div className="border-b border-[#E5DEC9] bg-[#F1ECE3]/60 px-6 py-5">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#C9A45C]/70 bg-white px-6 py-6 text-center transition hover:border-[#B8924A] hover:bg-[#FAF8F5]">
                      <Upload className="h-7 w-7 text-[#B8924A]" />
                      <p className="mt-2 text-sm font-semibold text-[#121110]">
                        Click to select multiple photographs for bulk upload
                      </p>
                      <p className="mt-1 text-xs text-[#6D675F]">
                        Images are automatically compressed and thumbnailed for fast mobile loading.
                      </p>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                          const files = e.target.files;
                          void handleBulkUpload(files);
                          e.target.value = "";
                        }}
                        className="hidden"
                      />
                    </label>

                    {uploadProgress && (
                      <div className="mt-3">
                        <div className="flex justify-between text-xs font-medium text-[#121110]">
                          <span>Uploading &amp; optimizing photos...</span>
                          <span>
                            {uploadProgress.done} / {uploadProgress.total}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E5DEC9]">
                          <div
                            className="h-full bg-[#B8924A] transition-all"
                            style={{
                              width: `${Math.round(
                                (uploadProgress.done / uploadProgress.total) * 100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Photos Grid */}
                  <div className="flex-1 overflow-y-auto p-6">
                    {loadingPhotos ? (
                      <p className="py-12 text-center text-sm text-[#6D675F]">Loading photos...</p>
                    ) : eventPhotos.length === 0 ? (
                      <p className="py-12 text-center text-sm text-[#6D675F]">
                        No photos uploaded to this album yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                        {eventPhotos.map((photo) => {
                          const isCover = activeEvent.cover_image_url === photo.url;
                          return (
                            <div
                              key={photo.id}
                              className="group relative overflow-hidden rounded-xl border border-[#E5DEC9] bg-white shadow-xs"
                            >
                              <img
                                src={photo.thumb_url || photo.url}
                                alt={photo.original_name}
                                className="aspect-[4/3] w-full object-cover"
                              />
                              <div className="flex items-center justify-between gap-1 p-2 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => handleSetCover(photo.url)}
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                                    isCover
                                      ? "bg-[#B8924A] text-[#121110]"
                                      : "bg-[#F1ECE3] text-[#57514A] hover:bg-[#E6DDD0]"
                                  }`}
                                >
                                  <ImageIcon className="h-3 w-3" />
                                  {isCover ? "Cover" : "Set Cover"}
                                </button>

                                <div className="flex items-center gap-1">
                                  <label
                                    title="Replace photo"
                                    className="cursor-pointer rounded-full p-1 text-[#57514A] hover:bg-[#F1ECE3]"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) =>
                                        handleReplacePhoto(photo.id, e.target.files?.[0])
                                      }
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePhoto(photo.id)}
                                    title="Delete photo"
                                    className="rounded-full p-1 text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* R2 GALLERY UPLOAD TAB */}
        {tab === "r2-gallery" && (
          <div className="mx-auto max-w-3xl">
            <ImageUploader
              events={events}
              onUploaded={() => showToast("Images uploaded to Photo Gallery.")}
            />
          </div>
        )}

        {/* SCROLLING IMAGES TAB */}
        {tab === "scrolling" && (
          <div className="mx-auto max-w-4xl">
            <ScrollingImagesManager />
          </div>
        )}

        {/* STUDIO BRANDING & SETTINGS TAB */}
        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="mx-auto max-w-3xl rounded-2xl border border-[#E5DEC9] bg-white p-6 shadow-xs sm:p-8"
          >
            <h2 className="font-editorial text-3xl font-semibold">Studio Branding &amp; Contact</h2>
            <p className="mt-1 text-sm text-[#6D675F]">
              Upload your original studio logo and update studio details displayed across the site.
            </p>

            <div className="mt-6 flex flex-col gap-5 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] p-5 sm:flex-row sm:items-center">
              {settingsForm.logo_url && (
                <img
                  src={settingsForm.logo_url}
                  alt="Current studio logo"
                  className="h-16 w-auto max-w-[180px] rounded-lg border border-[#E5DEC9] bg-white p-2 object-contain"
                />
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#121110]">
                  Studio Logo File
                </p>
                <p className="mt-0.5 text-xs text-[#6D675F]">
                  Upload PNG, SVG, or WebP with transparent background for best results.
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="mt-2.5 text-xs"
                />
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  Studio Name
                </label>
                <input
                  type="text"
                  value={settingsForm.studio_name}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, studio_name: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  Tagline
                </label>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={settingsForm.phone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  WhatsApp Number (with country code)
                </label>
                <input
                  type="text"
                  value={settingsForm.whatsapp}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  Watermark Text
                </label>
                <input
                  type="text"
                  value={settingsForm.watermark_text}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, watermark_text: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  Studio Address
                </label>
                <input
                  type="text"
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57514A]">
                  Google Maps Embed URL
                </label>
                <input
                  type="url"
                  value={settingsForm.maps_embed_url}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, maps_embed_url: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="mt-7 flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="rounded-full bg-[#121110] px-7 py-3 text-xs font-semibold text-[#FAF8F5] hover:bg-[#272420] disabled:opacity-60"
              >
                {savingSettings ? "Saving..." : "Save Studio Settings"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
