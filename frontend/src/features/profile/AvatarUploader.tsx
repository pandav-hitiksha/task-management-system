import { Camera, Check, Loader2, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Avatar, Badge, Button, Tooltip } from '../../components/ui';
import { PRESET_AVATARS } from '../../constants/enums';
import { cn } from '../../lib/cn';

const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

interface AvatarUploaderProps {
  name: string;
  email: string;
  avatarUrl: string | null;
  uploading: boolean;
  removing: boolean;
  selectingPreset: boolean;
  onUpload: (file: File) => Promise<void>;
  onSelectPreset: (avatarUrl: string) => Promise<void>;
  onRemove: () => Promise<void>;
}

export function AvatarUploader({
  name,
  email,
  avatarUrl,
  uploading,
  removing,
  selectingPreset,
  onUpload,
  onSelectPreset,
  onRemove,
}: AvatarUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const validateAndSend = async (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Please upload a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      toast.error('Image must be 2 MB or smaller.');
      return;
    }
    await onUpload(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const busy = uploading || removing || selectingPreset;

  return (
    <div className="space-y-4">
      {/* Custom photo upload dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void validateAndSend(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border p-4 sm:p-5 transition-all',
          dragging
            ? 'border-[var(--brand)] bg-[var(--brand-soft)]/50 ring-2 ring-[var(--brand)]/20'
            : 'border-[var(--border-default)] bg-[var(--bg-canvas)]/50',
        )}
      >
        {/* Left: Avatar preview + identity */}
        <div className="flex flex-col sm:flex-row items-center gap-4 min-w-0">
          <div className="relative group shrink-0">
            <Avatar
              name={name}
              src={avatarUrl}
              size="lg"
              className="h-18 w-18 text-xl ring-4 ring-[var(--bg-surface)] shadow-sm"
            />
            <button
              type="button"
              disabled={busy}
              aria-label="Change profile picture"
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/55 text-white transition-opacity cursor-pointer',
                busy ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
              )}
            >
              {uploading || selectingPreset ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Camera className="h-5 w-5" />
              )}
            </button>
          </div>

          <div className="text-center sm:text-left min-w-0 space-y-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)] truncate">
                {name}
              </h2>
              <Badge variant="brand" className="text-[10px]">
                Verified
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-muted)] truncate">{email}</p>
            <p className="pt-0.5 text-[11px] text-[var(--text-muted)]/90">
              Drag &amp; drop or upload JPG, PNG, WebP, or GIF (max 2 MB).
            </p>
          </div>
        </div>

        {/* Right: Cleanly aligned actions */}
        <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={uploading}
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 rounded-xl px-3.5"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            {avatarUrl ? 'Upload photo' : 'Upload photo'}
          </Button>

          {avatarUrl && (
            <Tooltip label="Remove photo">
              <button
                type="button"
                aria-label="Remove profile picture"
                disabled={busy}
                onClick={() => void onRemove()}
                className={cn(
                  'inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]',
                  'text-[var(--text-muted)] hover:border-[var(--danger)]/40 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] transition-colors cursor-pointer',
                  busy && 'opacity-50 cursor-not-allowed',
                )}
              >
                {removing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </Tooltip>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => void validateAndSend(e.target.files?.[0])}
        />
      </div>

      {/* Studio preset avatar selector */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            Or pick a default avatar
          </p>
          <span className="text-[11px] text-[var(--text-muted)]">
            {PRESET_AVATARS.length} studio presets
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {PRESET_AVATARS.map((preset) => {
            const selected = avatarUrl === preset.url;
            return (
              <button
                key={preset.url}
                type="button"
                disabled={busy}
                aria-pressed={selected}
                aria-label={`Select ${preset.label} avatar`}
                onClick={() => {
                  if (!selected) void onSelectPreset(preset.url);
                }}
                className={cn(
                  'group relative flex flex-col items-center gap-1.5 rounded-2xl border p-2 transition-all cursor-pointer',
                  selected
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/55 ring-2 ring-[var(--brand)]/25'
                    : 'border-[var(--border-default)] bg-[var(--bg-canvas)]/40 hover:border-[var(--brand)]/50 hover:-translate-y-0.5',
                  busy && 'opacity-60 cursor-not-allowed',
                )}
              >
                <div className="relative">
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="h-14 w-14 rounded-full object-cover shadow-sm"
                  />
                  {selected && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand)] text-white ring-2 ring-[var(--bg-surface)]">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    'text-[10.5px] font-medium truncate max-w-full',
                    selected ? 'text-[var(--brand-text)] font-semibold' : 'text-[var(--text-muted)]',
                  )}
                >
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
