/**
 * Bug Tracking System - Core Logic Script
 * Authors: Antigravity AI Pair
 * Features: LocalStorage Sync, Dynamic Filtering, Custom Sorting, SheetJS Integration, JSON/Excel Import-Export, Theme Management.
 */

// Global state variables
let bugs = [];
let bugModalObj = null;
let detailModalObj = null;

// Severity values hierarchy for sorting
const severityWeights = {
  'Critical': 4,
  'High': 3,
  'Medium': 2,
  'Low': 1
};

// Demo data for initial load if localStorage is empty
const demoBugs = [
  {
    id: "BUG-001",
    createdDate: "2026-06-05",
    tester: "Nguyễn Văn A",
    module: "Authentication",
    functionName: "Đăng Nhập",
    severity: "Critical",
    status: "New",
    title: "Ứng dụng crash khi click nút đăng nhập bằng tài khoản Google",
    steps: "1. Truy cập trang Đăng Nhập.\n2. Chọn button 'Đăng nhập bằng Google'.\n3. Trình duyệt xuất hiện popup và load không dừng lại, sau đó tab crash.",
    expectedResult: "Trình duyệt chuyển hướng đăng nhập Google thành công và lưu token.",
    actualResult: "Không load được popup, trình duyệt treo và báo lỗi Out of Memory.",
    notes: "Chỉ phát hiện trên hệ điều hành iOS Safari."
  },
  {
    id: "BUG-002",
    createdDate: "2026-06-07",
    tester: "Trần Thị B",
    module: "Payment",
    functionName: "Thanh Toán MOMO",
    severity: "High",
    status: "In Progress",
    title: "Sai sót số tiền hiển thị tại bước xác nhận thanh toán",
    steps: "1. Thêm sản phẩm 150,000đ vào giỏ.\n2. Apply mã giảm giá 10% (còn 135,000đ).\n3. Chọn thanh toán MoMo và tiến hành checkout.\n4. Tại màn xác nhận, hệ thống hiển thị số tiền là 150,000đ (chưa giảm giá).",
    expectedResult: "Màn hình MoMo hiển thị chính xác số tiền sau giảm giá là 135,000đ.",
    actualResult: "Hiển thị giá gốc 150,000đ mặc dù mã coupon đã được ghi nhận thành công.",
    notes: "Đã kiểm tra API log, param gửi lên MoMo bị sai trường amount."
  },
  {
    id: "BUG-003",
    createdDate: "2026-06-08",
    tester: "Nguyễn Văn A",
    module: "User Profile",
    functionName: "Thay Đổi Avatar",
    severity: "Medium",
    status: "Fixed",
    title: "Không giới hạn kích thước file ảnh upload avatar",
    steps: "1. Đi tới trang Cá Nhân.\n2. Click thay đổi Avatar.\n3. Chọn file ảnh kích thước 15MB.\n4. Ảnh vẫn tải lên bình thường nhưng load rất lâu.",
    expectedResult: "Hệ thống chặn file lớn hơn 2MB và đưa ra cảnh báo.",
    actualResult: "Hệ thống chấp nhận tất cả dung lượng file gây chậm băng thông.",
    notes: "Cần bổ sung validation phía client."
  },
  {
    id: "BUG-004",
    createdDate: "2026-06-09",
    tester: "Lê Hoàng Nam",
    module: "Dashboard",
    functionName: "Báo Cáo Doanh Thu",
    severity: "Low",
    status: "Closed",
    title: "Lệch căn lề biểu đồ thống kê trên giao diện iPad dọc",
    steps: "1. Sử dụng iPad ở chế độ màn hình dọc (Portrait).\n2. Đi tới trang Dashboard.\n3. Nhìn biểu đồ cột doanh thu.",
    expectedResult: "Biểu đồ co giãn responsive căn giữa màn hình.",
    actualResult: "Biểu đồ bị tràn lề bên phải khoảng 15px.",
    notes: "Lỗi giao diện nhỏ, đã fix bằng CSS Flexbox."
  }
];

// Document Lifecycle Init
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Bootstrap Modals
  bugModalObj = new bootstrap.Modal(document.getElementById('bugModal'));
  detailModalObj = new bootstrap.Modal(document.getElementById('detailModal'));

  // Initialize theme
  initTheme();

  // Load data from localStorage
  loadBugsData();

  // Bind all event listeners
  bindEvents();

  // Set default date in bug form
  setDefaultDate();

  // Initial table render & filter setup
  refreshUI();
});

// --- Theme Management ---
function initTheme() {
  const currentTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-bs-theme', currentTheme);
  updateThemeIcon(currentTheme);
}

function toggleTheme() {
  const html = document.documentElement;
  const currentTheme = html.getAttribute('data-bs-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-bs-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('themeToggleIcon');
  if (theme === 'dark') {
    icon.className = 'bi bi-sun-fill text-warning fs-5';
  } else {
    icon.className = 'bi bi-moon-fill fs-5';
  }
}

// --- Data Operations ---
function loadBugsData() {
  const storedBugs = localStorage.getItem('bugs_system');
  if (storedBugs) {
    try {
      bugs = JSON.parse(storedBugs);
    } catch (e) {
      console.error("Lỗi parse dữ liệu bugs từ localStorage, dùng demo data thay thế.", e);
      bugs = [...demoBugs];
      saveBugsData();
    }
  } else {
    // First run, populate demo data
    bugs = [...demoBugs];
    saveBugsData();
  }
}

function saveBugsData() {
  localStorage.setItem('bugs_system', JSON.stringify(bugs));
}

// Generate sequential Bug ID (e.g. BUG-005)
function generateNextBugId() {
  if (bugs.length === 0) return "BUG-001";
  
  // Parse ID numeric values
  const ids = bugs.map(bug => {
    const parts = bug.id.split('-');
    if (parts.length === 2) {
      const num = parseInt(parts[1], 10);
      return isNaN(num) ? 0 : num;
    }
    return 0;
  });

  const maxId = Math.max(...ids, 0);
  return `BUG-${String(maxId + 1).padStart(3, '0')}`;
}

// Set default form date to today
function setDefaultDate() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('bugCreatedDate').value = today;
}

// Populate datalists for auto-suggestions in form
function updateFormSuggestions() {
  const testers = [...new Set(bugs.map(b => b.tester.trim()))].filter(Boolean);
  const modules = [...new Set(bugs.map(b => b.module.trim()))].filter(Boolean);

  const testerList = document.getElementById('testerSuggestions');
  const moduleList = document.getElementById('moduleSuggestions');

  testerList.innerHTML = testers.map(t => `<option value="${t}">`).join('');
  moduleList.innerHTML = modules.map(m => `<option value="${m}">`).join('');
}

// Dynamically generate unique filter choices based on current data
function updateFilterDropdowns() {
  const filterTester = document.getElementById('filterTester');
  const filterModule = document.getElementById('filterModule');

  // Keep track of current selections to restore them
  const selectedTester = filterTester.value;
  const selectedModule = filterModule.value;

  // Extract unique values
  const testers = [...new Set(bugs.map(b => b.tester.trim()))].filter(Boolean).sort();
  const modules = [...new Set(bugs.map(b => b.module.trim()))].filter(Boolean).sort();

  // Populate Tester filter
  filterTester.innerHTML = '<option value="">Tất cả tester</option>' + 
    testers.map(t => `<option value="${t}">${t}</option>`).join('');
  filterTester.value = selectedTester;

  // Populate Module filter
  filterModule.innerHTML = '<option value="">Tất cả module</option>' + 
    modules.map(m => `<option value="${m}">${m}</option>`).join('');
  filterModule.value = selectedModule;
}

// Calculate Dashboard Stats
function updateDashboardStats() {
  const stats = {
    total: bugs.length,
    new: bugs.filter(b => b.status === 'New').length,
    progress: bugs.filter(b => b.status === 'In Progress').length,
    fixed: bugs.filter(b => b.status === 'Fixed' || b.status === 'Retest').length,
    closed: bugs.filter(b => b.status === 'Closed').length
  };

  document.getElementById('statTotalCount').innerText = stats.total;
  document.getElementById('statNewCount').innerText = stats.new;
  document.getElementById('statProgressCount').innerText = stats.progress;
  document.getElementById('statFixedCount').innerText = stats.fixed;
  document.getElementById('statClosedCount').innerText = stats.closed;
}

// --- Render Table ---
function refreshUI() {
  updateDashboardStats();
  updateFilterDropdowns();
  updateFormSuggestions();
  renderBugsTable();
}

function renderBugsTable() {
  const tbody = document.getElementById('bugsTableBody');
  const emptyState = document.getElementById('emptyStateContainer');
  const summaryText = document.getElementById('tableBugsSummary');

  // Retrieve filter values
  const search = document.getElementById('searchKeyword').value.toLowerCase().trim();
  const testerFilter = document.getElementById('filterTester').value;
  const moduleFilter = document.getElementById('filterModule').value;
  const severityFilter = document.getElementById('filterSeverity').value;
  const statusFilter = document.getElementById('filterStatus').value;
  const sortBy = document.getElementById('sortControl').value;

  // Filter the bugs list
  let filteredBugs = bugs.filter(bug => {
    // Search keyword match (ID, Tester, Title/Description, Module, Function)
    const matchesSearch = !search || 
      bug.id.toLowerCase().includes(search) ||
      bug.tester.toLowerCase().includes(search) ||
      bug.title.toLowerCase().includes(search) ||
      bug.module.toLowerCase().includes(search) ||
      bug.functionName.toLowerCase().includes(search);

    const matchesTester = !testerFilter || bug.tester === testerFilter;
    const matchesModule = !moduleFilter || bug.module === moduleFilter;
    const matchesSeverity = !severityFilter || bug.severity === severityFilter;
    
    // Status filter supports "Fixed" counting Retest too if selected via dashboard shortcut
    let matchesStatus = false;
    if (!statusFilter) {
      matchesStatus = true;
    } else if (statusFilter === 'Fixed') {
      matchesStatus = (bug.status === 'Fixed' || bug.status === 'Retest');
    } else {
      matchesStatus = bug.status === statusFilter;
    }

    return matchesSearch && matchesTester && matchesModule && matchesSeverity && matchesStatus;
  });

  // Sort the filtered bugs list
  filteredBugs.sort((a, b) => {
    switch (sortBy) {
      case 'date-asc':
        return new Date(a.createdDate) - new Date(b.createdDate);
      case 'date-desc':
        return new Date(b.createdDate) - new Date(a.createdDate);
      case 'sev-desc':
        return (severityWeights[b.severity] || 0) - (severityWeights[a.severity] || 0);
      case 'sev-asc':
        return (severityWeights[a.severity] || 0) - (severityWeights[b.severity] || 0);
      default:
        return 0;
    }
  });

  // Populate Table Body
  tbody.innerHTML = '';
  
  if (filteredBugs.length === 0) {
    emptyState.classList.remove('d-none');
    summaryText.innerText = `Hiển thị 0 lỗi trong tổng số ${bugs.length} lỗi`;
    return;
  }

  emptyState.classList.add('d-none');
  
  filteredBugs.forEach(bug => {
    const tr = document.createElement('tr');
    
    // Severity Badge Builder
    let sevBadgeClass = 'badge-sev-low';
    if (bug.severity === 'Critical') sevBadgeClass = 'badge-sev-critical';
    else if (bug.severity === 'High') sevBadgeClass = 'badge-sev-high';
    else if (bug.severity === 'Medium') sevBadgeClass = 'badge-sev-medium';
    
    // Status Badge Builder
    let statusBadgeClass = 'badge-status-new';
    let statusIcon = 'bi-plus-circle';
    if (bug.status === 'In Progress') {
      statusBadgeClass = 'badge-status-progress';
      statusIcon = 'bi-gear-wide-connected';
    } else if (bug.status === 'Fixed') {
      statusBadgeClass = 'badge-status-fixed';
      statusIcon = 'bi-check-circle';
    } else if (bug.status === 'Retest') {
      statusBadgeClass = 'badge-status-retest';
      statusIcon = 'bi-arrow-repeat';
    } else if (bug.status === 'Closed') {
      statusBadgeClass = 'badge-status-closed';
      statusIcon = 'bi-archive';
    }

    // Format created date (YYYY-MM-DD to DD/MM/YYYY)
    const formattedDate = formatDateString(bug.createdDate);

    tr.innerHTML = `
      <td><span class="fw-semibold text-primary">${bug.id}</span></td>
      <td><span class="text-muted small">${formattedDate}</span></td>
      <td>
        <div class="fw-semibold text-break" style="max-width: 320px;" title="${bug.title}">${bug.title}</div>
      </td>
      <td><span class="small">${bug.tester}</span></td>
      <td><span class="badge bg-secondary-subtle text-secondary-emphasis rounded">${bug.module}</span></td>
      <td><span class="small text-break" style="max-width: 150px; display:inline-block;">${bug.functionName}</span></td>
      <td><span class="badge-severity ${sevBadgeClass}">${bug.severity}</span></td>
      <td>
        <span class="badge-status ${statusBadgeClass}">
          <i class="bi ${statusIcon}"></i> ${bug.status}
        </span>
      </td>
      <td>
        <div class="d-flex justify-content-center gap-1">
          <button class="btn btn-outline-info btn-sm px-2" onclick="viewBugDetails('${bug.id}')" title="Xem chi tiết">
            <i class="bi bi-eye"></i>
          </button>
          <button class="btn btn-outline-primary btn-sm px-2" onclick="editBug('${bug.id}')" title="Sửa">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn btn-outline-danger btn-sm px-2" onclick="deleteBug('${bug.id}')" title="Xóa">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  summaryText.innerText = `Hiển thị ${filteredBugs.length} lỗi trong tổng số ${bugs.length} lỗi`;
}

// Convert YYYY-MM-DD to DD/MM/YYYY for UI display
function formatDateString(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

// --- Action Functions ---

// Open detailed modal
window.viewBugDetails = function(bugId) {
  const bug = bugs.find(b => b.id === bugId);
  if (!bug) return;

  // Set modal elements
  document.getElementById('detailBugId').innerText = bug.id;
  document.getElementById('detailTitle').innerText = bug.title;
  document.getElementById('detailCreatedDate').innerText = formatDateString(bug.createdDate);
  document.getElementById('detailTester').innerText = bug.tester;
  document.getElementById('detailModule').innerText = bug.module;
  document.getElementById('detailFunction').innerText = bug.functionName;
  document.getElementById('detailSteps').innerText = bug.steps;
  document.getElementById('detailExpected').innerText = bug.expectedResult;
  document.getElementById('detailActual').innerText = bug.actualResult;
  document.getElementById('detailNotes').innerText = bug.notes || 'Không có ghi chú nào.';

  // Badges setup
  const sevBadge = document.getElementById('detailSeverityBadge');
  sevBadge.innerText = bug.severity;
  sevBadge.className = 'badge-severity';
  if (bug.severity === 'Critical') sevBadge.classList.add('badge-sev-critical');
  else if (bug.severity === 'High') sevBadge.classList.add('badge-sev-high');
  else if (bug.severity === 'Medium') sevBadge.classList.add('badge-sev-medium');
  else sevBadge.classList.add('badge-sev-low');

  const statusBadge = document.getElementById('detailStatusBadge');
  statusBadge.innerHTML = '';
  statusBadge.className = 'badge-status';
  let statusIconClass = 'bi-plus-circle';
  if (bug.status === 'New') {
    statusBadge.classList.add('badge-status-new');
    statusIconClass = 'bi-plus-circle';
  } else if (bug.status === 'In Progress') {
    statusBadge.classList.add('badge-status-progress');
    statusIconClass = 'bi-gear-wide-connected';
  } else if (bug.status === 'Fixed') {
    statusBadge.classList.add('badge-status-fixed');
    statusIconClass = 'bi-check-circle';
  } else if (bug.status === 'Retest') {
    statusBadge.classList.add('badge-status-retest');
    statusIconClass = 'bi-arrow-repeat';
  } else if (bug.status === 'Closed') {
    statusBadge.classList.add('badge-status-closed');
    statusIconClass = 'bi-archive';
  }
  statusBadge.innerHTML = `<i class="bi ${statusIconClass}"></i> ${bug.status}`;

  // Configure action buttons inside details modal
  const deleteBtn = document.getElementById('btnDetailDelete');
  deleteBtn.setAttribute('data-id', bug.id);
  
  const editBtn = document.getElementById('btnDetailEdit');
  editBtn.setAttribute('data-id', bug.id);

  detailModalObj.show();
};

// Form Add/Edit Submission
function handleBugFormSubmit(e) {
  e.preventDefault();
  
  const action = document.getElementById('formAction').value;
  const bugId = document.getElementById('bugId').value;
  
  // Extract values
  const createdDate = document.getElementById('bugCreatedDate').value;
  const status = document.getElementById('bugStatus').value;
  const tester = document.getElementById('bugTester').value.trim();
  const module = document.getElementById('bugModule').value.trim();
  const functionName = document.getElementById('bugFunction').value.trim();
  const severity = document.querySelector('input[name="bugSeverity"]:checked').value;
  const title = document.getElementById('bugTitle').value.trim();
  const steps = document.getElementById('bugSteps').value.trim();
  const expectedResult = document.getElementById('bugExpected').value.trim();
  const actualResult = document.getElementById('bugActual').value.trim();
  const notes = document.getElementById('bugNotes').value.trim();

  if (action === 'create') {
    const newBugId = generateNextBugId();
    const newBug = {
      id: newBugId,
      createdDate,
      tester,
      module,
      functionName,
      severity,
      status,
      title,
      steps,
      expectedResult,
      actualResult,
      notes
    };
    bugs.push(newBug);
    alert(`Thêm lỗi thành công: ${newBugId}`);
  } else {
    // Edit mode
    const index = bugs.findIndex(b => b.id === bugId);
    if (index !== -1) {
      bugs[index] = {
        id: bugId,
        createdDate,
        tester,
        module,
        functionName,
        severity,
        status,
        title,
        steps,
        expectedResult,
        actualResult,
        notes
      };
      alert(`Cập nhật lỗi thành công: ${bugId}`);
    }
  }

  saveBugsData();
  bugModalObj.hide();
  refreshUI();
}

// Edit Action
window.editBug = function(bugId) {
  const bug = bugs.find(b => b.id === bugId);
  if (!bug) return;

  // Set action and labels
  document.getElementById('formAction').value = 'update';
  document.getElementById('bugModalLabel').innerText = `Sửa Lỗi: ${bug.id}`;
  document.getElementById('bugId').value = bug.id;
  
  // Fill inputs
  document.getElementById('bugCreatedDate').value = bug.createdDate;
  document.getElementById('bugStatus').value = bug.status;
  document.getElementById('bugTester').value = bug.tester;
  document.getElementById('bugModule').value = bug.module;
  document.getElementById('bugFunction').value = bug.functionName;
  document.getElementById('bugTitle').value = bug.title;
  document.getElementById('bugSteps').value = bug.steps;
  document.getElementById('bugExpected').value = bug.expectedResult;
  document.getElementById('bugActual').value = bug.actualResult;
  document.getElementById('bugNotes').value = bug.notes;

  // Set Severity Checkbox
  const radio = document.querySelector(`input[name="bugSeverity"][value="${bug.severity}"]`);
  if (radio) radio.checked = true;

  // Hide detail modal if open
  detailModalObj.hide();

  // Show Bug Form Modal
  bugModalObj.show();
};

// Delete Action
window.deleteBug = function(bugId) {
  const isConfirmed = confirm(`Bạn có chắc chắn muốn xóa lỗi ${bugId}?`);
  if (!isConfirmed) return;

  bugs = bugs.filter(b => b.id !== bugId);
  saveBugsData();
  
  detailModalObj.hide();
  refreshUI();
};

// --- Import / Export Handling ---

// 1. JSON Export
function exportJSON() {
  if (bugs.length === 0) {
    alert("Không có dữ liệu lỗi để xuất!");
    return;
  }
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(bugs, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `bugs_export_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

// 2. JSON Import
function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const parsedData = JSON.parse(evt.target.result);
      if (Array.isArray(parsedData)) {
        // Simple schema validation
        const isValid = parsedData.every(b => b.id && b.title && b.tester && b.severity && b.status);
        if (!isValid) {
          throw new Error("Cấu trúc file JSON không chính xác. Thiếu các trường bắt buộc.");
        }
        
        // Merge or replace options
        const choice = confirm(`Phát hiện ${parsedData.length} lỗi trong file. Nhấn OK để thêm vào danh sách hiện tại, hoặc Cancel để xóa dữ liệu cũ và thay mới.`);
        
        if (choice) {
          // Add but ensure ID uniqueness
          parsedData.forEach(importedBug => {
            // Check if ID already exists
            if (bugs.some(b => b.id === importedBug.id)) {
              importedBug.id = generateNextBugId();
              bugs.push(importedBug);
            } else {
              bugs.push(importedBug);
            }
          });
        } else {
          bugs = parsedData;
        }

        saveBugsData();
        refreshUI();
        alert("Nhập dữ liệu JSON thành công!");
      } else {
        alert("Dữ liệu trong file JSON phải là một mảng danh sách lỗi.");
      }
    } catch (err) {
      alert("Lỗi khi đọc file JSON: " + err.message);
    }
  };
  reader.readAsText(file);
  // Reset file input value
  e.target.value = '';
}

// 3. Excel Export (via SheetJS)
function exportExcel() {
  if (bugs.length === 0) {
    alert("Không có dữ liệu lỗi để xuất Excel!");
    return;
  }

  // Format headers and mapping for excel
  const formattedData = bugs.map(bug => ({
    "Mã Lỗi": bug.id,
    "Ngày Tạo": bug.createdDate,
    "Người Tester": bug.tester,
    "Module": bug.module,
    "Chức Năng/Form": bug.functionName,
    "Mức Độ Nghiêm Trọng": bug.severity,
    "Trạng Thái": bug.status,
    "Tiêu Đề Lỗi": bug.title,
    "Các Bước Tái Hiện": bug.steps,
    "Kết Quả Mong Muốn": bug.expectedResult,
    "Kết Quả Thực Tế": bug.actualResult,
    "Ghi Chú": bug.notes
  }));

  // Create sheet
  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Danh sach loi");

  // Output file
  XLSX.writeFile(workbook, `bugs_report_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// 4. Excel Import (via SheetJS)
function importExcel(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length === 0) {
        throw new Error("File Excel trống hoặc không đúng cấu trúc.");
      }

      // Check validation & convert headers back
      const importedList = [];
      for (const row of jsonData) {
        // Map excel vietnamese headers back to database schema
        const bug = {
          id: row["Mã Lỗi"] || "",
          createdDate: row["Ngày Tạo"] || new Date().toISOString().split('T')[0],
          tester: row["Người Tester"] || row["Tester"] || "Unknown",
          module: row["Module"] || "Unknown",
          functionName: row["Chức Năng/Form"] || row["Chức Năng"] || "General",
          severity: row["Mức Độ Nghiêm Trọng"] || row["Mức Độ"] || "Medium",
          status: row["Trạng Thái"] || "New",
          title: row["Tiêu Đề Lỗi"] || row["Tiêu Đề"] || "",
          steps: row["Các Bước Tái Hiện"] || "",
          expectedResult: row["Kết Quả Mong Muốn"] || "",
          actualResult: row["Kết Quả Thực Tế"] || "",
          notes: row["Ghi Chú"] || ""
        };

        if (!bug.title) {
          continue; // Skip lines without a title description
        }

        importedList.push(bug);
      }

      if (importedList.length === 0) {
        throw new Error("Không thể trích xuất lỗi hợp lệ từ file Excel. Hãy chắc chắn cột tiêu đề có tên 'Tiêu Đề Lỗi' hoặc 'Tiêu Đề'.");
      }

      const appendChoice = confirm(`Tìm thấy ${importedList.length} lỗi hợp lệ trong file Excel. Nhấn OK để thêm vào danh sách hiện tại, hoặc Cancel để ghi đè thay mới.`);
      
      if (appendChoice) {
        importedList.forEach(bug => {
          if (!bug.id || bugs.some(b => b.id === bug.id)) {
            bug.id = generateNextBugId();
            bugs.push(bug);
          } else {
            bugs.push(bug);
          }
        });
      } else {
        // Ensure all imported bugs have IDs
        importedList.forEach(bug => {
          if (!bug.id) {
            bug.id = generateNextBugId();
          }
        });
        bugs = importedList;
      }

      saveBugsData();
      refreshUI();
      alert("Nhập lỗi từ file Excel thành công!");

    } catch (err) {
      alert("Lỗi khi đọc file Excel: " + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
  e.target.value = '';
}

// --- Event Binding ---
function bindEvents() {
  // Theme Toggle Button
  document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);

  // Reset Filters button
  document.getElementById('btnResetFilters').addEventListener('click', () => {
    document.getElementById('searchKeyword').value = '';
    document.getElementById('filterTester').value = '';
    document.getElementById('filterModule').value = '';
    document.getElementById('filterSeverity').value = '';
    document.getElementById('filterStatus').value = '';
    document.getElementById('sortControl').value = 'date-desc';
    refreshUI();
  });

  // Filter Event Listeners
  document.getElementById('searchKeyword').addEventListener('input', renderBugsTable);
  document.getElementById('filterTester').addEventListener('change', renderBugsTable);
  document.getElementById('filterModule').addEventListener('change', renderBugsTable);
  document.getElementById('filterSeverity').addEventListener('change', renderBugsTable);
  document.getElementById('filterStatus').addEventListener('change', renderBugsTable);
  document.getElementById('sortControl').addEventListener('change', renderBugsTable);

  // Form Reset on Add Modal trigger
  document.getElementById('btnAddNewBug').addEventListener('click', () => {
    document.getElementById('bugForm').reset();
    document.getElementById('formAction').value = 'create';
    document.getElementById('bugModalLabel').innerText = 'Thêm Lỗi Mới';
    document.getElementById('bugId').value = generateNextBugId();
    setDefaultDate();
    
    // Set medium default severity
    document.getElementById('sevMedium').checked = true;
  });

  // Form Submit Handler
  document.getElementById('bugForm').addEventListener('submit', handleBugFormSubmit);

  // Details Modal Action Button bindings
  document.getElementById('btnDetailDelete').addEventListener('click', (e) => {
    const bugId = e.currentTarget.getAttribute('data-id');
    if (bugId) deleteBug(bugId);
  });
  
  document.getElementById('btnDetailEdit').addEventListener('click', (e) => {
    const bugId = e.currentTarget.getAttribute('data-id');
    if (bugId) editBug(bugId);
  });

  // Export Events
  document.getElementById('btnExportJSON').addEventListener('click', exportJSON);
  document.getElementById('btnExportExcel').addEventListener('click', exportExcel);

  // Import Events
  document.getElementById('importJSONFile').addEventListener('change', importJSON);
  document.getElementById('importExcelFile').addEventListener('change', importExcel);

  // Interactive Dashboard Stat Cards
  document.getElementById('cardStatTotal').addEventListener('click', () => {
    document.getElementById('filterStatus').value = '';
    renderBugsTable();
  });
  
  document.getElementById('cardStatNew').addEventListener('click', () => {
    document.getElementById('filterStatus').value = 'New';
    renderBugsTable();
  });

  document.getElementById('cardStatProgress').addEventListener('click', () => {
    document.getElementById('filterStatus').value = 'In Progress';
    renderBugsTable();
  });

  document.getElementById('cardStatFixed').addEventListener('click', () => {
    document.getElementById('filterStatus').value = 'Fixed';
    renderBugsTable();
  });

  document.getElementById('cardStatClosed').addEventListener('click', () => {
    document.getElementById('filterStatus').value = 'Closed';
    renderBugsTable();
  });
}
