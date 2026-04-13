import { useCallback, useEffect, useRef, useState } from "react";
import { uploadDocument } from "../services/api";

const STORAGE_KEY = "training_chatbot_uploaded_files";

/**
 * FileUpload — drag-and-drop file upload with progress, history, and status.
 *
 * Props:
 *   onUploadSuccess: (filename: string) => void
 */
export default function FileUpload({ onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // null | "uploading" | "success" | "error"
  const [uploadMessage, setUploadMessage] = useState("");
  const [currentFile, setCurrentFile] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const fileInputRef = useRef(null);

  // Load persisted file list from localStorage
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      setUploadedFiles(stored);
    } catch {
      setUploadedFiles([]);
    }
  }, []);

  const persistFile = (fileName) => {
    const timestamp = new Date().toLocaleString();
    const newEntry = { name: fileName, uploadedAt: timestamp };
    setUploadedFiles((prev) => {
      const updated = [newEntry, ...prev.filter((f) => f.name !== fileName)].slice(0, 10);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleFile = useCallback(async (file) => {
    if (!file) return;

    const ext = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "txt"].includes(ext)) {
      setUploadStatus("error");
      setUploadMessage("Only .pdf and .txt files are accepted.");
      return;
    }

    setCurrentFile(file);
    setUploadStatus("uploading");
    setUploadMessage(`Uploading "${file.name}"...`);
    console.log("[FileUpload] Starting upload:", file.name);

    const result = await uploadDocument(file);

    if (result.success) {
      const chunks = result.data?.chunks ?? 0;
      setUploadStatus("success");
      setUploadMessage(`"${file.name}" indexed successfully (${chunks} chunks). Ready to chat!`);
      persistFile(file.name);
      onUploadSuccess?.(file.name);
      console.log("[FileUpload] Upload success:", file.name, "Chunks:", chunks);
    } else {
      setUploadStatus("error");
      setUploadMessage(result.error || "Upload failed. Please try again.");
      console.error("[FileUpload] Upload failed:", result.error);
    }
  }, [onUploadSuccess]);

  // Drag-and-drop handlers
  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };
  const onFileChange = (e) => {
    const file = e.target.files[0];
    handleFile(file);
    e.target.value = "";
  };

  const statusColors = {
    uploading: "text-primary-600 dark:text-primary-400",
    success: "text-emerald-600 dark:text-emerald-400",
    error: "text-red-500 dark:text-red-400",
  };

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Upload Documents
      </h3>

      {/* Drop zone */}
      <div
        id="drop-zone"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`relative flex flex-col items-center justify-center gap-2 p-5
                    rounded-xl border-2 border-dashed cursor-pointer
                    transition-all duration-200 select-none
                    ${
                      isDragging
                        ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20 scale-[1.02]"
                        : "border-gray-300 dark:border-gray-700 hover:border-primary-400 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    }`}
      >
        <div className="text-3xl">{isDragging ? "📂" : "📁"}</div>
        <div className="text-center">
          <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
            Drop PDF or TXT here
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            or click to browse
          </p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt"
          onChange={onFileChange}
          className="hidden"
        />
      </div>

      {/* Upload status */}
      {uploadStatus && (
        <div
          className={`flex items-start gap-2 text-xs font-medium rounded-lg p-2.5
                      bg-gray-50 dark:bg-gray-800 animate-fade-in
                      ${statusColors[uploadStatus]}`}
        >
          {uploadStatus === "uploading" && (
            <svg className="w-4 h-4 animate-spin flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          )}
          {uploadStatus === "success" && (
            <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
          {uploadStatus === "error" && <span className="flex-shrink-0">⚠️</span>}
          <span className="leading-snug">{uploadMessage}</span>
        </div>
      )}

      {/* Previously uploaded files */}
      {uploadedFiles.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
            Previously uploaded:
          </p>
          <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
            {uploadedFiles.map((f, i) => (
              <div
                key={i}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg
                           bg-gray-50 dark:bg-gray-800
                           text-xs text-gray-600 dark:text-gray-400
                           border border-gray-200 dark:border-gray-700"
              >
                <span className="text-base">
                  {f.name.endsWith(".pdf") ? "📄" : "📝"}
                </span>
                <div className="flex-1 overflow-hidden">
                  <p className="font-medium truncate text-gray-700 dark:text-gray-300">
                    {f.name}
                  </p>
                  <p className="text-gray-400 dark:text-gray-500 text-[10px]">
                    {f.uploadedAt}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
