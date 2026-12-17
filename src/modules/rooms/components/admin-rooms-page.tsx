"use client";

import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

import {
  ActionConfirmDialog,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  EmptyState,
  LoadingState,
  PageHeader,
  ResponsiveDialog,
  TextInput,
} from "@/shared/components";
import { ApiError } from "@/shared/lib";

import {
  useCreateRoom,
  useCreateRoomSlot,
  useDeleteRoomSlot,
  useRegenerateRoomWeek,
  useRooms,
  useRoomSlotTemplate,
  useRoomWeek,
  useSaveRoomSlotTemplate,
  useUpdateRoom,
  useUpdateRoomSlot,
} from "../hooks";
import type { RoomDto, RoomSlotDto, RoomTimeRange } from "../types";
import { formatDateTime, mondayOf, shortTime, toIsoDate, weekDays } from "../utils/week";
import { RoomWeekGrid } from "./room-week-grid";
import { RoomWeekToolbar } from "./room-week-toolbar";
import { slotTitle } from "./staff-rooms-page";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

/** Admin: rooms, the shared day template, and each room's week. */
export function AdminRoomsPage() {
  return (
    <div className="grid gap-5">
      <PageHeader
        description="Create rooms and set the daily time slots. Every active room gets its slots from Monday to Saturday for this week and the next; staff confirm the bookings."
        title="Rooms"
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <RoomsCard />
        <TemplateCard />
      </div>
      <WeekScheduleCard />
    </div>
  );
}

function RoomsCard() {
  const roomsQuery = useRooms("admin");
  const createMutation = useCreateRoom();
  const updateMutation = useUpdateRoom();
  const [roomNumber, setRoomNumber] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<RoomDto | null>(null);
  const [editNumber, setEditNumber] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const rooms = roomsQuery.data?.data ?? [];

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!roomNumber.trim()) {
      toast.error("Enter a room number.");
      return;
    }
    try {
      const response = await createMutation.mutateAsync({ description: description.trim() || null, roomNumber: roomNumber.trim() });
      toast.success(`Room ${response.data.roomNumber} created with its schedule for this week and the next.`);
      setRoomNumber("");
      setDescription("");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to create the room."));
    }
  }

  async function save(room: RoomDto, changes: Partial<RoomDto>) {
    const next = { ...room, ...changes };
    try {
      await updateMutation.mutateAsync({
        payload: { active: next.active, description: next.description, roomNumber: next.roomNumber, sortOrder: next.sortOrder },
        roomId: room.id,
      });
      toast.success(`Room ${next.roomNumber} saved.`);
      setEditing(null);
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the room."));
    }
  }

  return (
    <Card>
      <CardHeader description="Turned-off rooms are hidden from staff and get no new weeks. Their past bookings are kept." title="Rooms" />
      <CardContent className="grid gap-4">
        <form className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end" onSubmit={(event) => void handleCreate(event)}>
          <TextInput id="new-room-number" label="Room number" maxLength={50} onChange={(event) => setRoomNumber(event.target.value)} placeholder="e.g. 201" value={roomNumber} />
          <TextInput id="new-room-description" label="Description (optional)" maxLength={255} onChange={(event) => setDescription(event.target.value)} value={description} />
          <Button disabled={createMutation.isPending} type="submit">
            <Plus size={16} />
            Add room
          </Button>
        </form>
        {roomsQuery.isLoading ? (
          <LoadingState title="Loading rooms" />
        ) : roomsQuery.isError ? (
          <EmptyState description={errorMessage(roomsQuery.error, "Unable to load rooms.")} title="Unable to load" />
        ) : rooms.length === 0 ? (
          <EmptyState description="Add the first room above." title="No rooms yet" />
        ) : (
          <ul className="grid gap-2">
            {rooms.map((room) => (
              <li className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-3" key={room.id}>
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <strong className="text-sm text-foreground">Room {room.roomNumber}</strong>
                  {room.description && <span className="truncate text-xs text-muted">{room.description}</span>}
                </div>
                <Badge tone={room.active ? "success" : "neutral"}>{room.active ? "Active" : "Off"}</Badge>
                <Button
                  onClick={() => {
                    setEditing(room);
                    setEditNumber(room.roomNumber);
                    setEditDescription(room.description ?? "");
                  }}
                  size="sm"
                  variant="ghost"
                >
                  Edit
                </Button>
                <Button disabled={updateMutation.isPending} onClick={() => void save(room, { active: !room.active })} size="sm" variant="secondary">
                  {room.active ? "Turn off" : "Turn on"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {editing && (
        <ResponsiveDialog
          className="min-[761px]:max-w-[440px]"
          footer={
            <>
              <Button onClick={() => setEditing(null)} variant="secondary">Cancel</Button>
              <Button
                disabled={updateMutation.isPending || !editNumber.trim()}
                onClick={() => void save(editing, { description: editDescription.trim() || null, roomNumber: editNumber.trim() })}
              >
                Save
              </Button>
            </>
          }
          onClose={() => setEditing(null)}
          title={`Edit room ${editing.roomNumber}`}
        >
          <div className="grid gap-4">
            <TextInput id="edit-room-number" label="Room number" maxLength={50} onChange={(event) => setEditNumber(event.target.value)} value={editNumber} />
            <TextInput id="edit-room-description" label="Description (optional)" maxLength={255} onChange={(event) => setEditDescription(event.target.value)} value={editDescription} />
          </div>
        </ResponsiveDialog>
      )}
    </Card>
  );
}

function TemplateCard() {
  const templateQuery = useRoomSlotTemplate();
  const saveMutation = useSaveRoomSlotTemplate();
  // Unsaved edits; null shows the saved template.
  const [draft, setDraft] = useState<RoomTimeRange[] | null>(null);
  const saved = (templateQuery.data?.data ?? []).map((range) => ({
    endTime: shortTime(range.endTime),
    startTime: shortTime(range.startTime),
  }));
  const rows = draft ?? saved;

  function setRows(change: (current: RoomTimeRange[]) => RoomTimeRange[]) {
    setDraft(change(rows));
  }

  function update(index: number, changes: Partial<RoomTimeRange>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...changes } : row)));
  }

  async function handleSave() {
    try {
      await saveMutation.mutateAsync(rows);
      setDraft(null);
      toast.success("Template saved. It applies to the weeks built from now on.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the template."));
    }
  }

  return (
    <Card>
      <CardHeader
        description="The time slots of each day, Monday to Saturday. Changes apply to weeks built from now on; use “Rebuild week” below to apply them to a week that already exists."
        title="Daily time slots"
      />
      <CardContent className="grid gap-3">
        {templateQuery.isLoading ? (
          <LoadingState title="Loading the template" />
        ) : (
          <>
            {rows.map((row, index) => (
              <div className="flex items-end gap-2" key={index}>
                <span className="w-14 pb-3 text-sm text-muted">Slot {index + 1}</span>
                <TextInput aria-label={`Slot ${index + 1} start`} id={`template-start-${index}`} onChange={(event) => update(index, { startTime: event.target.value })} type="time" value={row.startTime} />
                <TextInput aria-label={`Slot ${index + 1} end`} id={`template-end-${index}`} onChange={(event) => update(index, { endTime: event.target.value })} type="time" value={row.endTime} />
                <Button
                  aria-label={`Remove slot ${index + 1}`}
                  disabled={rows.length <= 1}
                  onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                  size="sm"
                  variant="ghost"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={rows.length >= 12}
                onClick={() => setRows((current) => [...current, { endTime: "18:00", startTime: "17:00" }])}
                size="sm"
                variant="secondary"
              >
                <Plus size={16} />
                Add slot
              </Button>
              <Button disabled={saveMutation.isPending || rows.length === 0} onClick={() => void handleSave()} size="sm">
                {saveMutation.isPending ? "Saving..." : "Save template"}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function WeekScheduleCard() {
  const today = new Date();
  const currentWeekStart = mondayOf(today);
  const [weekStart, setWeekStart] = useState(currentWeekStart);
  const [pickedRoomId, setRoomId] = useState<number | null>(null);
  const [editingSlot, setEditingSlot] = useState<RoomSlotDto | null>(null);
  const [addingDay, setAddingDay] = useState<string | null>(null);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [confirm, setConfirm] = useState<"delete" | "rebuild" | null>(null);

  const roomsQuery = useRooms("admin");
  const rooms = roomsQuery.data?.data ?? [];
  const roomId = rooms.some((item) => item.id === pickedRoomId) ? pickedRoomId : (rooms[0]?.id ?? null);
  const weekQuery = useRoomWeek("admin", roomId, weekStart);
  const createSlotMutation = useCreateRoomSlot();
  const updateSlotMutation = useUpdateRoomSlot();
  const deleteSlotMutation = useDeleteRoomSlot();
  const regenerateMutation = useRegenerateRoomWeek();
  const room = rooms.find((item) => item.id === roomId) ?? null;

  function openSlot(slot: RoomSlotDto) {
    setEditingSlot(slot);
    setStartTime(shortTime(slot.startTime));
    setEndTime(shortTime(slot.endTime));
  }

  function openAdd(dayIso: string) {
    setAddingDay(dayIso);
    setStartTime("");
    setEndTime("");
  }

  async function saveSlot() {
    try {
      if (editingSlot) {
        await updateSlotMutation.mutateAsync({ payload: { endTime, startTime }, slotId: editingSlot.id });
        toast.success("Slot saved.");
        setEditingSlot(null);
      } else if (addingDay && roomId !== null) {
        await createSlotMutation.mutateAsync({ endTime, roomId, slotDate: addingDay, startTime });
        toast.success("Slot added.");
        setAddingDay(null);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the slot."));
    }
  }

  async function confirmAction() {
    if (confirm === "delete" && editingSlot) {
      await deleteSlotMutation.mutateAsync(editingSlot.id);
      toast.success("Slot removed.");
      setEditingSlot(null);
    } else if (confirm === "rebuild" && roomId !== null) {
      await regenerateMutation.mutateAsync({ roomId, weekStart });
      toast.success("Week rebuilt from the template.");
    }
    setConfirm(null);
  }

  const dayLabel = addingDay ? weekDays(weekStart).find((day) => day.iso === addingDay) : null;
  const saving = createSlotMutation.isPending || updateSlotMutation.isPending;

  return (
    <Card>
      <CardHeader description="Change, remove or add slots of one week, e.g. for a holiday. Booked slots must be released by staff before they can be changed." title="Week schedule" />
      <CardContent className="grid gap-4">
        {roomsQuery.isLoading ? (
          <LoadingState title="Loading rooms" />
        ) : rooms.length === 0 ? (
          <EmptyState description="Create a room to see its schedule." title="No rooms yet" />
        ) : (
          <>
            <RoomWeekToolbar
              actions={
                <Button disabled={roomId === null} onClick={() => setConfirm("rebuild")} size="sm" variant="secondary">
                  <RefreshCw size={16} />
                  Rebuild week
                </Button>
              }
              currentWeekStart={currentWeekStart}
              onRoomChange={setRoomId}
              onWeekChange={setWeekStart}
              roomId={roomId}
              rooms={rooms}
              weekStart={weekStart}
            />
            {weekQuery.isLoading ? (
              <LoadingState title="Loading slots" />
            ) : weekQuery.isError ? (
              <EmptyState description={errorMessage(weekQuery.error, "Unable to load the slots.")} title="Unable to load" />
            ) : (
              <RoomWeekGrid
                availableHint="Edit"
                dayAction={(dayIso) => (
                  <button
                    aria-label={`Add slot on ${dayIso}`}
                    className="grid size-7 shrink-0 place-items-center rounded-lg border border-border bg-surface text-muted transition-colors hover:border-brand-primary hover:text-brand-primary"
                    onClick={() => openAdd(dayIso)}
                    title="Add slot"
                    type="button"
                  >
                    <Plus size={14} />
                  </button>
                )}
                onSlotClick={openSlot}
                slots={weekQuery.data?.data.slots ?? []}
                todayIso={toIsoDate(today)}
                weekStart={weekStart}
              />
            )}
          </>
        )}
      </CardContent>

      {(editingSlot || addingDay) && !confirm && (
        <ResponsiveDialog
          className="min-[761px]:max-w-[440px]"
          description={editingSlot ? slotTitle(editingSlot) : `Room ${room?.roomNumber ?? ""} · ${dayLabel?.label ?? ""} ${dayLabel?.short ?? ""}`}
          footer={
            editingSlot?.status === "BOOKED" ? (
              <Button onClick={() => setEditingSlot(null)} variant="secondary">Close</Button>
            ) : (
              <>
                {editingSlot && (
                  <Button onClick={() => setConfirm("delete")} variant="danger">
                    <Trash2 size={16} />
                    Remove
                  </Button>
                )}
                <Button
                  onClick={() => {
                    setEditingSlot(null);
                    setAddingDay(null);
                  }}
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button disabled={saving || !startTime || !endTime} onClick={() => void saveSlot()}>
                  {saving ? "Saving..." : "Save"}
                </Button>
              </>
            )
          }
          onClose={() => {
            setEditingSlot(null);
            setAddingDay(null);
          }}
          title={editingSlot ? (editingSlot.status === "BOOKED" ? "Booked slot" : "Edit slot") : "Add slot"}
        >
          {editingSlot?.status === "BOOKED" ? (
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-muted">Booked for</dt>
                <dd className="font-medium text-foreground">{editingSlot.bookedFor || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Note</dt>
                <dd className="whitespace-pre-wrap text-foreground">{editingSlot.note || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Confirmed by</dt>
                <dd className="text-foreground">
                  {editingSlot.bookedByEmail ?? "—"}
                  {editingSlot.bookedAt ? ` · ${formatDateTime(editingSlot.bookedAt)}` : ""}
                </dd>
              </div>
              <p className="text-xs text-muted">Staff must release this booking before the slot can be changed or removed.</p>
            </dl>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <TextInput id="slot-start" label="Start" onChange={(event) => setStartTime(event.target.value)} type="time" value={startTime} />
              <TextInput id="slot-end" label="End" onChange={(event) => setEndTime(event.target.value)} type="time" value={endTime} />
            </div>
          )}
        </ResponsiveDialog>
      )}

      {confirm && (
        <ActionConfirmDialog
          confirmLabel={confirm === "delete" ? "Remove slot" : "Rebuild week"}
          description={
            confirm === "delete" && editingSlot
              ? `${slotTitle(editingSlot)} will be removed. The daily job will not add it back.`
              : "The available slots of this week are replaced by the current template. Booked slots are kept."
          }
          onClose={() => setConfirm(null)}
          onConfirm={confirmAction}
          pendingLabel={confirm === "delete" ? "Removing..." : "Rebuilding..."}
          title={confirm === "delete" ? "Remove this slot?" : "Rebuild this week?"}
          tone={confirm === "delete" ? "danger" : "default"}
        />
      )}
    </Card>
  );
}
