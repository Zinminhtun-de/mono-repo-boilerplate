"use client";

import * as React from "react";
import { ImagePlus, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "../../lib/utils";
import { Button } from "./button";

export interface ImageUploadProps {
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (url: string | null, file?: File) => void;
  onUpload?: (file: File) => Promise<string>;
  accept?: string;
  maxSizeMB?: number;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  uploadingMessage?: string;
  successMessage?: string;
}

export function ImageUpload({
  value,
  defaultValue = null,
  onChange,
  onUpload,
  accept = "image/*",
  maxSizeMB = 5,
  className,
  disabled = false,
  placeholder = "Click or drag an image here",
  uploadingMessage = "Uploading image...",
  successMessage = "Image uploaded",
}: ImageUploadProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState<string | null>(defaultValue);
  const url = isControlled ? value : internal;

  const [uploading, setUploading] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const objectUrlRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const setUrl = (next: string | null, file?: File) => {
    if (!isControlled) setInternal(next);
    onChange?.(next, file);
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Not an image", { description: file.type || "Unknown type" });
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`Image is too large`, {
        description: `Max ${maxSizeMB}MB · got ${(file.size / (1024 * 1024)).toFixed(1)}MB`,
      });
      return;
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;
    setUrl(previewUrl, file);

    if (!onUpload) return;

    setUploading(true);
    const toastId = toast.loading(uploadingMessage, { description: file.name });
    try {
      const finalUrl = await onUpload(file);
      toast.success(successMessage, { id: toastId, description: file.name });
      if (finalUrl) {
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
        setUrl(finalUrl, file);
      }
    } catch (err) {
      toast.error("Upload failed", {
        id: toastId,
        description: err instanceof Error ? err.message : "Try again",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleClear = () => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
    setUrl(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const openPicker = () => {
    if (disabled || uploading) return;
    inputRef.current?.click();
  };

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled || uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {url ? (
        <div className="relative overflow-hidden rounded-md border bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Upload preview"
            className="block max-h-64 w-full object-contain"
          />
          {uploading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          ) : null}
          <div className="absolute right-2 top-2 flex gap-1">
            <Button
              type="button"
              size="icon"
              variant="secondary"
              className="size-8"
              onClick={openPicker}
              disabled={disabled || uploading}
              aria-label="Replace image"
            >
              <Upload className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="destructive"
              className="size-8"
              onClick={handleClear}
              disabled={disabled || uploading}
              aria-label="Remove image"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled || uploading}
          onDragOver={(e) => {
            if (disabled || uploading) return;
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (disabled || uploading) return;
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed bg-muted/30 p-8 text-sm text-muted-foreground transition-colors",
            "hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            dragOver && "border-primary bg-primary/5 text-primary",
            (disabled || uploading) && "cursor-not-allowed opacity-50",
          )}
        >
          {uploading ? (
            <Loader2 className="size-6 animate-spin" />
          ) : (
            <ImagePlus className="size-6" />
          )}
          <span>{uploading ? uploadingMessage : placeholder}</span>
          <span className="text-xs">PNG, JPG, WebP up to {maxSizeMB}MB</span>
        </button>
      )}
    </div>
  );
}
