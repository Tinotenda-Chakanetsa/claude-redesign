import { useRef, useState } from "react";
import { Paperclip, Upload, X } from "lucide-react";
import { cn } from "@/lib/cn";

interface FileInputProps {
  label?: string;
  error?: string;
  /** Comma-separated accept hint, e.g. ".pdf,.docx,.jpg,.png". */
  accept?: string;
  /** Called whenever the selection changes. */
  onFileChange: (file: File | null) => void;
}

/** A styled single-file picker with a clear-selection control. */
export function FileInput({ label, error, accept, onFileChange }: FileInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);

  function update(next: File | null) {
    setFile(next);
    onFileChange(next);
  }

  return (
    <div className="space-y-1.5">
      {label && (
        <span className="text-sm font-medium text-foreground">{label}</span>
      )}
      <div
        className={cn(
          "flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm",
          error ? "border-danger" : "border-input",
        )}
      >
        {file ? (
          <>
            <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <button
              type="button"
              onClick={() => {
                update(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              aria-label="Remove file"
              className="rounded p-0.5 text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <Upload className="h-4 w-4" />
            Choose a file…
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => update(e.target.files?.[0] ?? null)}
        />
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
