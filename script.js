// ============================================================
// KONFIGURASI API
// ============================================================
const API_HD = "https://api-faa.my.id/faa/hdv2";
const API_ULTRA_HD = "https://api-faa.my.id/faa/hdv4";

// ============================================================
// ELEMEN HALAMAN
// ============================================================
const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const urlInput = document.getElementById("urlInput");
const previewBox = document.getElementById("previewBox");
const smallPreview = document.getElementById("smallPreview");
const previewName = document.getElementById("previewName");

const loadingState = document.getElementById("loadingState");
const loadingStatusText = document.getElementById("loadingStatusText");
const errorState = document.getElementById("errorState");
const errorText = document.getElementById("errorText");
const resultSection = document.getElementById("resultSection");

const comparisonContainer = document.getElementById("comparisonContainer");
const beforeImageWrapper = document.getElementById("beforeImageWrapper");
const sliderHandle = document.getElementById("sliderHandle");
const imgBefore = document.getElementById("imgBefore");
const imgAfter = document.getElementById("imgAfter");
const downloadBtn = document.getElementById("downloadBtn");

let currentMode = "gallery";
let selectedFile = null;
let isDragging = false;

// ============================================================
// PILIH MODE: GALERI / LINK
// ============================================================
function switchInputMode(mode) {
  currentMode = mode;
  const galleryArea = document.getElementById("galleryInputArea");
  const urlArea = document.getElementById("urlInputArea");
  const modeGalleryBtn = document.getElementById("modeGalleryBtn");
  const modeUrlBtn = document.getElementById("modeUrlBtn");

  if (mode === 'gallery') {
    galleryArea.classList.remove("hidden");
    urlArea.classList.add("hidden");
    modeGalleryBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md";
    modeUrlBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 text-slate-400 hover:text-white";
  } else {
    galleryArea.classList.add("hidden");
    urlArea.classList.remove("hidden");
    modeUrlBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md";
    modeGalleryBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 text-slate-400 hover:text-white";
  }
}

// ============================================================
// PILIH GAMBAR DARI GALERI / DRAG & DROP
// ============================================================
dropZone.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", (e) => {
  if (e.target.files.length > 0) {
    handleFileSelect(e.target.files[0]);
  }
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("border-cyan-500", "bg-cyan-500/5");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("border-cyan-500", "bg-cyan-500/5");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("border-cyan-500", "bg-cyan-500/5");
  if (e.dataTransfer.files.length > 0) {
    handleFileSelect(e.dataTransfer.files[0]);
  }
});

function handleFileSelect(file) {
  if (!file.type.startsWith("image/")) {
    alert("Harap pilih berkas gambar!");
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    alert("File terlalu besar! Maksimal 20MB");
    return;
  }
  selectedFile = file;
  previewName.innerText = file.name;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    smallPreview.src = e.target.result;
    previewBox.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function clearSelectedImage() {
  selectedFile = null;
  fileInput.value = "";
  previewBox.classList.add("hidden");
}

// ============================================================
// FUNGSI UTAMA: PROSES PERBAIKAN GAMBAR
// ============================================================
async function processImage() {
  hideError();
  let imageUrl = "";

  // Validasi input
  if (currentMode === "gallery") {
    if (!selectedFile) {
      showError("Pilih foto dari galeri dulu ya!");
      return;
    }
  } else {
    imageUrl = urlInput.value.trim();
    if (!imageUrl) {
      showError("Masukkan URL gambar dulu ya!");
      return;
    }
  }

  showLoading(true);
  resultSection.classList.add("hidden");

  try {
    // ✅ CARA TERBAIK: UBAH GAMBAR GALERI JADI DATA URL LANGSUNG (TIDAK PERLU HOSTING)
    if (currentMode === "gallery") {
      loadingStatusText.innerText = "📤 Membaca gambar dari galeri...";
      const reader = new FileReader();
      await new Promise((resolve) => {
        reader.onload = () => resolve();
        reader.readAsDataURL(selectedFile);
      });
      imageUrl = reader.result;
      console.log("Gambar siap diproses");
    }

    // Panggil API AI
    loadingStatusText.innerText = "🧠 Meningkatkan kualitas gambar dengan AI...\nMohon tunggu beberapa detik, AI sedang meningkatkan resolusi foto kamu.";
    
    const qualityMode = document.querySelector('input[name="quality"]:checked').value;
    let hdResultUrl = "";

    if (qualityMode === "hd") {
      // HD pakai ?url=
      const res = await fetch(`${API_HD}?url=${encodeURIComponent(imageUrl)}`);
      if (!res.ok) throw new Error(`Server HD error: ${res.status}`);
      
      const data = await res.json();
      console.log("Respon HD:", data);
      
      if (!data.status || !data.result) throw new Error(data.error || "Gagal memproses HD");
      hdResultUrl = data.result;
    } else {
      // Ultra HD pakai ?image=
      const res = await fetch(`${API_ULTRA_HD}?image=${encodeURIComponent(imageUrl)}`);
      if (!res.ok) throw new Error(`Server Ultra HD error: ${res.status}`);
      
      const data = await res.json();
      console.log("Respon Ultra HD:", data);
      
      if (!data.status || !data.result?.image_upscaled) throw new Error(data.error || "Gagal memproses Ultra HD");
      hdResultUrl = data.result.image_upscaled;
    }

    if (!hdResultUrl) throw new Error("Tidak ada hasil gambar yang diperbaiki");
    
    // Tampilkan hasil perbandingan
    setupComparisonSlider(imageUrl, hdResultUrl);

  } catch (err) {
    console.error("Error Lengkap:", err);
    showError("⚠️ " + (err.message || "Terjadi kesalahan tidak diketahui"));
  } finally {
    showLoading(false);
  }
}

// ============================================================
// TAMPILKAN HASIL & SLIDER PERBANDINGAN
// ============================================================
function setupComparisonSlider(beforeUrl, afterUrl) {
  imgBefore.src = beforeUrl;
  imgAfter.src = afterUrl;
  downloadBtn.href = afterUrl;
  downloadBtn.target = "_blank";

  imgAfter.onload = () => {
    alignImageSizes();
    resultSection.classList.remove("hidden");
    resultSection.scrollIntoView({ behavior: "smooth" });
  };

  imgAfter.onerror = () => {
    showError("Gagal memuat hasil gambar");
    showLoading(false);
  };
}

function alignImageSizes() {
  const containerWidth = comparisonContainer.offsetWidth;
  imgBefore.style.width = containerWidth + "px";
  imgAfter.style.width = containerWidth + "px";
}

window.addEventListener("resize", alignImageSizes);

// Geser slider perbandingan
function moveSlider(x) {
  const rect = comparisonContainer.getBoundingClientRect();
  let position = x - rect.left;
  if (position < 0) position = 0;
  if (position > rect.width) position = rect.width;

  const percentage = (position / rect.width) * 100;
  beforeImageWrapper.style.width = `${percentage}%`;
  sliderHandle.style.left = `${percentage}%`;
}

sliderHandle.addEventListener("mousedown", () => isDragging = true);
window.addEventListener("mouseup", () => isDragging = false);
comparisonContainer.addEventListener("mousemove", (e) => {
  if (isDragging) moveSlider(e.clientX);
});

sliderHandle.addEventListener("touchstart", (e) => {
  isDragging = true;
  e.preventDefault();
});
window.addEventListener("touchend", () => isDragging = false);
comparisonContainer.addEventListener("touchmove", (e) => {
  if (isDragging && e.touches[0]) moveSlider(e.touches[0].clientX);
});

// ============================================================
// BANTUAN TAMPILAN
// ============================================================
function showLoading(state) {
  loadingState.classList.toggle("hidden", !state);
}
function showError(msg) {
  errorText.innerText = msg;
  errorState.classList.remove("hidden");
}
function hideError() {
  errorState.classList.add("hidden");
}
  const modeUrlBtn = document.getElementById("modeUrlBtn");

  if (mode === 'gallery') {
    galleryArea.classList.remove("hidden");
    urlArea.classList.add("hidden");
    modeGalleryBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md";
    modeUrlBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 text-slate-400 hover:text-white";
  } else {
    galleryArea.classList.add("hidden");
    urlArea.classList.remove("hidden");
    modeUrlBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md";
    modeGalleryBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 text-slate-400 hover:text-white";
  }
}

// 2. Drag & Drop
dropZone.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", (e) => {
  if (e.target.files.length > 0) {
    handleFileSelect(e.target.files[0]);
  }
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("border-cyan-500", "bg-cyan-500/5");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("border-cyan-500", "bg-cyan-500/5");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("border-cyan-500", "bg-cyan-500/5");
  if (e.dataTransfer.files.length > 0) {
    handleFileSelect(e.dataTransfer.files[0]);
  }
});

function handleFileSelect(file) {
  if (!file.type.startsWith("image/")) {
    alert("Harap pilih berkas gambar!");
    return;
  }
  selectedFile = file;
  previewName.innerText = file.name;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    smallPreview.src = e.target.result;
    previewBox.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function clearSelectedImage() {
  selectedFile = null;
  fileInput.value = "";
  previewBox.classList.add("hidden");
}

// 3. ✅ PENANGANAN FILE LOKAL (BACA BASE64 LOKAL TANPA UPLOAD SERVER KETIGA)
function processLocalFileToBase64(file, maxSize = 1920) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        // Kompres ukuran agar payload API tidak terlalu berat
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Format gambar tidak didukung"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Gagal membaca berkas dari galeri"));
    reader.readAsDataURL(file);
  });
}

// 4. ✅ PROSES UTAMA
async function processImage() {
  hideError();
  let imageUrl = "";

  // Validasi Input
  if (currentMode === "gallery") {
    if (!selectedFile) {
      showError("Pilih foto dari galeri dulu ya!");
      return;
    }
  } else {
    imageUrl = urlInput.value.trim();
    if (!imageUrl) {
      showError("Masukkan URL gambar dulu ya!");
      return;
    }
  }

  showLoading(true);
  resultSection.classList.add("hidden");

  try {
    // Membaca file galeri secara lokal
    if (currentMode === "gallery") {
      loadingStatusText.innerText = "⚡ Membaca foto dari galeri...";
      imageUrl = await processLocalFileToBase64(selectedFile);
    }

    // Panggil API AI
    loadingStatusText.innerText = "🧠 Meningkatkan kualitas gambar dengan AI...\nMohon tunggu beberapa detik, AI sedang meningkatkan resolusi foto kamu.";
    
    const qualityMode = document.querySelector('input[name="quality"]:checked').value;
    let hdResultUrl = "";

    if (qualityMode === "hd") {
      const res = await fetch(`${API_HD}?url=${encodeURIComponent(imageUrl)}`);
      if (!res.ok) throw new Error(`Server HD error: ${res.status}`);
      
      const data = await res.json();
      if (!data.status || !data.result) throw new Error(data.error || "Gagal memproses HD");
      hdResultUrl = data.result;
    } else {
      const res = await fetch(`${API_ULTRA_HD}?image=${encodeURIComponent(imageUrl)}`);
      if (!res.ok) throw new Error(`Server Ultra HD error: ${res.status}`);
      
      const data = await res.json();
      if (!data.status || !data.result?.image_upscaled) throw new Error(data.error || "Gagal memproses Ultra HD");
      hdResultUrl = data.result.image_upscaled;
    }

    if (!hdResultUrl) throw new Error("Tidak ada hasil gambar yang diperbaiki");
    
    // Tampilkan Hasil
    setupComparisonSlider(imageUrl, hdResultUrl);

  } catch (err) {
    console.error("Error Lengkap:", err);
    showError("⚠️ " + (err.message || "Terjadi kesalahan tidak diketahui"));
  } finally {
    showLoading(false);
  }
}

// 5. Tampilkan Hasil Perbandingan
function setupComparisonSlider(beforeUrl, afterUrl) {
  imgBefore.src = beforeUrl;
  imgAfter.src = afterUrl;
  downloadBtn.href = afterUrl;
  downloadBtn.target = "_blank";

  imgAfter.onload = () => {
    alignImageSizes();
    resultSection.classList.remove("hidden");
    resultSection.scrollIntoView({ behavior: "smooth" });
  };

  imgAfter.onerror = () => {
    showError("Gagal memuat hasil gambar");
    showLoading(false);
  };
}

function alignImageSizes() {
  const containerWidth = comparisonContainer.offsetWidth;
  imgBefore.style.width = containerWidth + "px";
  imgAfter.style.width = containerWidth + "px";
}

window.addEventListener("resize", alignImageSizes);

// 6. Geser Perbandingan
function moveSlider(x) {
  const rect = comparisonContainer.getBoundingClientRect();
  let position = x - rect.left;
  if (position < 0) position = 0;
  if (position > rect.width) position = rect.width;

  const percentage = (position / rect.width) * 100;
  beforeImageWrapper.style.width = `${percentage}%`;
  sliderHandle.style.left = `${percentage}%`;
}

sliderHandle.addEventListener("mousedown", () => isDragging = true);
window.addEventListener("mouseup", () => isDragging = false);
comparisonContainer.addEventListener("mousemove", (e) => {
  if (isDragging) moveSlider(e.clientX);
});

sliderHandle.addEventListener("touchstart", (e) => {
  isDragging = true;
  e.preventDefault();
});
window.addEventListener("touchend", () => isDragging = false);
comparisonContainer.addEventListener("touchmove", (e) => {
  if (isDragging && e.touches[0]) moveSlider(e.touches[0].clientX);
});

// UI Bantuan
function showLoading(state) {
  loadingState.classList.toggle("hidden", !state);
}
function showError(msg) {
  errorText.innerText = msg;
  errorState.classList.remove("hidden");
}
function hideError() {
  errorState.classList.add("hidden");
}
  const modeGalleryBtn = document.getElementById("modeGalleryBtn");
  const modeUrlBtn = document.getElementById("modeUrlBtn");

  if (mode === 'gallery') {
    galleryArea.classList.remove("hidden");
    urlArea.classList.add("hidden");
    modeGalleryBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md";
    modeUrlBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 text-slate-400 hover:text-white";
  } else {
    galleryArea.classList.add("hidden");
    urlArea.classList.remove("hidden");
    modeUrlBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md";
    modeGalleryBtn.className = "flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 text-slate-400 hover:text-white";
  }
}

// 2. Drag & Drop
dropZone.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", (e) => {
  if (e.target.files.length > 0) {
    handleFileSelect(e.target.files[0]);
  }
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("border-cyan-500", "bg-cyan-500/5");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("border-cyan-500", "bg-cyan-500/5");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("border-cyan-500", "bg-cyan-500/5");
  if (e.dataTransfer.files.length > 0) {
    handleFileSelect(e.dataTransfer.files[0]);
  }
});

function handleFileSelect(file) {
  if (!file.type.startsWith("image/")) {
    alert("Harap pilih berkas gambar!");
    return;
  }
  if (file.size > 50 * 1024 * 1024) { // Batas Litterbox: 50MB
    alert("File terlalu besar! Maksimal 50MB");
    return;
  }
  selectedFile = file;
  previewName.innerText = file.name;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    smallPreview.src = e.target.result;
    previewBox.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function clearSelectedImage() {
  selectedFile = null;
  fileInput.value = "";
  previewBox.classList.add("hidden");
}

// 3. ✅ UPLOAD YANG SUDAH DIPERBAIKI (BEBAS CORS)
async function uploadToTmpHost(file) {
  const formData = new FormData();
  formData.append("reqtype", "fileupload");
  formData.append("time", "1h"); // Simpan 1 jam saja
  formData.append("fileToUpload", file);

  const response = await fetch(API_UPLOAD, {
    method: "POST",
    body: formData,
    mode: "cors" // Wajib diaktifkan
  });

  if (!response.ok) throw new Error(`Upload gagal: ${response.status}`);
  
  const result = await response.text();
  if (!result.startsWith("http")) throw new Error("Server tidak mengembalikan link gambar");
  
  return result.trim();
}

// 4. ✅ PROSES UTAMA DENGAN PENGECEKAN SETIAP LANGKAH
async function processImage() {
  hideError();
  let imageUrl = "";

  // Validasi Input
  if (currentMode === "gallery") {
    if (!selectedFile) {
      showError("Pilih foto dari galeri dulu ya!");
      return;
    }
  } else {
    imageUrl = urlInput.value.trim();
    if (!imageUrl) {
      showError("Masukkan URL gambar dulu ya!");
      return;
    }
  }

  showLoading(true);
  resultSection.classList.add("hidden");

  try {
    // Upload jika dari galeri
    if (currentMode === "gallery") {
      loadingStatusText.innerText = "📤 Mengunggah gambar...";
      imageUrl = await uploadToTmpHost(selectedFile);
      console.log("Link gambar:", imageUrl);
    }

    // Panggil API Perbaiki Gambar
    loadingStatusText.innerText = "🧠 Meningkatkan kualitas gambar dengan AI...\nMohon tunggu beberapa detik, AI sedang meningkatkan resolusi foto kamu.";
    
    const qualityMode = document.querySelector('input[name="quality"]:checked').value;
    let hdResultUrl = "";

    if (qualityMode === "hd") {
      // HD pakai parameter url
      const res = await fetch(`${API_HD}?url=${encodeURIComponent(imageUrl)}`);
      if (!res.ok) throw new Error(`Server HD error: ${res.status}`);
      
      const data = await res.json();
      console.log("Respon HD:", data);
      
      if (!data.status || !data.result) throw new Error(data.error || "Gagal memproses HD");
      hdResultUrl = data.result;
    } else {
      // ✅ ULTRA HD PAKAI PARAMETER image
      const res = await fetch(`${API_ULTRA_HD}?image=${encodeURIComponent(imageUrl)}`);
      if (!res.ok) throw new Error(`Server Ultra HD error: ${res.status}`);
      
      const data = await res.json();
      console.log("Respon Ultra HD:", data);
      
      if (!data.status || !data.result?.image_upscaled) throw new Error(data.error || "Gagal memproses Ultra HD");
      hdResultUrl = data.result.image_upscaled;
    }

    if (!hdResultUrl) throw new Error("Tidak ada hasil gambar yang diperbaiki");
    
    // Tampilkan Hasil
    setupComparisonSlider(imageUrl, hdResultUrl);

  } catch (err) {
    console.error("Error Lengkap:", err);
    showError("⚠️ " + (err.message || "Terjadi kesalahan tidak diketahui"));
  } finally {
    showLoading(false);
  }
}

// 5. Tampilkan Hasil Perbandingan
function setupComparisonSlider(beforeUrl, afterUrl) {
  imgBefore.src = beforeUrl;
  imgAfter.src = afterUrl;
  downloadBtn.href = afterUrl;
  downloadBtn.target = "_blank";

  imgAfter.onload = () => {
    alignImageSizes();
    resultSection.classList.remove("hidden");
    resultSection.scrollIntoView({ behavior: "smooth" });
  };

  imgAfter.onerror = () => {
    showError("Gagal memuat hasil gambar");
    showLoading(false);
  };
}

function alignImageSizes() {
  const containerWidth = comparisonContainer.offsetWidth;
  imgBefore.style.width = containerWidth + "px";
  imgAfter.style.width = containerWidth + "px";
}

window.addEventListener("resize", alignImageSizes);

// 6. Geser Perbandingan
function moveSlider(x) {
  const rect = comparisonContainer.getBoundingClientRect();
  let position = x - rect.left;
  if (position < 0) position = 0;
  if (position > rect.width) position = rect.width;

  const percentage = (position / rect.width) * 100;
  beforeImageWrapper.style.width = `${percentage}%`;
  sliderHandle.style.left = `${percentage}%`;
}

sliderHandle.addEventListener("mousedown", () => isDragging = true);
window.addEventListener("mouseup", () => isDragging = false);
comparisonContainer.addEventListener("mousemove", (e) => {
  if (isDragging) moveSlider(e.clientX);
});

sliderHandle.addEventListener("touchstart", (e) => {
  isDragging = true;
  e.preventDefault();
});
window.addEventListener("touchend", () => isDragging = false);
comparisonContainer.addEventListener("touchmove", (e) => {
  if (isDragging && e.touches[0]) moveSlider(e.touches[0].clientX);
});

// UI Bantuan
function showLoading(state) {
  loadingState.classList.toggle("hidden", !state);
}
function showError(msg) {
  errorText.innerText = msg;
  errorState.classList.remove("hidden");
}
function hideError() {
  errorState.classList.add("hidden");
}
