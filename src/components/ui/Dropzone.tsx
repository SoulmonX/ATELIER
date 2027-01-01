import { useRef, useState, type DragEvent } from 'react';
import { Upload } from 'lucide-react';
import { cn } from '../../lib/utils';

interface DropzoneProps {
  accept?: string;
  multiple?: boolean;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  onFiles: (files: File[]) => void;
  className?: string;
}

export function Dropzone({
  accept,
  multiple = false,
  title = 'Drop media here or click to browse',
  subtitle = 'Processed 100% locally in your browser',
  compact = false,
  onFiles,
  className,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      onFiles(multiple ? dropped : [dropped[0]]);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed text-center transition-all duration-150',
        compact ? 'px-4 py-5' : 'px-8 py-12',
        isDragging
          ? 'scale-[1.01] border-accent bg-accent/10'
          : 'border-hairline-strong bg-surface/80 hover:border-ink-muted hover:bg-surface',
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const selected = e.target.files ? Array.from(e.target.files) : [];
          if (selected.length > 0) {
            onFiles(multiple ? selected : [selected[0]]);
          }
          e.target.value = '';
        }}
      />

      <div
        className={cn(
          'flex items-center justify-center rounded-xl border border-hairline bg-elevated transition-colors group-hover:border-hairline-strong',
          compact ? 'mb-2.5 h-9 w-9' : 'mb-4 h-12 w-12',
        )}
      >
        <Upload
          className={cn(
            'text-ink-secondary transition-colors group-hover:text-accent',
            compact ? 'h-4 w-4' : 'h-5 w-5',
          )}
        />
      </div>

      <p className={cn('font-medium text-ink', compact ? 'text-xs' : 'text-sm')}>{title}</p>
      <p className="mt-1 font-mono text-[11px] text-ink-muted">{subtitle}</p>
    </div>
  );
}