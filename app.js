/* BCMS Employee Evaluation System */

const AUTH = {
  username: 'MISSYU',
  password: 'HR_ER_MISSYU_VILLAR'
};

const KPI_INDICATORS = [
  { key: 'attendance', label: 'Attendance', measurement: 'DTR; unauthorized absences', weight: 20 },
  { key: 'punctuality', label: 'Punctuality', measurement: 'Tardiness/Undertime records', weight: 10 },
  { key: 'productivity', label: 'Productivity', measurement: 'Completed tasks vs assigned target', weight: 20 },
  { key: 'quality', label: 'Quality of Work', measurement: 'Errors, rework, audit findings, client complaints', weight: 20 },
  { key: 'compliance', label: 'Policy Compliance', measurement: 'NTEs, IRs, safety/uniform/SOP compliance', weight: 15 },
  { key: 'customerService', label: 'Customer Service', measurement: 'Verified commendations vs complaints', weight: 10 },
  { key: 'training', label: 'Training Compliance', measurement: 'Mandatory training & document completion', weight: 5 }
];

const RATING_LABELS = {
  5: 'Outstanding',
  4: 'Above Expectations',
  3: 'Meets Expectations',
  2: 'Needs Improvement',
  1: 'Unsatisfactory'
};

let employees = [];
let currentEmployeeId = null;
let lineChart = null;
let pieChart = null;

/* ===== STORAGE ===== */
function loadEmployees() {
  const data = localStorage.getItem('bcms_employees');
  employees = data ? JSON.parse(data) : getSampleEmployees();
  saveEmployees();
}

function saveEmployees() {
  localStorage.setItem('bcms_employees', JSON.stringify(employees));
}

function getSampleEmployees() {
  return [
    {}
      
  ];
}

/* ===== KPI CALCULATIONS ===== */
function calcIndicatorScore(rating, weight) {
  return (rating / 5) * weight;
}

function calcTotalKPI(ratings) {
  return KPI_INDICATORS.reduce((sum, ind) => {
    const rating = ratings[ind.key] || 0;
    return sum + calcIndicatorScore(rating, ind.weight);
  }, 0);
}

function getKPILabel(score) {
  if (score >= 95) return { text: 'Outstanding', class: 'kpi-excellent' };
  if (score >= 90) return { text: 'Above Expectations', class: 'kpi-good' };
  if (score >= 80) return { text: 'Meets Expectations', class: 'kpi-average' };
  return { text: 'Needs Improvement', class: 'kpi-poor' };
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

function getEmployeeById(id) {
  return employees.find(e => e.id === id);
}

function getLatestEvaluation(employee) {
  if (!employee.evaluations || employee.evaluations.length === 0) return null;
  return employee.evaluations[employee.evaluations.length - 1];
}

/* ===== VIEW MANAGEMENT ===== */
function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => {
    v.classList.add('hidden');
    v.classList.remove('active');
  });
  const view = document.getElementById(viewId);
  view.classList.remove('hidden');
  view.classList.add('active');
}

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');

  document.querySelectorAll('.nav-link[data-page]').forEach(link => {
    link.classList.toggle('active', link.dataset.page === pageId.replace('-page', ''));
  });
}

/* ===== LOGIN ===== */
function initLogin() {
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('login-error');

    if (username === AUTH.username && password === AUTH.password) {
      sessionStorage.setItem('bcms_logged_in', 'true');
      errorEl.classList.add('hidden');
      showView('app-view');
      renderDashboard();
    } else {
      errorEl.classList.remove('hidden');
    }
  });
}

function checkSession() {
  if (sessionStorage.getItem('bcms_logged_in') === 'true') {
    showView('app-view');
    renderDashboard();
  }
}

function logout() {
  sessionStorage.removeItem('bcms_logged_in');
  showView('login-view');
  document.getElementById('login-form').reset();
  document.getElementById('login-error').classList.add('hidden');
}

/* ===== DASHBOARD ===== */
function renderDashboard() {
  renderStats();
  renderEmployeeTable();
  document.getElementById('notif-badge').textContent = employees.filter(e => !e.evaluations || e.evaluations.length === 0).length;
}

function renderStats() {
  const total = employees.length;
  const pending = employees.filter(e => !e.evaluations || e.evaluations.length === 0).length;
  const evaluated = total - pending;

  let totalKPI = 0;
  let kpiCount = 0;
  employees.forEach(emp => {
    const latest = getLatestEvaluation(emp);
    if (latest) {
      totalKPI += calcTotalKPI(latest.ratings);
      kpiCount++;
    }
  });
  const avgKPI = kpiCount > 0 ? (totalKPI / kpiCount).toFixed(1) : '0.0';

  const totalEvals = employees.reduce((sum, e) => sum + (e.evaluations ? e.evaluations.length : 0), 0);

  document.getElementById('stats-row').innerHTML = `
    <div class="stat-card"><div class="stat-number">${total}</div><div class="stat-label">Total Employees</div></div>
    <div class="stat-card"><div class="stat-number">${pending}</div><div class="stat-label">Pending Evaluations</div></div>
    <div class="stat-card"><div class="stat-number">${avgKPI}%</div><div class="stat-label">Average KPI Score</div></div>
    <div class="stat-card"><div class="stat-number">${totalEvals}</div><div class="stat-label">Total Evaluations</div></div>
  `;
}

function getFilteredEmployees() {
  const position = document.getElementById('filter-position').value.toLowerCase();
  const department = document.getElementById('filter-department').value.toLowerCase();
  const supervisor = document.getElementById('filter-supervisor').value.toLowerCase();
  const search = document.getElementById('search-employee').value.toLowerCase();

  return employees.filter(emp => {
    if (position && !emp.position.toLowerCase().includes(position)) return false;
    if (department && !emp.department.toLowerCase().includes(department)) return false;
    if (supervisor && !emp.supervisor.toLowerCase().includes(supervisor)) return false;
    if (search && !emp.name.toLowerCase().includes(search) && !emp.id.toLowerCase().includes(search)) return false;
    return true;
  });
}

function renderEmployeeTable() {
  const filtered = getFilteredEmployees();
  const tbody = document.getElementById('employee-table-body');
  document.getElementById('employee-count').textContent = filtered.length;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:30px;color:#999;">No employees found.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(emp => {
    const latest = getLatestEvaluation(emp);
    const kpi = latest ? calcTotalKPI(latest.ratings) : null;
    const kpiDisplay = kpi !== null
      ? `<span class="kpi-badge ${getKPILabel(kpi).class}">${kpi.toFixed(1)}%</span>`
      : '<span style="color:#999;">Not evaluated</span>';

    return `
      <tr>
        <td>${emp.id}</td>
        <td><a class="emp-link" data-action="results" data-id="${emp.id}">${emp.name}</a></td>
        <td>${emp.position}</td>
        <td>${emp.department}</td>
        <td>${emp.supervisor}</td>
        <td>${latest ? formatDate(latest.date) : '—'}</td>
        <td>${kpiDisplay}</td>
        <td>
          <button class="btn-evaluate" data-action="evaluate" data-id="${emp.id}">Evaluate</button>
          ${latest ? `<button class="btn-evaluate" style="background:#27ae60;margin-left:4px;" data-action="results" data-id="${emp.id}">View Results</button>` : ''}
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.id;
      if (el.dataset.action === 'evaluate') openEvaluation(id);
      if (el.dataset.action === 'results') openResults(id);
    });
  });
}

/* ===== ADD EMPLOYEE ===== */
function initAddEmployee() {
  document.getElementById('add-employee-form').addEventListener('submit', (e) => {
    e.preventDefault();

    const id = document.getElementById('emp-id').value.trim();
    if (employees.some(emp => emp.id === id)) {
      alert('Employee ID already exists.');
      return;
    }

    const newEmployee = {
      id,
      name: document.getElementById('emp-name').value.trim(),
      position: document.getElementById('emp-position').value.trim(),
      department: document.getElementById('emp-department').value.trim(),
      supervisor: document.getElementById('emp-supervisor').value.trim(),
      evaluations: []
    };

    employees.push(newEmployee);
    saveEmployees();
    document.getElementById('add-employee-form').reset();
    showPage('dashboard-page');
    renderDashboard();
    alert('Employee added successfully!');
  });

  document.getElementById('cancel-add').addEventListener('click', () => {
    document.getElementById('add-employee-form').reset();
    showPage('dashboard-page');
  });
}

/* ===== EVALUATION FORM ===== */
function openEvaluation(employeeId) {
  currentEmployeeId = employeeId;
  const emp = getEmployeeById(employeeId);
  if (!emp) return;

  document.getElementById('eval-employee-info').innerHTML = `
    <p><strong>Employee Name:</strong> ${emp.name}</p>
    <p><strong>Employee ID:</strong> ${emp.id}</p>
    <p><strong>Position:</strong> ${emp.position}</p>
    <p><strong>Department/Project:</strong> ${emp.department}</p>
    <p><strong>Immediate Supervisor:</strong> ${emp.supervisor}</p>
  `;

  document.getElementById('eval-period').value = '';
  document.getElementById('eval-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('strengths').value = '';
  document.getElementById('improvement').value = '';
  document.querySelectorAll('input[name="recommendation"]').forEach(cb => cb.checked = false);

  resetKPIRadios();
  showPage('evaluation-page');
}

function resetKPIRadios() {
  document.querySelectorAll('.kpi-rating').forEach(radio => {
    radio.checked = false;
  });
  updateLiveKPI();
}

function getSelectedRating(key) {
  const selected = document.querySelector(`.kpi-rating[data-key="${key}"]:checked`);
  return selected ? parseInt(selected.value) : 0;
}

function updateLiveKPI() {
  let total = 0;

  KPI_INDICATORS.forEach(ind => {
    const rating = getSelectedRating(ind.key);
    const score = calcIndicatorScore(rating, ind.weight);
    total += score;
    const scoreCell = document.querySelector(`.kpi-score[data-key="${ind.key}"]`);
    if (scoreCell) scoreCell.textContent = score.toFixed(2);
  });

  document.getElementById('live-total-kpi').textContent = total.toFixed(2) + '%';
}

function initEvaluationForm() {
  document.querySelectorAll('.kpi-rating').forEach(radio => {
    radio.addEventListener('change', updateLiveKPI);
  });

  document.getElementById('evaluation-form').addEventListener('submit', (e) => {
    e.preventDefault();

    const emp = getEmployeeById(currentEmployeeId);
    if (!emp) return;

    const ratings = {};
    let valid = true;
    KPI_INDICATORS.forEach(ind => {
      const val = getSelectedRating(ind.key);
      if (!val) valid = false;
      ratings[ind.key] = val;
    });

    if (!valid) {
      alert('Please provide a rating for all KPI indicators.');
      return;
    }

    const recommendations = [];
    document.querySelectorAll('input[name="recommendation"]:checked').forEach(cb => {
      recommendations.push(cb.value);
    });

    const evaluation = {
      id: 'eval-' + Date.now(),
      period: document.getElementById('eval-period').value.trim(),
      date: document.getElementById('eval-date').value,
      ratings,
      comments: {
        strengths: document.getElementById('strengths').value.trim(),
        improvement: document.getElementById('improvement').value.trim()
      },
      recommendations
    };

    emp.evaluations.push(evaluation);
    saveEmployees();
    openResults(currentEmployeeId);
    alert('Evaluation submitted successfully!');
  });

  document.getElementById('cancel-eval').addEventListener('click', () => {
    showPage('dashboard-page');
    renderDashboard();
  });
}

/* ===== RESULTS ===== */
function openResults(employeeId) {
  currentEmployeeId = employeeId;
  const emp = getEmployeeById(employeeId);
  if (!emp) return;

  document.getElementById('results-employee-info').innerHTML = `
    <p><strong>Employee Name:</strong> ${emp.name}</p>
    <p><strong>Employee ID:</strong> ${emp.id}</p>
    <p><strong>Position:</strong> ${emp.position}</p>
    <p><strong>Department/Project:</strong> ${emp.department}</p>
    <p><strong>Immediate Supervisor:</strong> ${emp.supervisor}</p>
    <p><strong>Total Evaluations:</strong> ${emp.evaluations.length}</p>
  `;

  if (emp.evaluations.length === 0) {
    document.getElementById('results-summary').innerHTML = '<p style="color:#999;">No evaluations yet. Click Evaluate to create one.</p>';
    showPage('results-page');
    return;
  }

  const latest = getLatestEvaluation(emp);
  const latestKPI = calcTotalKPI(latest.ratings);
  const kpiInfo = getKPILabel(latestKPI);

  const allKPIs = emp.evaluations.map(ev => calcTotalKPI(ev.ratings));
  const avgKPI = allKPIs.reduce((a, b) => a + b, 0) / allKPIs.length;
  const trend = allKPIs.length > 1
    ? (allKPIs[allKPIs.length - 1] - allKPIs[allKPIs.length - 2]).toFixed(1)
    : '0.0';

  document.getElementById('results-summary').innerHTML = `
    <div class="summary-card"><div class="value">${latestKPI.toFixed(1)}%</div><div class="label">Latest Total KPI</div></div>
    <div class="summary-card"><div class="value"><span class="kpi-badge ${kpiInfo.class}">${kpiInfo.text}</span></div><div class="label">Performance Rating</div></div>
    <div class="summary-card"><div class="value">${avgKPI.toFixed(1)}%</div><div class="label">Average KPI (All)</div></div>
    <div class="summary-card"><div class="value">${trend > 0 ? '+' : ''}${trend}%</div><div class="label">Trend vs Previous</div></div>
  `;

  renderCharts(emp);
  renderHistoryTable(emp);
  showPage('results-page');
}

function renderCharts(emp) {
  if (lineChart) { lineChart.destroy(); lineChart = null; }
  if (pieChart) { pieChart.destroy(); pieChart = null; }

  const labels = emp.evaluations.map(ev => ev.period + ' (' + formatDate(ev.date) + ')');
  const kpiData = emp.evaluations.map(ev => calcTotalKPI(ev.ratings).toFixed(1));

  const lineCtx = document.getElementById('line-chart').getContext('2d');
  lineChart = new Chart(lineCtx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Total KPI Score (%)',
        data: kpiData,
        borderColor: '#337ab7',
        backgroundColor: 'rgba(51, 122, 183, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.3,
        pointBackgroundColor: '#337ab7',
        pointRadius: 5
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true, max: 100, title: { display: true, text: 'KPI Score (%)' } }
      },
      plugins: { legend: { display: true } }
    }
  });

  const latest = getLatestEvaluation(emp);
  const pieLabels = KPI_INDICATORS.map(i => i.label);
  const pieData = KPI_INDICATORS.map(i => calcIndicatorScore(latest.ratings[i.key], i.weight).toFixed(2));

  const pieCtx = document.getElementById('pie-chart').getContext('2d');
  pieChart = new Chart(pieCtx, {
    type: 'pie',
    data: {
      labels: pieLabels,
      datasets: [{
        data: pieData,
        backgroundColor: ['#337ab7', '#5bc0de', '#5cb85c', '#f0ad4e', '#d9534f', '#9b59b6', '#1abc9c']
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 10 } } },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.label}: ${ctx.parsed} pts`
          }
        }
      }
    }
  });
}

function renderHistoryTable(emp) {
  const tbody = document.getElementById('history-table-body');
  tbody.innerHTML = emp.evaluations.map(ev => {
    const kpi = calcTotalKPI(ev.ratings);
    return `
      <tr>
        <td>${formatDate(ev.date)}</td>
        <td>${ev.period}</td>
        <td>${ev.ratings.attendance}</td>
        <td>${ev.ratings.punctuality}</td>
        <td>${ev.ratings.productivity}</td>
        <td>${ev.ratings.quality}</td>
        <td>${ev.ratings.compliance}</td>
        <td>${ev.ratings.customerService}</td>
        <td>${ev.ratings.training}</td>
        <td><strong>${kpi.toFixed(1)}%</strong></td>
      </tr>
    `;
  }).join('');
}

/* ===== PDF EXPORT ===== */
function downloadPDF() {
  const emp = getEmployeeById(currentEmployeeId);
  if (!emp || emp.evaluations.length === 0) {
    alert('No evaluation data to export.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  let y = 15;

  doc.setFontSize(14);
  doc.setTextColor(44, 62, 80);
  doc.text('BLUE COLLAR MANPOWER SERVICES INC.', 105, y, { align: 'center' });
  y += 8;
  doc.setFontSize(12);
  doc.text('PERFORMANCE APPRAISAL EVALUATION (KPI-BASED)', 105, y, { align: 'center' });
  y += 12;

  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  const info = [
    ['Employee Name:', emp.name],
    ['Employee ID:', emp.id],
    ['Position:', emp.position],
    ['Department/Project:', emp.department],
    ['Immediate Supervisor:', emp.supervisor]
  ];
  info.forEach(([label, value]) => {
    doc.setFont(undefined, 'bold');
    doc.text(label, 14, y);
    doc.setFont(undefined, 'normal');
    doc.text(value, 65, y);
    y += 6;
  });
  y += 4;

  emp.evaluations.forEach((ev, idx) => {
    if (y > 240) { doc.addPage(); y = 15; }

    const kpi = calcTotalKPI(ev.ratings);
    doc.setFont(undefined, 'bold');
    doc.setFontSize(11);
    doc.text(`Evaluation ${idx + 1}: ${ev.period} — ${formatDate(ev.date)}`, 14, y);
    y += 8;

    const tableData = KPI_INDICATORS.map(ind => [
      ind.label,
      ind.measurement,
      ind.weight + '%',
      ev.ratings[ind.key] + ' (' + RATING_LABELS[ev.ratings[ind.key]] + ')',
      calcIndicatorScore(ev.ratings[ind.key], ind.weight).toFixed(2)
    ]);

    doc.autoTable({
      startY: y,
      head: [['Indicator', 'Measurement', 'Weight', 'Rating', 'Score']],
      body: tableData,
      foot: [['', '', '', 'Total KPI Score', kpi.toFixed(2) + '%']],
      theme: 'grid',
      headStyles: { fillColor: [51, 122, 183] },
      footStyles: { fillColor: [217, 237, 247], textColor: [0, 0, 0], fontStyle: 'bold' },
      styles: { fontSize: 8 },
      margin: { left: 14, right: 14 }
    });

    y = doc.lastAutoTable.finalY + 8;

    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.text('Strengths:', 14, y); y += 5;
    doc.setFont(undefined, 'normal');
    const strengthsLines = doc.splitTextToSize(ev.comments.strengths || 'N/A', 180);
    doc.text(strengthsLines, 14, y);
    y += strengthsLines.length * 4 + 4;

    doc.setFont(undefined, 'bold');
    doc.text('Areas for Improvement:', 14, y); y += 5;
    doc.setFont(undefined, 'normal');
    const improveLines = doc.splitTextToSize(ev.comments.improvement || 'N/A', 180);
    doc.text(improveLines, 14, y);
    y += improveLines.length * 4 + 4;

    doc.setFont(undefined, 'bold');
    doc.text('Final Recommendation:', 14, y); y += 5;
    doc.setFont(undefined, 'normal');
    doc.text((ev.recommendations && ev.recommendations.length > 0) ? ev.recommendations.join(', ') : 'None', 14, y);
    y += 12;
  });

  if (y > 200) { doc.addPage(); y = 15; }
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text('Generated by BCMS Employee Evaluation System — ' + new Date().toLocaleString(), 105, 285, { align: 'center' });

  doc.save(`BCMS_Evaluation_${emp.id}_${emp.name.replace(/\s+/g, '_')}.pdf`);
}

/* ===== EXCEL EXPORT ===== */
function downloadExcel() {
  const emp = getEmployeeById(currentEmployeeId);
  if (!emp || emp.evaluations.length === 0) {
    alert('No evaluation data to export.');
    return;
  }

  const wb = XLSX.utils.book_new();

  const infoData = [
    ['BLUE COLLAR MANPOWER SERVICES INC.'],
    ['PERFORMANCE APPRAISAL EVALUATION (KPI-BASED)'],
    [],
    ['Employee Name', emp.name],
    ['Employee ID', emp.id],
    ['Position', emp.position],
    ['Department/Project', emp.department],
    ['Immediate Supervisor', emp.supervisor],
    []
  ];
  const infoSheet = XLSX.utils.aoa_to_sheet(infoData);
  XLSX.utils.book_append_sheet(wb, infoSheet, 'Employee Info');

  emp.evaluations.forEach((ev, idx) => {
    const kpi = calcTotalKPI(ev.ratings);
    const sheetData = [
      ['Evaluation Period', ev.period],
      ['Evaluation Date', formatDate(ev.date)],
      [],
      ['Indicator', 'Objective Measurement', 'Weight', 'Rating', 'Rating Label', 'Score'],
      ...KPI_INDICATORS.map(ind => [
        ind.label,
        ind.measurement,
        ind.weight + '%',
        ev.ratings[ind.key],
        RATING_LABELS[ev.ratings[ind.key]],
        calcIndicatorScore(ev.ratings[ind.key], ind.weight).toFixed(2)
      ]),
      [],
      ['Total KPI Score', '', '', '', '', kpi.toFixed(2) + '%'],
      [],
      ['Strengths', ev.comments.strengths || ''],
      ['Areas for Improvement', ev.comments.improvement || ''],
      ['Final Recommendation', (ev.recommendations || []).join(', ') || 'None']
    ];

    const sheet = XLSX.utils.aoa_to_sheet(sheetData);
    const sheetName = `Eval ${idx + 1}`.substring(0, 31);
    XLSX.utils.book_append_sheet(wb, sheet, sheetName);
  });

  const summaryData = [
    ['Date', 'Period', 'Attendance', 'Punctuality', 'Productivity', 'Quality', 'Compliance', 'Customer Service', 'Training', 'Total KPI'],
    ...emp.evaluations.map(ev => [
      formatDate(ev.date),
      ev.period,
      ev.ratings.attendance,
      ev.ratings.punctuality,
      ev.ratings.productivity,
      ev.ratings.quality,
      ev.ratings.compliance,
      ev.ratings.customerService,
      ev.ratings.training,
      calcTotalKPI(ev.ratings).toFixed(1) + '%'
    ])
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
    ['Performance Rating Scale'],
    ['5', 'Outstanding (100%+ target)'],
    ['4', 'Above Expectations (95-99%)'],
    ['3', 'Meets Expectations (90-94%)'],
    ['2', 'Needs Improvement (80-89%)'],
    ['1', 'Unsatisfactory (Below 80%)']
  ]), 'Rating Scale');

  XLSX.writeFile(wb, `BCMS_Evaluation_${emp.id}_${emp.name.replace(/\s+/g, '_')}.xlsx`);
}

/* ===== NAVIGATION ===== */
function initNavigation() {
  document.querySelectorAll('.nav-link[data-page]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      if (page === 'dashboard') {
        showPage('dashboard-page');
        renderDashboard();
      } else if (page === 'add-employee') {
        showPage('add-employee-page');
      }
    });
  });

  document.getElementById('logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    logout();
  });

  ['filter-position', 'filter-department', 'filter-supervisor', 'search-employee'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderEmployeeTable);
  });

  document.getElementById('search-btn').addEventListener('click', renderEmployeeTable);

  document.getElementById('download-pdf').addEventListener('click', downloadPDF);
  document.getElementById('back-dashboard').addEventListener('click', () => {
    showPage('dashboard-page');
    renderDashboard();
  });
}

/* ===== INIT ===== */
document.addEventListener('DOMContentLoaded', () => {
  loadEmployees();
  initLogin();
  initAddEmployee();
  initEvaluationForm();
  initNavigation();
  checkSession();
});
