import React, { useState, useEffect, useMemo, useRef } from "react";
import api from "../api/axiosInstance";
import { resolveImageUrl } from "../pages/Storefront";

const BROADCAST_TEMPLATES = [
  {
    id: "morning",
    label: "🌅 Fresh Morning Stock",
    text: "Good morning {name} ji! Fresh farm fruits, leafy palak, kothimbir & daily vegetables just arrived at *Navale Fruits & Vegetables, Ulwe*.\n\nFree Home Delivery & Cash on Delivery!\nOrder online now: https://navalefresh.com",
  },
  {
    id: "seasonal",
    label: "🥭 Seasonal Special",
    text: "Hello {name} ji! Today's *Seasonal Special*: Sweet Ratnagiri Alphonso Mangoes, crisp apples & fresh seasonal veggies at mandi-fresh rates at *Navale Fruits & Vegetables, Ulwe*.\n\nOrder here: https://navalefresh.com",
  },
  {
    id: "bakery",
    label: "🥐 Amrut Bakery Batch",
    text: "Hello {name} ji! Fresh batch of *Amrut Bakery* (100% No Maida — Pure Ghee, Jaggery & Wheat cookies & rusks) is now available at *Navale Fruits & Vegetables, Ulwe*!\n\nOrder now: https://navalefresh.com",
  },
  {
    id: "offer499",
    label: "🔥 ₹499+ Cart Offer",
    text: "Hi {name} ji! *Special Deal* for our valued Ulwe customers: Save on Rs.499+ fresh fruits, vegetables & grocery shopping with FREE Home Delivery & Cash on Delivery!\n\nShop now: https://navalefresh.com",
  },
  {
    id: "weekend",
    label: "🎉 Weekend Fresh Sale",
    text: "Hello {name} ji! *Weekend Fresh Harvest* is live at *Navale Fruits & Vegetables, Ulwe*. Stock up on fresh fruits, vegetables, Indrayani rice & wheat with fast delivery!\n\nOrder online: https://navalefresh.com",
  },
];

const normalizePhoneForWa = (phone) => {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const personalizeMessage = (template, customerName) => {
  const cleanName = String(customerName || "").trim() || "Valued Customer";
  return String(template || "").replace(/\{name\}/gi, cleanName);
};

const buildWaUrl = (phone, text) => {
  const waNum = normalizePhoneForWa(phone);
  if (!waNum) return "";
  return `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(
    text
  )}`;
};

const getTodayKey = () =>
  `navale_wa_broadcast_sent_${new Date().toISOString().slice(0, 10)}`;

export default function WhatsAppBroadcastModal({
  isOpen,
  onClose,
  customers = [],
  showToast,
}) {
  const [audience, setAudience] = useState("repeat"); // 'repeat' | 'all' | 'recent'
  const [message, setMessage] = useState(BROADCAST_TEMPLATES[0].text);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [sentMap, setSentMap] = useState(() => {
    try {
      const saved = localStorage.getItem(getTodayKey());
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [popupWarning, setPopupWarning] = useState(false);

  // Optional Broadcast Image state
  const [imageMode, setImageMode] = useState("upload"); // 'upload' | 'url'
  const [selectedFile, setSelectedFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [uploadedImagePath, setUploadedImagePath] = useState("");
  const [uploadedPublicUrl, setUploadedPublicUrl] = useState("");
  const [uploadedPromoUrl, setUploadedPromoUrl] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  // Default false so WhatsApp shows clean caption text + auto-copied photo (Ctrl+V puts real photo on top!)
  const [includeImageLink, setIncludeImageLink] = useState(false);
  const fileInputRef = useRef(null);
  const cachedPngBlobRef = useRef(null);

  // Eligible customers with valid phone numbers
  const validCustomers = useMemo(
    () =>
      customers.filter(
        (c) => normalizePhoneForWa(c.customer_phone).length >= 10
      ),
    [customers]
  );

  const repeatBuyers = useMemo(
    () => validCustomers.filter((c) => Number(c.total_orders || 0) >= 2),
    [validCustomers]
  );

  const recentBuyers = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return validCustomers.filter((c) => {
      const ts = new Date(c.last_order_at).getTime();
      return !Number.isNaN(ts) && ts >= sevenDaysAgo;
    });
  }, [validCustomers]);

  // Default to Repeat Buyers if any exist, otherwise All Buyers so admin can test immediately
  useEffect(() => {
    if (!isOpen) return;
    if (repeatBuyers.length > 0) {
      setAudience("repeat");
    } else {
      setAudience("all");
    }
    setPopupWarning(false);
  }, [isOpen, repeatBuyers.length]);

  const audienceList = useMemo(() => {
    if (audience === "repeat") return repeatBuyers;
    if (audience === "recent") return recentBuyers;
    return validCustomers;
  }, [audience, repeatBuyers, recentBuyers, validCustomers]);

  // Keep selected keys synced whenever audience changes
  useEffect(() => {
    setSelectedKeys(audienceList.map((c) => c.phone_key));
  }, [audienceList]);

  // Persist sent status for today
  useEffect(() => {
    try {
      localStorage.setItem(getTodayKey(), JSON.stringify(sentMap));
    } catch {}
  }, [sentMap]);

  if (!isOpen) return null;

  const selectedCustomers = audienceList.filter((c) =>
    selectedKeys.includes(c.phone_key)
  );
  const unsentSelected = selectedCustomers.filter((c) => !sentMap[c.phone_key]);
  const sentInSelectionCount = selectedCustomers.length - unsentSelected.length;

  const toggleSelectCustomer = (phoneKey) => {
    setSelectedKeys((prev) =>
      prev.includes(phoneKey)
        ? prev.filter((k) => k !== phoneKey)
        : [...prev, phoneKey]
    );
  };

  const toggleSelectAll = () => {
    if (selectedKeys.length === audienceList.length) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(audienceList.map((c) => c.phone_key));
    }
  };

  const markAsSent = (phoneKeys) => {
    const now = new Date().toISOString();
    setSentMap((prev) => {
      const next = { ...prev };
      phoneKeys.forEach((k) => {
        next[k] = now;
      });
      return next;
    });
  };

  const activePreviewImage =
    imageMode === "upload"
      ? localPreviewUrl ||
        (uploadedImagePath ? resolveImageUrl(uploadedImagePath) : "")
      : imageUrlInput.trim();

  const shareableImageLink =
    imageMode === "upload"
      ? uploadedPromoUrl || uploadedPublicUrl
      : imageUrlInput.trim();

  const buildFinalMessage = (customerName) => {
    const baseText = personalizeMessage(message.trim(), customerName);
    // WhatsApp only generates a rich top image card for the FIRST URL in a message
    if (includeImageLink && shareableImageLink) {
      return `${shareableImageLink}\n\n${baseText}`;
    }
    return baseText;
  };

  const buildPngBlobFromUrl = async (imgSrc) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = imgSrc;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const previewUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(previewUrl);
    cachedPngBlobRef.current = null;
    // Pre-build PNG blob immediately so clipboard write succeeds synchronously before window.open()
    buildPngBlobFromUrl(previewUrl)
      .then((blob) => {
        if (blob) cachedPngBlobRef.current = blob;
      })
      .catch(() => {});

    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("imageFile", file);
      const { data } = await api.post("/api/broadcast/upload", fd);
      if (data?.image) setUploadedImagePath(data.image);
      if (data?.publicUrl) setUploadedPublicUrl(data.publicUrl);
      if (data?.promoUrl) setUploadedPromoUrl(data.promoUrl);
      showToast("Photo ready! When you click Send, press Ctrl+V in WhatsApp to attach it on top.");
    } catch (err) {
      showToast(
        "Photo ready for copy/share (server upload note: " +
          (err.normalizedMessage || err.message) +
          ")"
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleClearImage = () => {
    setSelectedFile(null);
    setLocalPreviewUrl("");
    setUploadedImagePath("");
    setUploadedPublicUrl("");
    setUploadedPromoUrl("");
    setImageUrlInput("");
    cachedPngBlobRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const copyPhotoSyncIfReady = () => {
    if (!activePreviewImage) return false;
    if (
      !cachedPngBlobRef.current ||
      !navigator.clipboard?.write ||
      typeof window.ClipboardItem === "undefined"
    ) {
      return false;
    }
    try {
      navigator.clipboard
        .write([new window.ClipboardItem({ "image/png": cachedPngBlobRef.current })])
        .catch(() => {});
      return true;
    } catch {
      return false;
    }
  };

  const copyPhotoSilently = async () => {
    if (!activePreviewImage) return false;
    if (!navigator.clipboard?.write || typeof window.ClipboardItem === "undefined") {
      return false;
    }
    try {
      const blob =
        cachedPngBlobRef.current || (await buildPngBlobFromUrl(activePreviewImage));
      if (!blob) return false;
      cachedPngBlobRef.current = blob;
      await navigator.clipboard.write([
        new window.ClipboardItem({ "image/png": blob }),
      ]);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyPhotoToClipboard = async () => {
    const ok = await copyPhotoSilently();
    if (ok) {
      showToast("Photo copied! Press Ctrl+V in WhatsApp — photo appears on top & text below.");
    } else {
      showToast("Could not copy photo automatically. On mobile, tap Share Photo + Text.");
    }
  };

  const handleNativeSharePhoto = async () => {
    if (!navigator.share) {
      showToast("Native Share is available on mobile browsers. Use Copy Photo or Send buttons on desktop.");
      return;
    }
    try {
      const sampleText = personalizeMessage(
        message.trim(),
        previewCustomer?.customer_name || "Customer"
      );
      if (selectedFile && navigator.canShare?.({ files: [selectedFile] })) {
        await navigator.share({
          files: [selectedFile],
          text: sampleText,
          title: "Navale Fruits & Vegetables",
        });
      } else {
        await navigator.share({
          text: buildFinalMessage(previewCustomer?.customer_name || "Customer"),
          title: "Navale Fruits & Vegetables",
        });
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        showToast("Could not open share sheet.");
      }
    }
  };

  const handleSendSingle = (customer) => {
    if (!message.trim()) {
      showToast("Please write a broadcast message first.");
      return;
    }
    const text = buildFinalMessage(customer.customer_name);
    const url = buildWaUrl(customer.customer_phone, text);
    if (!url) return;
    if (activePreviewImage) {
      if (!copyPhotoSyncIfReady()) copyPhotoSilently();
    }
    window.open(url, "_blank", "noopener,noreferrer");
    markAsSent([customer.phone_key]);
    showToast(
      activePreviewImage
        ? `WhatsApp opened for ${customer.customer_name || customer.customer_phone} — press Ctrl+V to put photo on top of the text!`
        : `Opened WhatsApp for ${customer.customer_name || customer.customer_phone}`
    );
  };

  const handleSendNext = () => {
    if (!message.trim()) {
      showToast("Please write a broadcast message first.");
      return;
    }
    if (unsentSelected.length === 0) {
      showToast("All selected buyers have already been messaged! Click Reset Sent to send again.");
      return;
    }
    handleSendSingle(unsentSelected[0]);
  };

  const handleSendAllOneClick = () => {
    if (!message.trim()) {
      showToast("Please write a broadcast message first.");
      return;
    }
    if (unsentSelected.length === 0) {
      showToast("All selected buyers are already marked sent. Click Reset Sent to broadcast again.");
      return;
    }

    setPopupWarning(false);
    if (activePreviewImage) {
      if (!copyPhotoSyncIfReady()) copyPhotoSilently();
    }
    const openedKeys = [];
    let blockedCount = 0;

    // Open WhatsApp tabs synchronously within the user click gesture
    for (const customer of unsentSelected) {
      const text = buildFinalMessage(customer.customer_name);
      const url = buildWaUrl(customer.customer_phone, text);
      if (!url) continue;
      const win = window.open(url, "_blank", "noopener,noreferrer");
      if (win) {
        openedKeys.push(customer.phone_key);
      } else {
        blockedCount += 1;
      }
    }

    if (openedKeys.length > 0) {
      markAsSent(openedKeys);
    }

    if (blockedCount > 0) {
      setPopupWarning(true);
      showToast(
        `Opened ${openedKeys.length} WhatsApp chat(s). Browser blocked ${blockedCount} popup(s) — allow popups or use "Send Next" button.`
      );
    } else {
      showToast(
        activePreviewImage
          ? `Opened WhatsApp for ${openedKeys.length} buyer(s) & copied photo — press Ctrl+V in each chat to attach image on top!`
          : `Opened WhatsApp for all ${openedKeys.length} selected buyer${
              openedKeys.length === 1 ? "" : "s"
            }!`
      );
    }
  };

  const handleCopyNumbers = async () => {
    const nums = selectedCustomers
      .map((c) => c.customer_phone)
      .filter(Boolean)
      .join(", ");
    if (!nums) {
      showToast("No customer phone numbers selected.");
      return;
    }
    try {
      await navigator.clipboard.writeText(nums);
      showToast(`Copied ${selectedCustomers.length} mobile number(s)!`);
    } catch {
      showToast("Could not copy automatically — please copy manually.");
    }
  };

  const handleCopyMessage = async () => {
    if (!message.trim()) return;
    try {
      await navigator.clipboard.writeText(buildFinalMessage("Customer"));
      showToast("Broadcast message copied!");
    } catch {
      showToast("Could not copy message.");
    }
  };

  const handleResetSent = () => {
    setSentMap({});
    setPopupWarning(false);
    showToast("Cleared sent checkmarks — ready for a new broadcast!");
  };

  const previewCustomer =
    unsentSelected[0] || selectedCustomers[0] || validCustomers[0];
  const previewText = buildFinalMessage(
    previewCustomer?.customer_name || "Prachi"
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#e5e7eb]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#1f2937] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <span className="inline-block text-[9.5px] font-extrabold uppercase tracking-widest text-[#fde047]">
              WhatsApp Broadcast Helper
            </span>
            <h2 className="text-sm sm:text-base font-extrabold m-0 leading-tight truncate">
              📣 Send Morning / Offer Message to Repeat Buyers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white text-lg font-bold grid place-items-center border-0 cursor-pointer shrink-0"
            aria-label="Close broadcast helper"
          >
            ×
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-3.5 flex-1">
          {/* Step 1: Audience Pills */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6b7280]">
                1. Choose Audience
              </span>
              <span className="text-[10.5px] font-bold text-[#1b8e3e]">
                {selectedCustomers.length} selected · {unsentSelected.length} ready to send
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setAudience("repeat")}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition ${
                  audience === "repeat"
                    ? "bg-[#e23744] text-white border-[#e23744]"
                    : "bg-[#f9fafb] text-[#374151] border-[#e5e7eb] hover:border-[#e23744]"
                }`}
              >
                ⭐ Repeat Buyers (2+ orders) · {repeatBuyers.length}
              </button>
              <button
                type="button"
                onClick={() => setAudience("all")}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition ${
                  audience === "all"
                    ? "bg-[#e23744] text-white border-[#e23744]"
                    : "bg-[#f9fafb] text-[#374151] border-[#e5e7eb] hover:border-[#e23744]"
                }`}
              >
                👥 All Buying Customers · {validCustomers.length}
              </button>
              <button
                type="button"
                onClick={() => setAudience("recent")}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition ${
                  audience === "recent"
                    ? "bg-[#e23744] text-white border-[#e23744]"
                    : "bg-[#f9fafb] text-[#374151] border-[#e5e7eb] hover:border-[#e23744]"
                }`}
              >
                🕒 Last 7 Days · {recentBuyers.length}
              </button>
            </div>
          </div>

          {/* Step 2: Message Composer + Quick Templates */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6b7280]">
                2. Write Your Message Once{" "}
                <span className="normal-case font-semibold text-[#9ca3af]">
                  (use <code className="px-1 bg-[#f3f4f6] text-[#1f2937] rounded">{"{name}"}</code> for customer name)
                </span>
              </span>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="text-[10.5px] font-extrabold text-[#1f2937] bg-[#f3f4f6] hover:bg-[#e5e7eb] px-2.5 py-1 rounded-full border-0 cursor-pointer"
              >
                📋 Copy Text
              </button>
            </div>

            {/* Quick Template Chips */}
            <div className="flex flex-wrap gap-1.5">
              {BROADCAST_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setMessage(tpl.text)}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border cursor-pointer transition ${
                    message === tpl.text
                      ? "bg-[#1f2937] text-white border-[#1f2937]"
                      : "bg-[#fff1f2] text-[#e23744] border-[#fecdd3] hover:bg-[#e23744] hover:text-white"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <textarea
              rows="3"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your morning fresh stock or festival offer message..."
              className="w-full px-3 py-2 text-xs border border-[#d1d5db] rounded-xl bg-[#f9fafb] focus:outline-none focus:border-[#e23744] leading-relaxed"
            />

            {/* Optional Broadcast Image Attachment — Clean & Compact */}
            <div className="rounded-xl bg-[#f9fafb] border border-[#e5e7eb] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[#1f2937]">
                  🖼️ Attach Photo{" "}
                  <span className="font-semibold text-[#6b7280]">(Optional)</span>
                </span>
                <div className="inline-flex rounded-lg bg-white border border-[#e5e7eb] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImageMode("upload")}
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border-0 cursor-pointer transition ${
                      imageMode === "upload"
                        ? "bg-[#e23744] text-white"
                        : "bg-transparent text-[#6b7280] hover:text-[#1f2937]"
                    }`}
                  >
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageMode("url")}
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border-0 cursor-pointer transition ${
                      imageMode === "url"
                        ? "bg-[#e23744] text-white"
                        : "bg-transparent text-[#6b7280] hover:text-[#1f2937]"
                    }`}
                  >
                    URL
                  </button>
                </div>
              </div>

              {/* Hidden native file input to avoid browser filename overflow */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="hidden"
              />

              {imageMode === "url" ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Paste image URL (https://...)"
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] border border-[#d1d5db] rounded-lg bg-white focus:outline-none focus:border-[#e23744]"
                  />
                  {imageUrlInput && (
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="px-2.5 py-1.5 rounded-lg text-[10.5px] font-extrabold bg-[#fee2e2] text-[#b91c1c] border-0 cursor-pointer shrink-0"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ) : !activePreviewImage ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="w-full py-2.5 px-3 rounded-lg border border-dashed border-[#cbd5e1] hover:border-[#e23744] bg-white hover:bg-[#fff1f2] text-[#374151] hover:text-[#e23744] text-[11px] font-extrabold cursor-pointer transition flex items-center justify-center gap-2"
                >
                  <span>📁</span>
                  <span>
                    {uploadingImage
                      ? "Uploading photo..."
                      : "Choose Offer / Fresh Stock Photo"}
                  </span>
                </button>
              ) : null}

              {activePreviewImage && (
                <div className="flex items-center gap-2.5 bg-white rounded-lg border border-[#e5e7eb] p-2">
                  <img
                    src={activePreviewImage}
                    alt="Attached"
                    className="w-12 h-12 rounded-md object-contain bg-[#f9fafb] border border-[#e5e7eb] p-0.5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-extrabold text-[#1f2937] truncate">
                      {uploadingImage
                        ? "Uploading photo..."
                        : selectedFile?.name || "Image attached"}
                    </div>
                    <div className="text-[10px] text-[#6b7280] leading-tight mt-0.5">
                      Auto-copies on Send — press <strong>Ctrl+V</strong> in WhatsApp for photo on top.
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {imageMode === "upload" && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2 py-1 rounded-md bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#1f2937] text-[10px] font-extrabold border-0 cursor-pointer"
                        title="Change photo"
                      >
                        Change
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyPhotoToClipboard}
                      className="px-2 py-1 rounded-md bg-[#1f2937] hover:bg-[#111827] text-white text-[10px] font-extrabold border-0 cursor-pointer"
                      title="Copy photo to clipboard"
                    >
                      📋 Copy
                    </button>
                    {typeof navigator !== "undefined" && navigator.share && (
                      <button
                        type="button"
                        onClick={handleNativeSharePhoto}
                        className="px-2 py-1 rounded-md bg-[#1b8e3e] hover:bg-[#15803d] text-white text-[10px] font-extrabold border-0 cursor-pointer"
                        title="Share photo + text on mobile"
                      >
                        📤 Share
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearImage}
                      className="px-2 py-1 rounded-md bg-[#fee2e2] hover:bg-[#e23744] text-[#b91c1c] hover:text-white text-[10px] font-extrabold border-0 cursor-pointer transition"
                      title="Remove photo"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {activePreviewImage && (
                <label className="flex items-center gap-1.5 text-[10px] font-bold text-[#6b7280] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeImageLink}
                    onChange={(e) => setIncludeImageLink(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1b8e3e] cursor-pointer"
                  />
                  Also include top preview link in message (works on live navalefresh.com)
                </label>
              )}
            </div>

            {/* Live WhatsApp Bubble Preview */}
            <div className="rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] p-2.5">
              <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#166534] mb-1.5">
                Live WhatsApp Preview · {previewCustomer?.customer_name || "Customer"}
              </div>
              <div className="bg-white rounded-xl border border-[#dcfce7] p-2 max-w-md shadow-2xs">
                {activePreviewImage && (
                  <div className="mb-1.5 rounded-lg bg-[#f9fafb] border border-[#f3f4f6] overflow-hidden flex items-center justify-center p-1">
                    <img
                      src={activePreviewImage}
                      alt="Broadcast preview"
                      className="w-full max-h-32 object-contain rounded"
                    />
                  </div>
                )}
                <p className="m-0 text-[11px] text-[#14532d] whitespace-pre-line leading-snug break-words">
                  {previewText || "Your message preview appears here..."}
                </p>
              </div>
            </div>
          </div>

          {/* Popup blocker tip if triggered */}
          {popupWarning && (
            <div className="rounded-xl bg-[#fef9c3] border border-[#fde047] px-3 py-2 text-[11px] text-[#854d0e] font-semibold">
              💡 <strong>Browser popup tip:</strong> Chrome blocks opening multiple tabs at once unless you click <em>“Always allow pop-ups”</em> in the address bar — or simply click the green <strong>“▶ Send Next”</strong> button below to zip through each buyer 1 tap at a time!
            </div>
          )}

          {/* Step 3: Recipient Checklist */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6b7280]">
                3. Recipients ({selectedCustomers.length}/{audienceList.length})
                {sentInSelectionCount > 0 && (
                  <span className="ml-2 text-[#1b8e3e]">
                    · ✓ {sentInSelectionCount} Sent Today
                  </span>
                )}
              </span>

              <div className="flex items-center gap-1.5">
                {audienceList.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="px-2.5 py-0.5 rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#1f2937] text-[10.5px] font-bold border-0 cursor-pointer"
                  >
                    {selectedKeys.length === audienceList.length
                      ? "Unselect All"
                      : "Select All"}
                  </button>
                )}
                {selectedCustomers.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyNumbers}
                    className="px-2.5 py-0.5 rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#1f2937] text-[10.5px] font-bold border-0 cursor-pointer"
                  >
                    📋 Copy Numbers
                  </button>
                )}
                {Object.keys(sentMap).length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetSent}
                    className="px-2.5 py-0.5 rounded-full bg-[#fff1f2] hover:bg-[#e23744] text-[#e23744] hover:text-white text-[10.5px] font-bold border-0 cursor-pointer transition"
                  >
                    ↺ Reset Sent
                  </button>
                )}
              </div>
            </div>

            {audienceList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#d1d5db] bg-[#f9fafb] py-6 px-4 text-center">
                <p className="text-xs font-extrabold text-[#1f2937] m-0">
                  {audience === "repeat"
                    ? "No Repeat Buyers (2+ orders) yet"
                    : "No buyers with valid mobile numbers found"}
                </p>
                <p className="text-[11px] text-[#6b7280] mt-1 mb-2.5">
                  {audience === "repeat"
                    ? "Once a customer orders 2 or more times they appear here automatically. You can switch to “All Buying Customers” to message everyone right now."
                    : "Customers who place orders on WhatsApp will appear here automatically."}
                </p>
                {audience === "repeat" && validCustomers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAudience("all")}
                    className="px-3.5 py-1.5 rounded-full bg-[#e23744] text-white text-xs font-extrabold border-0 cursor-pointer"
                  >
                    Switch to All Buying Customers ({validCustomers.length})
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-[#e5e7eb] divide-y divide-[#f3f4f6] max-h-52 overflow-y-auto">
                {audienceList.map((c) => {
                  const isChecked = selectedKeys.includes(c.phone_key);
                  const isSent = Boolean(sentMap[c.phone_key]);
                  return (
                    <div
                      key={c.phone_key}
                      className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs ${
                        isSent ? "bg-[#f0fdf4]" : "bg-white hover:bg-[#fafafa]"
                      }`}
                    >
                      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectCustomer(c.phone_key)}
                          className="w-3.5 h-3.5 accent-[#e23744] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-extrabold text-[#1f2937] text-[11.5px] truncate">
                            {c.customer_name || "Customer"}
                            <span className="ml-1.5 px-1.5 py-0.2 rounded bg-[#fff1f2] text-[#e23744] text-[9.5px] font-extrabold">
                              {c.total_orders} order{c.total_orders === 1 ? "" : "s"}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-[#6b7280] truncate">
                            {c.customer_phone}
                            {c.customer_address ? ` · ${c.customer_address}` : ""}
                          </div>
                        </div>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleSendSingle(c)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold border-0 cursor-pointer shrink-0 transition ${
                          isSent
                            ? "bg-[#dcfce7] text-[#166534] hover:bg-[#1b8e3e] hover:text-white"
                            : "bg-[#1b8e3e] hover:bg-[#15803d] text-white"
                        }`}
                      >
                        {isSent ? "✓ Sent (Resend)" : "💬 Send"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="px-4 py-3 bg-[#f9fafb] border-t border-[#e5e7eb] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="text-[10.5px] text-[#6b7280] font-semibold">
            {unsentSelected.length > 0 ? (
              <>
                Ready to send to{" "}
                <strong className="text-[#1f2937]">
                  {unsentSelected.length}
                </strong>{" "}
                buyer{unsentSelected.length === 1 ? "" : "s"}
              </>
            ) : selectedCustomers.length > 0 ? (
              <span className="text-[#1b8e3e] font-extrabold">
                ✓ All {selectedCustomers.length} selected buyers messaged!
              </span>
            ) : (
              "Select at least 1 buyer above"
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-full bg-white border border-[#d1d5db] text-[#374151] text-xs font-bold cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={unsentSelected.length === 0}
              onClick={handleSendNext}
              className="px-3.5 py-2 rounded-full bg-[#1f2937] hover:bg-[#111827] text-white text-xs font-extrabold border-0 cursor-pointer disabled:opacity-40"
              title="Opens next unsent buyer and marks them sent"
            >
              ▶ Send Next ({unsentSelected.length})
            </button>
            <button
              type="button"
              disabled={unsentSelected.length === 0}
              onClick={handleSendAllOneClick}
              className="px-4 py-2 rounded-full bg-[#1b8e3e] hover:bg-[#15803d] text-white text-xs font-extrabold border-0 cursor-pointer shadow-xs disabled:opacity-40"
            >
              🚀 Send to All ({unsentSelected.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
