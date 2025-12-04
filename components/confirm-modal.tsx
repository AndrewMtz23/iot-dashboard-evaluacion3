"use client";

import { X } from "lucide-react";
import { useEffect } from "react";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
};

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "OK",
  cancelText = "Cancel",
  isLoading = false,
}: Props) {
  // Cerrar con ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  // Prevenir scroll del body cuando está abierto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative bg-[rgb(var(--color-surface))] rounded-2xl shadow-2xl max-w-md w-full animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg hover:bg-[rgb(var(--color-background))] transition-colors"
          aria-label="Cerrar modal"
        >
          <X className="w-5 h-5 text-[rgb(var(--color-text-muted))]" />
        </button>

        {/* Content */}
        <div className="p-6 sm:p-8">
          <h2
            id="modal-title"
            className="text-xl sm:text-2xl font-bold text-[rgb(var(--color-text-primary))] mb-3"
          >
            {title}
          </h2>
          <p className="text-sm sm:text-base text-[rgb(var(--color-text-secondary))] mb-6 leading-relaxed">
            {message}
          </p>

          {/* Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-6 py-3 rounded-xl border-2 border-[rgb(var(--color-border))] text-[rgb(var(--color-text-primary))] font-medium hover:bg-[rgb(var(--color-background))] transition-all disabled:opacity-50"
            >
              {cancelText}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              disabled={isLoading}
              className="flex-1 px-6 py-3 rounded-xl bg-[rgb(var(--color-warning))] text-white font-medium hover:shadow-lg hover:shadow-[rgb(var(--color-warning)/.3)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Procesando..." : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}