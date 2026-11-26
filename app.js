"use strict";

const STORAGE_KEY = "tapak_project_data_v1";
const RUBRIC_LEVELS = [
  { value: 0, label: "0 — Belum Dinilai" },
  { value: 1, label: "1 — Kurang (25%)" },
  { value: 2, label: "2 — Cukup (50%)" },
  { value: 3, label: "3 — Baik (75%)" },
  { value: 4, label: "4 — Sangat Baik (100%)" }
];

const SAMPLE_PROJECTS = [
  {
    id: "proj-1732600000001",
    studentName: "Kelompok 1 — Nurul, Fadli, Rahma",
    courseClass: "PGSD-A / Evaluasi Pembelajaran",
    projectTitle: "Pengembangan Rubrik Asesmen Autentik Keterampilan Berbicara SD",
    deadline: "2026-12-15",
    evidenceUrl: "https://drive.google.com/drive/folders/contoh-bukti-kelompok-1",
    lecturerNote: "Kisi-kisi sudah sesuai, lanjutkan uji coba terbatas di kelas.",
    milestones: [
      { text: "1. Perencanaan & Proposal Proyek", done: true, weight: 20, rubricLevel: 4 },
      { text: "2. Perancangan Produk / Instrumen", done: true, weight: 30, rubricLevel: 3 },
      { text: "3. Uji Coba / Implementasi Lapangan", done: false, weight: 25, rubricLevel: 0 },
      { text: "4. Evaluasi & Revisi", done: false, weight: 15, rubricLevel: 0 },
      { text: "5. Laporan Akhir & Presentasi", done: false, weight: 10, rubricLevel: 0 }
    ]
  }
];

const elements = {
  projectGrid: document.getElementById("project-grid"),
  emptyState: document.getElementById("empty-state"),
  search: document.getElementById("search-input"),
  courseFilter: document.getElementById("course-filter"),
  statusFilter: document.getElementById("status-filter"),
  dialog: document.getElementById("project-dialog"),
  form: document.getElementById("project-form"),
  dialogTitle: document.getElementById("dialog-title"),
  milestoneEditor: document.getElementById("milestone-editor"),
  formError: document.getElementById("form-error"),
  toast: document.getElementById("toast"),
  restoreInput: document.getElementById("restore-input")
};

let projects = [];
let editingProjectId = null;
let toastTimer = 0;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeEvidenceUrl(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  const markdownUrl = trimmed.match(/^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i);
  return markdownUrl ? markdownUrl[1] : trimmed;
}

function normalizeMilestones(milestones) {
  if (!Array.isArray(milestones)) return [];
  const source = milestones.map((milestone) => {
    if (typeof milestone === "string") {
      return { text: milestone, done: false, weight: null, rubricLevel: null };
    }
    const item = isRecord(milestone) ? milestone : {};
    return {
      ...item,
      text: typeof item.text === "string" ? item.text : "",
      done: item.done === true,
      weight: Number.isFinite(Number(item.weight)) && item.weight !== "" && item.weight !== null
        ? Number(item.weight)
        : null,
      rubricLevel: Number.isInteger(Number(item.rubricLevel)) && item.rubricLevel !== "" && item.rubricLevel !== null
        ? Number(item.rubricLevel)
        : null
    };
  });
  if (source.length === 0) return [];

  const allWeightsPresent = source.every((item) => item.weight !== null && item.weight >= 0);
  const suppliedTotal = source.reduce((sum, item) => sum + (item.weight || 0), 0);
  const equalWeights = !allWeightsPresent || suppliedTotal <= 0;
  let assignedTotal = 0;

  return source.map((item, index) => {
    const weight = equalWeights
      ? (index === source.length - 1 ? 100 - assignedTotal : Number((100 / source.length).toFixed(2)))
      : (index === source.length - 1
        ? 100 - assignedTotal
        : Number(((item.weight / suppliedTotal) * 100).toFixed(2)));
    assignedTotal += weight;
    const rubricLevel = item.rubricLevel !== null && item.rubricLevel >= 0 && item.rubricLevel <= 4
      ? item.rubricLevel
      : (item.done ? 4 : 0);
    return { ...item, weight, rubricLevel };
  });
}

function normalizeProject(project, index) {
  const item = isRecord(project) ? project : {};
  return {
    ...item,
    id: typeof item.id === "string" && item.id.trim() ? item.id : createProjectId(index),
    studentName: typeof item.studentName === "string" ? item.studentName : "",
    courseClass: typeof item.courseClass === "string" ? item.courseClass : "",
    projectTitle: typeof item.projectTitle === "string" ? item.projectTitle : "",
    deadline: typeof item.deadline === "string" ? item.deadline : "",
    evidenceUrl: normalizeEvidenceUrl(item.evidenceUrl),
    lecturerNote: typeof item.lecturerNote === "string" ? item.lecturerNote : "",
    milestones: normalizeMilestones(item.milestones)
  };
}

function normalizeProjects(data) {
  if (!Array.isArray(data)) {
    throw new Error("Berkas harus berisi daftar proyek berbentuk array.");
  }
  return data.map(normalizeProject);
}

function createProjectId(index) {
  return `proj-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`;
}

function showToast(message, isError) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle("is-error", Boolean(isError));
  elements.toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 3600);
}

function loadFromStorage() {
  let stored;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    projects = normalizeProjects(SAMPLE_PROJECTS);
    showToast(`Penyimpanan lokal tidak dapat dibaca: ${error.message}`, true);
    render();
    return;
  }

  if (stored === null) {
    projects = normalizeProjects(SAMPLE_PROJECTS);
    saveToStorage();
    render();
    return;
  }

  try {
    const parsed = JSON.parse(stored);
    projects = normalizeProjects(parsed);
    if (JSON.stringify(projects) !== JSON.stringify(parsed)) saveToStorage();
  } catch (error) {
    projects = normalizeProjects(SAMPLE_PROJECTS);
    showToast(`Data tersimpan tidak dapat dibaca. Cadangkan atau pulihkan data sebelum menyimpan: ${error.message}`, true);
  }
  render();
}

function saveToStorage() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    return true;
  } catch (error) {
    showToast(`Perubahan tidak dapat disimpan di penyimpanan lokal: ${error.message}`, true);
    return false;
  }
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createIcon(className) {
  const icon = document.createElement("i");
  icon.className = className;
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function calculateProgress(project) {
  const stages = project.milestones;
  if (stages.length === 0) return 0;
  return Math.round(stages.reduce((sum, stage) => sum + (stage.done ? stage.weight : 0), 0));
}

function calculateRubricScore(project) {
  if (project.milestones.length === 0) return 0;
  return Math.round(project.milestones.reduce((sum, stage) => {
    return sum + (stage.done ? stage.weight * stage.rubricLevel / 4 : 0);
  }, 0));
}

function getRubricPredicate(score) {
  if (score >= 86) return "Sangat Baik";
  if (score >= 76) return "Baik";
  if (score >= 61) return "Cukup";
  return "Perlu Bimbingan";
}

function isOverdue(project) {
  if (!project.deadline || calculateProgress(project) >= 100) return false;
  const deadline = new Date(`${project.deadline}T23:59:59`);
  return !Number.isNaN(deadline.getTime()) && deadline < new Date();
}

function needsSupport(project) {
  return getRubricPredicate(calculateRubricScore(project)) === "Perlu Bimbingan" || isOverdue(project);
}

function formatDate(value) {
  if (!value) return "Belum ditentukan";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function safeHttpUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if ((url.protocol !== "http:" && url.protocol !== "https:") || !url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function createBadge(text, className) {
  const badge = createElement("span", `inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${className}`, text);
  return badge;
}

function createActionButton(label, iconClass, action, projectId, danger) {
  const button = createElement("button", danger ? "icon-button text-rose-600 hover:bg-rose-50 hover:text-rose-700" : "icon-button");
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.title = label;
  button.dataset.projectAction = action;
  button.dataset.projectId = projectId;
  button.append(createIcon(iconClass));
  return button;
}

function createMilestoneCardRow(project, milestone, index) {
  const row = createElement("li", "flex items-start gap-2.5 py-2");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = milestone.done;
  checkbox.className = "mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500";
  checkbox.setAttribute("aria-label", `Tandai tahap ${milestone.text || index + 1} selesai`);
  checkbox.dataset.stageDone = "true";
  checkbox.dataset.projectId = project.id;
  checkbox.dataset.stageIndex = String(index);

  const detail = createElement("div", "min-w-0 flex-1");
  const title = createElement("p", milestone.done ? "break-words text-sm text-slate-400 line-through" : "break-words text-sm font-medium text-slate-700", milestone.text || `Tahap ${index + 1}`);
  const meta = createElement("div", "mt-1 flex flex-wrap items-center gap-x-2 gap-y-1");
  meta.append(createElement("span", "text-xs text-slate-500", `Bobot ${formatNumber(milestone.weight)}%`));
  const levelSelect = createElement("select", "stage-level-select");
  levelSelect.setAttribute("aria-label", `Level rubrik tahap ${milestone.text || index + 1}`);
  levelSelect.dataset.stageRubric = "true";
  levelSelect.dataset.projectId = project.id;
  levelSelect.dataset.stageIndex = String(index);
  RUBRIC_LEVELS.forEach((level) => {
    const option = new Option(level.label, String(level.value));
    option.selected = milestone.rubricLevel === level.value;
    levelSelect.add(option);
  });
  meta.append(levelSelect);
  detail.append(title, meta);
  row.append(checkbox, detail);
  return row;
}

function formatNumber(value) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
}

function createProjectCard(project) {
  const card = createElement("article", "project-card");
  card.dataset.projectId = project.id;

  const header = createElement("div", "flex items-start justify-between gap-3 px-5 pb-3 pt-5");
  const heading = createElement("div", "min-w-0");
  const group = createElement("p", "mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-600", project.studentName || "Kelompok belum diberi nama");
  const title = createElement("h2", "break-words text-base font-bold leading-snug text-slate-900", project.projectTitle || "Proyek tanpa judul");
  const course = createElement("p", "mt-1.5 break-words text-sm text-slate-500", project.courseClass || "Kelas/mata kuliah belum diisi");
  heading.append(group, title, course);

  const actions = createElement("div", "flex shrink-0 items-center");
  actions.append(
    createActionButton("Ubah proyek", "fa-solid fa-pen-to-square", "edit", project.id, false),
    createActionButton("Hapus proyek", "fa-solid fa-trash", "delete", project.id, true)
  );
  header.append(heading, actions);

  const progress = calculateProgress(project);
  const rubricScore = calculateRubricScore(project);
  const predicate = getRubricPredicate(rubricScore);
  const summary = createElement("div", "px-5 pb-4");
  const badges = createElement("div", "mb-4 flex flex-wrap items-center gap-2");
  badges.append(createBadge(`${progress}% progres`, progress === 100 ? "bg-emerald-50 text-emerald-700" : "bg-indigo-50 text-indigo-700"));
  badges.append(createBadge(`Rubrik: ${predicate}`, predicate === "Perlu Bimbingan" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700"));
  if (isOverdue(project)) badges.append(createBadge("Tenggat terlewati", "bg-rose-50 text-rose-700"));
  const progressTrack = createElement("div", "progress-track");
  const progressFill = createElement("div", "progress-fill");
  progressFill.style.width = `${progress}%`;
  progressTrack.append(progressFill);
  const progressLabel = createElement("div", "mt-1.5 flex justify-between text-xs text-slate-500");
  progressLabel.append(createElement("span", "", "Capaian tahapan"), createElement("span", "", `${progress}%`));
  summary.append(badges, progressTrack, progressLabel);

  const metrics = createElement("div", "grid grid-cols-2 gap-3 border-y border-slate-100 bg-slate-50/70 px-5 py-3");
  const scoreMetric = createElement("div");
  scoreMetric.append(
    createElement("p", "text-xs text-slate-500", "Skor Rubrik Otomatis"),
    createElement("p", "mt-0.5 text-lg font-bold text-slate-900", `${rubricScore}/100`)
  );
  const deadlineMetric = createElement("div");
  deadlineMetric.append(
    createElement("p", "text-xs text-slate-500", "Tenggat waktu"),
    createElement("p", "mt-1 text-sm font-semibold text-slate-700", formatDate(project.deadline))
  );
  metrics.append(scoreMetric, deadlineMetric);

  const stageSection = createElement("div", "px-5 py-3");
  const stageHeader = createElement("div", "mb-1 flex items-center justify-between");
  stageHeader.append(
    createElement("h3", "text-xs font-semibold uppercase tracking-wide text-slate-500", "Daftar tahapan"),
    createElement("span", "text-xs text-slate-400", `${project.milestones.filter((stage) => stage.done).length}/${project.milestones.length} selesai`)
  );
  const stageList = createElement("ul", "divide-y divide-slate-100");
  project.milestones.forEach((stage, index) => stageList.append(createMilestoneCardRow(project, stage, index)));
  if (project.milestones.length === 0) {
    stageList.append(createElement("li", "py-3 text-sm text-slate-500", "Belum ada tahapan. Ubah proyek untuk menambahkannya."));
  }
  stageSection.append(stageHeader, stageList);

  const footer = createElement("div", "space-y-3 border-t border-slate-100 px-5 py-4");
  const evidenceRow = createElement("div", "flex flex-wrap items-center justify-between gap-2");
  evidenceRow.append(createElement("span", "text-sm font-medium text-slate-600", "Bukti kerja"));
  const evidenceUrl = safeHttpUrl(project.evidenceUrl);
  if (evidenceUrl) {
    const link = createElement("a", "inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800");
    link.href = evidenceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(createIcon("fa-solid fa-arrow-up-right-from-square"), document.createTextNode("Buka Bukti Kerja"));
    evidenceRow.append(link);
  } else {
    evidenceRow.append(createElement("span", "text-sm text-slate-400", project.evidenceUrl ? "Tautan bukti kerja tidak valid" : "Belum ada tautan bukti kerja"));
  }

  const note = createElement("div", "rounded-lg bg-slate-50 px-3 py-2.5");
  note.append(createElement("p", "mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500", "Catatan dosen"));
  note.append(createElement("p", "whitespace-pre-wrap break-words text-sm leading-5 text-slate-700", project.lecturerNote || "Belum ada catatan."));
  footer.append(evidenceRow, note);

  card.append(header, summary, metrics, stageSection, footer);
  return card;
}

function updateStatistics() {
  const count = projects.length;
  const average = count === 0
    ? 0
    : Math.round(projects.reduce((sum, project) => sum + calculateProgress(project), 0) / count);
  document.getElementById("stat-total").textContent = String(count);
  document.getElementById("stat-average").textContent = `${average}%`;
  document.getElementById("stat-complete").textContent = String(projects.filter((project) => calculateProgress(project) >= 100).length);
  document.getElementById("stat-support").textContent = String(projects.filter(needsSupport).length);
}

function updateCourseOptions() {
  const selected = elements.courseFilter.value;
  const courses = [...new Set(projects.map((project) => project.courseClass.trim()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right, "id"));
  elements.courseFilter.replaceChildren(new Option("Semua Kelas/Mata Kuliah", ""));
  courses.forEach((course) => elements.courseFilter.add(new Option(course, course)));
  if (courses.includes(selected)) elements.courseFilter.value = selected;
}

function getFilteredProjects() {
  const query = elements.search.value.trim().toLocaleLowerCase("id");
  const course = elements.courseFilter.value;
  const status = elements.statusFilter.value;
  return projects.filter((project) => {
    const matchesQuery = !query || [project.projectTitle, project.studentName, project.courseClass]
      .some((value) => value.toLocaleLowerCase("id").includes(query));
    const matchesCourse = !course || project.courseClass.trim() === course;
    const progress = calculateProgress(project);
    const matchesStatus = status === "all"
      || (status === "complete" && progress >= 100)
      || (status === "active" && progress < 100 && !needsSupport(project))
      || (status === "support" && needsSupport(project));
    return matchesQuery && matchesCourse && matchesStatus;
  });
}

function render() {
  updateStatistics();
  updateCourseOptions();
  const visibleProjects = getFilteredProjects();
  elements.projectGrid.replaceChildren(...visibleProjects.map(createProjectCard));
  elements.emptyState.classList.toggle("hidden", visibleProjects.length !== 0);
}

function createLabeledField(labelText, control, className) {
  const label = createElement("label", `milestone-field ${className || ""}`);
  label.append(createElement("span", "", labelText), control);
  return label;
}

function createMilestoneEditorRow(milestone) {
  const row = createElement("div", "milestone-editor-row");
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.maxLength = 180;
  nameInput.required = true;
  nameInput.className = "milestone-input";
  nameInput.value = milestone.text;
  nameInput.dataset.milestoneField = "text";
  nameInput.setAttribute("aria-label", "Nama tahapan");

  const weightInput = document.createElement("input");
  weightInput.type = "number";
  weightInput.min = "0";
  weightInput.max = "100";
  weightInput.step = "0.01";
  weightInput.className = "milestone-input";
  weightInput.value = milestone.weight === null || milestone.weight === undefined ? "" : String(milestone.weight);
  weightInput.dataset.milestoneField = "weight";
  weightInput.setAttribute("aria-label", "Bobot tahapan");

  const levelSelect = document.createElement("select");
  levelSelect.className = "milestone-input";
  levelSelect.dataset.milestoneField = "rubricLevel";
  levelSelect.setAttribute("aria-label", "Level rubrik");
  RUBRIC_LEVELS.forEach((level) => {
    const option = new Option(level.label, String(level.value));
    option.selected = Number(milestone.rubricLevel) === level.value;
    levelSelect.add(option);
  });

  const doneLabel = createElement("label", "milestone-check");
  const doneInput = document.createElement("input");
  doneInput.type = "checkbox";
  doneInput.checked = milestone.done === true;
  doneInput.className = "h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500";
  doneInput.dataset.milestoneField = "done";
  doneInput.setAttribute("aria-label", "Tahap selesai");
  doneLabel.append(doneInput, document.createTextNode("Selesai"));

  const removeButton = createElement("button", "icon-button milestone-remove text-rose-600 hover:bg-rose-50");
  removeButton.type = "button";
  removeButton.dataset.removeMilestone = "true";
  removeButton.setAttribute("aria-label", "Hapus tahapan");
  removeButton.title = "Hapus tahapan";
  removeButton.append(createIcon("fa-solid fa-trash"));

  row.append(
    createLabeledField("Nama tahapan", nameInput),
    createLabeledField("Bobot (%)", weightInput),
    createLabeledField("Level rubrik", levelSelect, "milestone-level-field"),
    doneLabel,
    removeButton
  );
  return row;
}

function renderMilestoneEditor(milestones) {
  elements.milestoneEditor.replaceChildren(...milestones.map(createMilestoneEditorRow));
}

function openProjectDialog(project) {
  elements.form.reset();
  elements.formError.textContent = "";
  elements.formError.classList.add("hidden");
  editingProjectId = project ? project.id : null;
  elements.dialogTitle.textContent = project ? "Ubah Proyek" : "Tambah Proyek";
  document.getElementById("project-title").value = project ? project.projectTitle : "";
  document.getElementById("student-name").value = project ? project.studentName : "";
  document.getElementById("course-class").value = project ? project.courseClass : "";
  document.getElementById("project-deadline").value = project ? project.deadline : "";
  document.getElementById("evidence-url").value = project ? project.evidenceUrl : "";
  document.getElementById("lecturer-note").value = project ? project.lecturerNote : "";
  renderMilestoneEditor(project ? project.milestones : normalizeMilestones([
    { text: "Perencanaan & Proposal Proyek", done: false },
    { text: "Perancangan Produk / Instrumen", done: false },
    { text: "Uji Coba / Implementasi Lapangan", done: false },
    { text: "Evaluasi & Revisi", done: false },
    { text: "Laporan Akhir & Presentasi", done: false }
  ]));
  elements.dialog.showModal();
  document.getElementById("project-title").focus();
}

function collectMilestones() {
  const rows = [...elements.milestoneEditor.querySelectorAll(".milestone-editor-row")];
  return rows.map((row) => {
    const getField = (field) => row.querySelector(`[data-milestone-field="${field}"]`);
    const weightValue = getField("weight").value.trim();
    return {
      text: getField("text").value.trim(),
      done: getField("done").checked,
      weight: weightValue === "" ? null : Number(weightValue),
      rubricLevel: Number(getField("rubricLevel").value)
    };
  });
}

function validateProjectInput(values, milestones) {
  if (!values.projectTitle.trim() || !values.studentName.trim() || !values.courseClass.trim()) {
    return "Lengkapi nama proyek, nama kelompok/mahasiswa, dan kelas/mata kuliah.";
  }
  if (milestones.some((milestone) => !milestone.text)) return "Setiap tahapan harus memiliki nama.";
  if (milestones.some((milestone) => milestone.weight !== null && (!Number.isFinite(milestone.weight) || milestone.weight < 0 || milestone.weight > 100))) {
    return "Bobot setiap tahapan harus berupa angka antara 0 dan 100.";
  }
  if (milestones.length > 0 && milestones.every((milestone) => milestone.weight !== null) && milestones.reduce((sum, milestone) => sum + milestone.weight, 0) <= 0) {
    return "Jumlah bobot tahapan harus lebih dari 0.";
  }
  const evidenceUrl = values.evidenceUrl.trim();
  if (evidenceUrl && !safeHttpUrl(normalizeEvidenceUrl(evidenceUrl))) {
    return "Tautan bukti kerja harus menggunakan alamat http:// atau https:// yang valid.";
  }
  return "";
}

function submitProject(event) {
  event.preventDefault();
  const formData = new FormData(elements.form);
  const values = {
    projectTitle: String(formData.get("projectTitle") || "").trim(),
    studentName: String(formData.get("studentName") || "").trim(),
    courseClass: String(formData.get("courseClass") || "").trim(),
    deadline: String(formData.get("deadline") || ""),
    evidenceUrl: normalizeEvidenceUrl(String(formData.get("evidenceUrl") || "")),
    lecturerNote: String(formData.get("lecturerNote") || "").trim()
  };
  const rawMilestones = collectMilestones();
  const validationError = validateProjectInput(values, rawMilestones);
  if (validationError) {
    elements.formError.textContent = validationError;
    elements.formError.classList.remove("hidden");
    return;
  }
  const existing = editingProjectId ? projects.find((project) => project.id === editingProjectId) : null;
  const updated = normalizeProject({
    ...(existing || {}),
    ...values,
    id: existing ? existing.id : createProjectId(projects.length),
    milestones: rawMilestones
  }, projects.length);

  if (existing) {
    projects = projects.map((project) => project.id === editingProjectId ? updated : project);
  } else {
    projects = [updated, ...projects];
  }
  saveToStorage();
  elements.dialog.close();
  render();
  showToast(existing ? "Perubahan proyek berhasil disimpan." : "Proyek baru berhasil ditambahkan.", false);
}

function handleGridChange(event) {
  const control = event.target.closest("[data-stage-done], [data-stage-rubric]");
  if (!control) return;
  const project = projects.find((item) => item.id === control.dataset.projectId);
  const stage = project && project.milestones[Number(control.dataset.stageIndex)];
  if (!stage) return;
  const isRubricChange = control.hasAttribute("data-stage-rubric");
  if (isRubricChange) {
    stage.rubricLevel = Number(control.value);
  } else {
    stage.done = control.checked;
  }
  saveToStorage();
  render();
  showToast(isRubricChange ? "Level rubrik, skor, dan predikat diperbarui." : "Status tahap dan capaian proyek diperbarui.", false);
}

function handleGridClick(event) {
  const button = event.target.closest("[data-project-action]");
  if (!button) return;
  const project = projects.find((item) => item.id === button.dataset.projectId);
  if (!project) return;
  if (button.dataset.projectAction === "edit") {
    openProjectDialog(project);
    return;
  }
  if (button.dataset.projectAction === "delete" && window.confirm(`Hapus proyek "${project.projectTitle}"? Tindakan ini tidak dapat dibatalkan.`)) {
    projects = projects.filter((item) => item.id !== project.id);
    saveToStorage();
    render();
    showToast("Proyek berhasil dihapus.", false);
  }
}

function csvSafeCell(value) {
  let text = String(value ?? "");
  if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV() {
  const maxMilestones = projects.reduce((max, project) => Math.max(max, project.milestones.length), 0);
  const headers = [
    "Nama Kelompok/Mahasiswa",
    "Kelas/Mata Kuliah",
    "Nama Proyek",
    "Tenggat Waktu",
    "Progres (%)",
    "Skor Rubrik",
    "Predikat Rubrik",
    "Tautan Bukti Kerja",
    "Catatan Dosen"
  ];
  for (let index = 0; index < maxMilestones; index += 1) {
    headers.push(`Tahap ${index + 1}`, `Status Tahap ${index + 1}`, `Bobot Tahap ${index + 1}`, `Level Rubrik Tahap ${index + 1}`);
  }
  const rows = projects.map((project) => {
    const row = [
      project.studentName,
      project.courseClass,
      project.projectTitle,
      project.deadline,
      calculateProgress(project),
      calculateRubricScore(project),
      getRubricPredicate(calculateRubricScore(project)),
      project.evidenceUrl,
      project.lecturerNote
    ];
    for (let index = 0; index < maxMilestones; index += 1) {
      const stage = project.milestones[index];
      row.push(stage ? stage.text : "", stage ? (stage.done ? "Selesai" : "Belum Selesai") : "", stage ? stage.weight : "", stage ? stage.rubricLevel : "");
    }
    return row.map(csvSafeCell).join(",");
  });
  const csv = `\uFEFF${[headers.map(csvSafeCell).join(","), ...rows].join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, "tapak-project-rekap.csv");
  showToast("Rekap CSV berhasil diekspor.", false);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function backupJSON() {
  const blob = new Blob([JSON.stringify(projects, null, 2)], { type: "application/json;charset=utf-8" });
  downloadBlob(blob, "tapak-project-cadangan.json");
  showToast("Cadangan JSON berhasil diunduh.", false);
}

async function restoreJSON(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const restored = normalizeProjects(parsed);
    if (!window.confirm(`Pulihkan ${restored.length} proyek? Data yang ada saat ini akan diganti.`)) return;
    projects = restored;
    saveToStorage();
    render();
    showToast("Data proyek berhasil dipulihkan.", false);
  } catch (error) {
    showToast(`Berkas cadangan tidak dapat dipulihkan: ${error.message}`, true);
  } finally {
    elements.restoreInput.value = "";
  }
}

function bindEvents() {
  document.getElementById("add-project-button").addEventListener("click", () => openProjectDialog(null));
  document.getElementById("close-dialog-button").addEventListener("click", () => elements.dialog.close());
  document.getElementById("cancel-dialog-button").addEventListener("click", () => elements.dialog.close());
  document.getElementById("add-milestone-button").addEventListener("click", () => {
    elements.milestoneEditor.append(createMilestoneEditorRow({ text: "", done: false, weight: null, rubricLevel: 0 }));
  });
  elements.milestoneEditor.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove-milestone]");
    if (removeButton) removeButton.closest(".milestone-editor-row").remove();
  });
  elements.form.addEventListener("submit", submitProject);
  elements.projectGrid.addEventListener("change", handleGridChange);
  elements.projectGrid.addEventListener("click", handleGridClick);
  elements.search.addEventListener("input", render);
  elements.courseFilter.addEventListener("change", render);
  elements.statusFilter.addEventListener("change", render);
  document.getElementById("csv-button").addEventListener("click", exportCSV);
  document.getElementById("backup-button").addEventListener("click", backupJSON);
  document.getElementById("restore-button").addEventListener("click", () => elements.restoreInput.click());
  elements.restoreInput.addEventListener("change", (event) => restoreJSON(event.target.files[0]));
}

bindEvents();
loadFromStorage();
