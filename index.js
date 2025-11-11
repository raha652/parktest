const defaultConfig = {
      dashboard_title: 'سیستم مدیریت موتورسیکل',
      company_name: 'پارکینگ مرکزی',
      primary_color: '#667eea',
      secondary_color: '#11998e',
      text_color: '#1f2937',
      background_color: '#f9fafb',
      card_color: '#ffffff'
    };

    let allData = [];
    let currentRecordCount = 0;
    let currentPasswordType = '';
    let currentStatusFilter = 'all';

    // Custom localStorage-based data SDK
const dataStorageKey = 'motorcycleManagementData'; // Key for localStorage

function generateId() {
  // Simple unique ID generator (timestamp + random string)
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

async function loadData() {
  try {
    const stored = localStorage.getItem(dataStorageKey);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading data from localStorage:', error);
    return [];
  }
}

async function saveData(data) {
  try {
    localStorage.setItem(dataStorageKey, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving data to localStorage:', error);
    showToast('خطا در ذخیره داده‌ها', '❌');
  }
}

// Override window.dataSdk with localStorage implementation
window.dataSdk = {
  init: async (handler) => {
    allData = await loadData();
    currentRecordCount = allData.length;
    if (handler && handler.onDataChanged) {
      handler.onDataChanged(allData);
    }
    return { isOk: true };
  },
  
  create: async (item) => {
    if (currentRecordCount >= 999) {
      showToast('حداکثر تعداد رکوردها (۹۹۹) به پایان رسیده است', '⚠️');
      return { isOk: false };
    }
    item.__backendId = generateId();
    item.type = item.type || 'unknown'; // Ensure type is set
    allData.push(item);
    await saveData(allData);
    currentRecordCount = allData.length;
    if (dataHandler && dataHandler.onDataChanged) {
      dataHandler.onDataChanged(allData);
    }
    return { isOk: true };
  },
  
  update: async (item) => {
    const index = allData.findIndex(d => d.__backendId === item.__backendId);
    if (index === -1) {
      return { isOk: false };
    }
    allData[index] = { ...allData[index], ...item }; // Merge updates
    await saveData(allData);
    currentRecordCount = allData.length;
    if (dataHandler && dataHandler.onDataChanged) {
      dataHandler.onDataChanged(allData);
    }
    return { isOk: true };
  },
  
  delete: async (item) => {
    const index = allData.findIndex(d => d.__backendId === item.__backendId);
    if (index === -1) {
      return { isOk: false };
    }
    allData.splice(index, 1);
    await saveData(allData);
    currentRecordCount = allData.length;
    if (dataHandler && dataHandler.onDataChanged) {
      dataHandler.onDataChanged(allData);
    }
    return { isOk: true };
  }
};
    
    const passwords = {
      request: '123',
      management: '456',
      motorcycle: 'motor123',
      employee: 'staff456'
    };

    const dataHandler = {
      onDataChanged(data) {
        allData = data;
        currentRecordCount = data.length;
        updateDashboard();
      }
    };

    async function initApp() {
      updateDateTime();
      setInterval(updateDateTime, 60000);

      const initResult = await window.dataSdk.init(dataHandler);
      if (!initResult.isOk) {
        showToast('خطا در بارگذاری داده‌ها', '❌');
      }

      await window.elementSdk.init({
        defaultConfig,
        onConfigChange: async (config) => {
          document.getElementById('dashboard-title').textContent = config.dashboard_title || defaultConfig.dashboard_title;
          document.getElementById('company-name').textContent = config.company_name || defaultConfig.company_name;
        },
        mapToCapabilities: (config) => ({
          recolorables: [
            {
              get: () => config.primary_color || defaultConfig.primary_color,
              set: (value) => {
                window.elementSdk.config.primary_color = value;
                window.elementSdk.setConfig({ primary_color: value });
              }
            }
          ],
          borderables: [],
          fontEditable: undefined,
          fontSizeable: undefined
        }),
        mapToEditPanelValues: (config) => new Map([
          ['dashboard_title', config.dashboard_title || defaultConfig.dashboard_title],
          ['company_name', config.company_name || defaultConfig.company_name]
        ])
      });

      // Initialize routing
      setupRouting();

      // Show initial page based on URL (after DOM and data load)
      const initialPage = getPageFromURL();
      if (initialPage === 'home' || initialPage === '') {
        navigateTo('home'); // Force /home as default
      } else {
        showPage(initialPage);
      }
    }

    function updateDateTime() {
      const now = new Date();
      const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
      document.getElementById('current-date').textContent = now.toLocaleDateString('fa-IR', options);
    }

    // Routing functions
    function setupRouting() {
      window.addEventListener('popstate', (event) => {
        const page = getPageFromURL();
        showPage(page);
      });
    }

    function getPageFromURL() {
      let path = window.location.pathname;
      if (path === '/' || path === '') return 'home'; // Default to home
      return path.substring(1); // Remove leading '/'
    }

    function navigateTo(pageName) {
      window.history.pushState({ page: pageName }, '', `/${pageName}`);
      showPage(pageName);
    }
    
    function showPage(pageName) {
      // Hide all dashboard content if not home
      if (pageName !== 'home') {
        document.querySelector('.h-screen > .card:first-child').style.display = 'none'; // Header
        document.querySelector('.grid.grid-cols-1.md\\:grid-cols-4').style.display = 'none'; // Stats
        document.querySelector('.grid.grid-cols-1.md\\:grid-cols-3').style.display = 'none'; // Navigation cards
        document.getElementById('main-dashboard').style.display = 'none';
      } else {
        // Show home (dashboard) content
        document.querySelector('.h-screen > .card:first-child').style.display = 'block'; // Header
        document.querySelector('.grid.grid-cols-1.md\\:grid-cols-4').style.display = 'grid'; // Stats
        document.querySelector('.grid.grid-cols-1.md\\:grid-cols-3').style.display = 'grid'; // Navigation cards
        document.getElementById('main-dashboard').style.display = 'block';
      }
      
      // Hide all pages
      document.querySelectorAll('.page-content').forEach(page => {
        page.style.display = 'none';
      });
      
      // Show selected page
      const pageElement = document.getElementById(`${pageName}-page`);
      if (pageElement) {
        pageElement.style.display = 'block';
      } else if (pageName === 'home') {
        // Home is dashboard, already shown
      }
      
      // Update data if needed
      if (pageName === 'home' || pageName === 'requests' || pageName === 'request-menu' || pageName === 'motorcycle-status') {
        updateDashboard();
      } else if (pageName === 'motorcycles') {
        const motorcycles = allData.filter(d => d.type === 'motorcycle');
        renderMotorcycles(motorcycles);
      } else if (pageName === 'employees') {
        const employees = allData.filter(d => d.type === 'employee');
        renderEmployees(employees);
      } else if (pageName === 'history') {
        const requests = allData.filter(d => d.type === 'request');
        renderHistory(requests.filter(r => r.status === 'completed'));
      }
    }
    
    function showHome() {
      navigateTo('home');
    }

    function updateDashboard() {
      const motorcycles = allData.filter(d => d.type === 'motorcycle');
      const employees = allData.filter(d => d.type === 'employee');
      const requests = allData.filter(d => d.type === 'request');
      const activeRequests = requests.filter(r => r.status === 'pending' || r.status === 'active');
      const inUse = requests.filter(r => r.status === 'active');

      document.getElementById('total-motorcycles').textContent = motorcycles.length;
      document.getElementById('total-employees').textContent = employees.length;
      document.getElementById('active-requests').textContent = activeRequests.length;
      document.getElementById('in-use').textContent = inUse.length;

      renderRequests(requests);
      renderMotorcycles(motorcycles);
      renderEmployees(employees);
      renderHistory(requests.filter(r => r.status === 'completed'));
      renderMotorcycleStatus(motorcycles, requests);
      updateModalSelects(employees, motorcycles);
    }

    function renderRequests(requests) {
      const container = document.getElementById('requests-list');
      const requestedMotorcycles = requests.filter(r => r.status === 'pending' || r.status === 'active');
      
      if (requestedMotorcycles.length === 0) {
        container.innerHTML = '<div class="text-center py-12 text-gray-300"><p class="text-lg">هیچ موتورسیکلی درخواست نشده است</p><p class="text-sm mt-2">تمام موتورسیکل‌ها در دسترس هستند</p></div>';
        return;
      }

      container.innerHTML = requestedMotorcycles.map(request => `
        <div class="card p-6">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4 flex-1">
              <div class="motorcycle-icon engine-glow">
                🏍️
              </div>
              <div class="flex-1">
                <h3 class="text-lg font-bold text-white">${request.motorcycleName} - ${request.motorcycleColor} - دیپارتمنت ${request.motorcycleDepartment}</h3>
                <p class="text-gray-100 mt-1">👤 ${request.employeeName} (${request.department})</p>
                <p class="text-sm text-gray-100 mt-1">📅 ${request.requestDate}</p>
                ${request.exitTime ? `<p class="text-sm text-gray-100">🕐 خروج: ${request.exitTime}</p>` : ''}
                <p class="text-sm text-gray-100 mt-1">🔢 پلاک: ${request.motorcyclePlate}</p>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <span class="status-badge ${request.status === 'pending' ? 'status-pending' : 'status-active'}">
                ${request.status === 'pending' ? '⏳ در انتظار تحویل' : '🔄 در حال استفاده'}
              </span>
              ${request.status === 'pending' ? 
                `<button class="btn btn-success" onclick="markAsExit('${request.__backendId}')">🚀 خروج</button>` :
                `<button class="btn btn-primary" onclick="markAsEntry('${request.__backendId}')">🏁 ورود</button>`
              }
            </div>
          </div>
        </div>
      `).join('');
    }

    function renderMotorcycles(motorcycles) {
      const container = document.getElementById('motorcycles-list');
      
      if (motorcycles.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center py-12 text-gray-300"><p class="text-lg">هیچ موتورسیکلی ثبت نشده است</p></div>';
        return;
      }

      container.innerHTML = motorcycles.map(motorcycle => `
        <div class="card p-6">
          <div class="flex items-center gap-4 mb-4">
            <div class="motorcycle-icon">
              🏍️
            </div>
            <div class="flex-1">
              <h3 class="text-lg font-bold text-white">${motorcycle.motorcycleName}</h3>
              <p class="text-gray-200">🎨 ${motorcycle.motorcycleColor}</p>
              <p class="text-sm text-gray-200 font-semibold">🏢 ${motorcycle.motorcycleDepartment}</p>
            </div>
            <button class="delete-btn" onclick="deleteMotorcycle('${motorcycle.__backendId}')">
              🗑️ حذف
            </button>
          </div>
          <div class="border-t border-gray-600 pt-4">
            <p class="text-sm text-gray-100">🔢 پلاک: ${motorcycle.motorcyclePlate}</p>
          </div>
        </div>
      `).join('');
    }

    function renderEmployees(employees) {
      const container = document.getElementById('employees-list');
      
      if (employees.length === 0) {
        container.innerHTML = '<div class="text-center py-12 text-gray-300"><p class="text-lg">هیچ کارمندی ثبت نشده است</p></div>';
        return;
      }

      container.innerHTML = employees.map(employee => `
        <div class="card p-6">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <div class="motorcycle-icon">
                👤
              </div>
              <div>
                <h3 class="text-lg font-bold text-white">${employee.employeeName}</h3>
                <p class="text-gray-200 mt-1">🏢 ${employee.department}</p>
                <p class="text-sm text-gray-100 mt-1">🆔 ${employee.employeeId} | 👆 ${employee.fingerprintId}</p>
              </div>
            </div>
            <button class="delete-btn" onclick="deleteEmployee('${employee.__backendId}')">
              🗑️ حذف
            </button>
          </div>
        </div>
      `).join('');
    }

    function renderHistory(completedRequests) {
      const container = document.getElementById('history-list');
      
      if (completedRequests.length === 0) {
        container.innerHTML = '<div class="text-center py-12 text-gray-300"><p class="text-lg">هیچ تاریخچه‌ای وجود ندارد</p></div>';
        return;
      }

      container.innerHTML = completedRequests.map(request => `
        <div class="card p-6">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4 flex-1">
              <div class="motorcycle-icon">
                📊
              </div>
              <div class="flex-1">
                <h3 class="text-lg font-bold text-white">${request.motorcycleName} - ${request.motorcycleColor} - دیپارتمنت ${request.motorcycleDepartment}</h3>
                <p class="text-gray-200 mt-1">👤 ${request.employeeName} (${request.department})</p>
                <div class="flex gap-6 mt-2 text-sm text-gray-100">
                  <span>📅 ${request.requestDate}</span>
                  <span>🚀 خروج: ${request.exitTime}</span>
                  <span>🏁 ورود: ${request.entryTime}</span>
                </div>
              </div>
            </div>
            <span class="status-badge status-completed">✅ تکمیل شده</span>
          </div>
        </div>
      `).join('');
    }

    function renderMotorcycleStatus(motorcycles, requests) {
      const container = document.getElementById('motorcycle-status-list');
      
      if (motorcycles.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center py-12 text-gray-300"><p class="text-lg">هیچ موتورسیکلی ثبت نشده است</p></div>';
        return;
      }

      let availableCount = 0;
      let pendingCount = 0;
      let inUseCount = 0;

      const motorcycleStatusData = motorcycles.map(motorcycle => {
        // Find active request for this motorcycle
        const activeRequest = requests.find(r => 
          r.motorcycleId === motorcycle.__backendId && 
          (r.status === 'pending' || r.status === 'active')
        );

        let status, statusClass, statusIcon, statusText, employeeInfo;
        
        if (!activeRequest) {
          // Available in parking
          status = 'available';
          statusClass = 'bg-gradient-to-br from-green-500/20 to-emerald-600/20 border-green-400/30';
          statusIcon = '🅿️';
          statusText = 'موجود در پارکینگ';
          employeeInfo = '';
          availableCount++;
        } else if (activeRequest.status === 'pending') {
          // Waiting for exit
          status = 'pending';
          statusClass = 'bg-gradient-to-br from-yellow-500/20 to-orange-600/20 border-yellow-400/30';
          statusIcon = '⏳';
          statusText = 'در انتظار خروج';
          employeeInfo = `👤 ${activeRequest.employeeName}`;
          pendingCount++;
        } else if (activeRequest.status === 'active') {
          // In use
          status = 'in-use';
          statusClass = 'bg-gradient-to-br from-red-500/20 to-pink-600/20 border-red-400/30';
          statusIcon = '🔄';
          statusText = 'در حال استفاده';
          employeeInfo = `👤 ${activeRequest.employeeName}`;
          inUseCount++;
        }

        return {
          motorcycle,
          status,
          statusClass,
          statusIcon,
          statusText,
          employeeInfo,
          activeRequest
        };
      });

      // Update summary counts
      document.getElementById('available-count').textContent = availableCount;
      document.getElementById('pending-count').textContent = pendingCount;
      document.getElementById('in-use-count').textContent = inUseCount;

      // Apply current filter
      const filteredData = currentStatusFilter === 'all' ? 
        motorcycleStatusData : 
        motorcycleStatusData.filter(data => data.status === currentStatusFilter);

      // Update filtered count
      document.getElementById('filtered-count').textContent = filteredData.length;

      if (filteredData.length === 0) {
        const filterNames = {
          'available': 'موجود در پارکینگ',
          'pending': 'در انتظار خروج',
          'in-use': 'در حال استفاده'
        };
        const filterName = filterNames[currentStatusFilter] || 'این فیلتر';
        container.innerHTML = `<div class="col-span-full text-center py-12 text-gray-300"><p class="text-lg">هیچ موتورسیکلی با وضعیت "${filterName}" یافت نشد</p></div>`;
        return;
      }

      container.innerHTML = filteredData.map(data => `
        <div class="card p-6 ${data.statusClass}">
          <div class="flex items-center gap-4 mb-4">
            <div class="motorcycle-icon">
              🏍️
            </div>
            <div class="flex-1">
              <h3 class="text-lg font-bold text-white">${data.motorcycle.motorcycleName}</h3>
              <p class="text-gray-300">🎨 ${data.motorcycle.motorcycleColor}</p>
              <p class="text-sm text-gray-200 font-semibold">🏢 ${data.motorcycle.motorcycleDepartment}</p>
            </div>
            <div class="text-center">
              <div class="text-3xl mb-1">${data.statusIcon}</div>
              <span class="text-xs text-white font-semibold">${data.statusText}</span>
            </div>
          </div>
          
          <div class="border-t border-gray-600 pt-4">
            <p class="text-sm text-gray-300 mb-2">🔢 پلاک: ${data.motorcycle.motorcyclePlate}</p>
            ${data.employeeInfo ? `<p class="text-sm text-gray-300 mb-2">${data.employeeInfo}</p>` : ''}
            ${data.activeRequest && data.activeRequest.requestDate ? `<p class="text-xs text-gray-400">📅 ${data.activeRequest.requestDate}</p>` : ''}
            ${data.activeRequest && data.activeRequest.exitTime ? `<p class="text-xs text-gray-400">🚀 خروج: ${data.activeRequest.exitTime}</p>` : ''}
          </div>
        </div>
      `).join('');
    }

    function updateModalSelects(employees, motorcycles) {
      // Update available lists for modals
      window.availableEmployees = employees;
      window.availableMotorcycles = motorcycles;
    }

    function searchDepartments() {
      const searchTerm = document.getElementById('department-search').value.toLowerCase();
      const departments = [...new Set(availableEmployees.map(emp => emp.department))];
      const filteredDepartments = departments.filter(dept => 
        dept.toLowerCase().includes(searchTerm)
      );
      
      const optionsContainer = document.getElementById('department-options');
      optionsContainer.innerHTML = filteredDepartments.map(dept => 
        `<div class="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0" onclick="selectDepartment('${dept}')">${dept}</div>`
      ).join('');
    }

    function toggleDepartmentDropdown() {
      const dropdown = document.getElementById('department-dropdown');
      const isHidden = dropdown.classList.contains('hidden');
      
      // Close all other dropdowns
      document.getElementById('employee-dropdown').classList.add('hidden');
      document.getElementById('motorcycle-dropdown').classList.add('hidden');
      
      if (isHidden) {
        dropdown.classList.remove('hidden');
        document.getElementById('department-search').value = '';
        populateDepartmentDropdown();
        setTimeout(() => document.getElementById('department-search').focus(), 100);
      } else {
        dropdown.classList.add('hidden');
      }
    }

    function selectDepartment(department) {
      document.getElementById('department-display').textContent = department;
      document.getElementById('selected-department').value = department;
      document.getElementById('department-dropdown').classList.add('hidden');
      
      // Enable employee selection and filter employees
      const employeeSelect = document.getElementById('employee-select');
      employeeSelect.disabled = false;
      employeeSelect.classList.remove('opacity-50');
      document.getElementById('employee-display').textContent = 'کارمند را انتخاب کنید';
      
      // Filter employees by department
      window.availableEmployees = allData.filter(emp => emp.type === 'employee' && emp.department === department);
      if (window.availableEmployees.length === 0) {
        document.getElementById('employee-display').textContent = 'هیچ کارمندی در این دیپارتمنت یافت نشد';
      }
    }

    function populateDepartmentDropdown() {
      const departments = [...new Set(allData.filter(d => d.type === 'employee').map(emp => emp.department))];
      
      const optionsContainer = document.getElementById('department-options');
      optionsContainer.innerHTML = departments.map(dept => 
        `<div class="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0" onclick="selectDepartment('${dept}')">${dept}</div>`
      ).join('');
    }

    function searchEmployees() {
      const searchTerm = document.getElementById('employee-search').value.toLowerCase();
      const filteredEmployees = availableEmployees.filter(emp => 
        emp.employeeName.toLowerCase().includes(searchTerm) || 
        emp.employeeId.toLowerCase().includes(searchTerm)
      );
      
      const optionsContainer = document.getElementById('employee-options');
      optionsContainer.innerHTML = filteredEmployees.map(emp => 
        `<div class="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0" onclick="selectEmployee('${emp.__backendId}', '${emp.employeeName} - ${emp.employeeId}')">${emp.employeeName} - ${emp.employeeId}</div>`
      ).join('');
    }

    function toggleEmployeeDropdown() {
      if (document.getElementById('employee-select').disabled) return;
      
      const dropdown = document.getElementById('employee-dropdown');
      const isHidden = dropdown.classList.contains('hidden');
      
      // Close all other dropdowns
      document.getElementById('department-dropdown').classList.add('hidden');
      document.getElementById('motorcycle-dropdown').classList.add('hidden');
      
      if (isHidden) {
        dropdown.classList.remove('hidden');
        document.getElementById('employee-search').value = '';
        populateEmployeeDropdown();
        setTimeout(() => document.getElementById('employee-search').focus(), 100);
      } else {
        dropdown.classList.add('hidden');
      }
    }

    function selectEmployee(employeeId, employeeText) {
      document.getElementById('employee-display').textContent = employeeText;
      document.getElementById('selected-employee').value = employeeId;
      document.getElementById('employee-dropdown').classList.add('hidden');
    }

    function populateEmployeeDropdown() {
      const optionsContainer = document.getElementById('employee-options');
      
      if (availableEmployees.length === 0) {
        optionsContainer.innerHTML = '<div class="p-3 text-gray-500 text-center">هیچ کارمندی یافت نشد</div>';
        return;
      }
      
      optionsContainer.innerHTML = availableEmployees.map(emp => 
        `<div class="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0" onclick="selectEmployee('${emp.__backendId}', '${emp.employeeName} - ${emp.employeeId}')">${emp.employeeName} - ${emp.employeeId}</div>`
      ).join('');
    }

    function populateMotorcycleDropdown() {
      const optionsContainer = document.getElementById('motorcycle-options');
      
      // Filter out motorcycles that are currently requested (pending or active)
      const activeRequests = allData.filter(d => d.type === 'request' && (d.status === 'pending' || d.status === 'active'));
      const requestedMotorcycleIds = activeRequests.map(r => r.motorcycleId);
      
      const availableMotorcyclesForRequest = availableMotorcycles.filter(moto => 
        !requestedMotorcycleIds.includes(moto.__backendId)
      );
      
      if (availableMotorcyclesForRequest.length === 0) {
        optionsContainer.innerHTML = '<div class="p-3 text-gray-500 text-center">هیچ موتورسیکل آزادی در این دیپارتمنت موجود نیست</div>';
        return;
      }
      
      optionsContainer.innerHTML = availableMotorcyclesForRequest.map(moto => 
        `<div class="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0" onclick="selectMotorcycle('${moto.__backendId}', '${moto.motorcycleName} - ${moto.motorcycleColor}')">${moto.motorcycleName} - ${moto.motorcycleColor}</div>`
      ).join('');
    }

    function searchMotorcycles() {
      const searchTerm = document.getElementById('motorcycle-search').value.toLowerCase();
      
      // Filter out motorcycles that are currently requested (pending or active)
      const activeRequests = allData.filter(d => d.type === 'request' && (d.status === 'pending' || d.status === 'active'));
      const requestedMotorcycleIds = activeRequests.map(r => r.motorcycleId);
      
      const availableMotorcyclesForRequest = availableMotorcycles.filter(moto => 
        !requestedMotorcycleIds.includes(moto.__backendId)
      );
      
      const filteredMotorcycles = availableMotorcyclesForRequest.filter(moto => 
        moto.motorcycleName.toLowerCase().includes(searchTerm) || 
        moto.motorcycleColor.toLowerCase().includes(searchTerm) ||
        moto.motorcyclePlate.toLowerCase().includes(searchTerm)
      );
      
      const optionsContainer = document.getElementById('motorcycle-options');
      
      if (filteredMotorcycles.length === 0) {
        optionsContainer.innerHTML = '<div class="p-3 text-gray-500 text-center">هیچ موتورسیکل آزادی یافت نشد</div>';
        return;
      }
      
      optionsContainer.innerHTML = filteredMotorcycles.map(moto => 
        `<div class="p-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0" onclick="selectMotorcycle('${moto.__backendId}', '${moto.motorcycleName} - ${moto.motorcycleColor}')">${moto.motorcycleName} - ${moto.motorcycleColor}</div>`
      ).join('');
    }

    function toggleMotorcycleDropdown() {
      if (document.getElementById('motorcycle-select').disabled) return;
      
      const dropdown = document.getElementById('motorcycle-dropdown');
      const isHidden = dropdown.classList.contains('hidden');
      
      // Close all other dropdowns
      document.getElementById('department-dropdown').classList.add('hidden');
      document.getElementById('employee-dropdown').classList.add('hidden');
      
      if (isHidden) {
        dropdown.classList.remove('hidden');
        document.getElementById('motorcycle-search').value = '';
        populateMotorcycleDropdown();
        setTimeout(() => document.getElementById('motorcycle-search').focus(), 100);
      } else {
        dropdown.classList.add('hidden');
      }
    }

    function selectMotorcycle(motorcycleId, motorcycleText) {
      document.getElementById('motorcycle-display').textContent = motorcycleText;
      document.getElementById('selected-motorcycle').value = motorcycleId;
      document.getElementById('motorcycle-dropdown').classList.add('hidden');
    }

    function openPasswordModal(type) {
      currentPasswordType = type;
      const messages = {
        request: '🔐 برای ایجاد درخواست جدید، رمز عبور را وارد کنید',
        management: '🔐 برای دسترسی به پنل مدیریت، رمز عبور را وارد کنید',
        motorcycle: '🔐 برای افزودن موتورسیکل، رمز عبور مدیریت موتورسیکل‌ها را وارد کنید',
        employee: '🔐 برای افزودن کارمند، رمز عبور مدیریت کارمندان را وارد کنید'
      };
      
      document.getElementById('password-message').textContent = messages[type];
      document.getElementById('password-modal').classList.add('active');
      document.getElementById('password-input').focus();
    }

    function verifyPassword(event) {
      event.preventDefault();
      
      const enteredPassword = document.getElementById('password-input').value;
      const correctPassword = passwords[currentPasswordType];
      
      if (enteredPassword === correctPassword) {
        closeModal('password-modal');
        document.getElementById('password-form').reset();
        
        // Open the appropriate modal or page
        if (currentPasswordType === 'request') {
          openNewRequestModal();
        } else if (currentPasswordType === 'management') {
          navigateTo('management');
        } else if (currentPasswordType === 'motorcycle') {
          openNewMotorcycleModal();
        } else if (currentPasswordType === 'employee') {
          openNewEmployeeModal();
        }
      } else {
        showToast('رمز عبور اشتباه است', '❌');
        document.getElementById('password-input').value = '';
        document.getElementById('password-input').focus();
      }
    }

    function openNewRequestModal() {
      document.getElementById('new-request-modal').classList.add('active');
      resetRequestForm();
      updateModalSelects(allData.filter(d => d.type === 'employee'), allData.filter(d => d.type === 'motorcycle'));
      populateDepartmentDropdown();
    }

    function openNewMotorcycleModal() {
      document.getElementById('new-motorcycle-modal').classList.add('active');
    }

    function openNewEmployeeModal() {
      document.getElementById('new-employee-modal').classList.add('active');
    }

    function closeModal(modalId) {
      document.getElementById(modalId).classList.remove('active');
    }

    async function submitNewRequest(event) {
      event.preventDefault();
      
      if (currentRecordCount >= 999) {
        showToast('حداکثر تعداد رکوردها (۹۹۹) به پایان رسیده است', '⚠️');
        return;
      }

      const form = event.target;
      form.classList.add('loading');

      const employeeId = document.getElementById('selected-employee').value;
      const motorcycleId = document.getElementById('selected-motorcycle').value;

      const employee = allData.find(d => d.__backendId === employeeId);
      const motorcycle = allData.find(d => d.__backendId === motorcycleId);

      const now = new Date();
      const requestData = {
        type: 'request',
        employeeId: employee.employeeId,
        employeeName: employee.employeeName,
        department: employee.department,
        fingerprintId: employee.fingerprintId,
        motorcycleId: motorcycle.__backendId,
        motorcycleName: motorcycle.motorcycleName,
        motorcycleColor: motorcycle.motorcycleColor,
        motorcyclePlate: motorcycle.motorcyclePlate,
        motorcycleDepartment: motorcycle.motorcycleDepartment,
        requestDate: now.toLocaleDateString('fa-IR'),
        exitTime: '',
        entryTime: '',
        status: 'pending'
      };

      const result = await window.dataSdk.create(requestData);
      form.classList.remove('loading');

      if (result.isOk) {
        showToast('درخواست با موفقیت ثبت شد', '✅');
        closeModal('new-request-modal');
        resetRequestForm();
      } else {
        showToast('خطا در ثبت درخواست', '❌');
      }
    }

    function resetRequestForm() {
      document.getElementById('department-display').textContent = 'دیپارتمنت را انتخاب کنید';
      document.getElementById('employee-display').textContent = 'ابتدا دیپارتمنت را انتخاب کنید';
      document.getElementById('motorcycle-display').textContent = 'ابتدا دیپارتمنت را انتخاب کنید';
      document.getElementById('selected-department').value = '';
      document.getElementById('selected-employee').value = '';
      document.getElementById('selected-motorcycle').value = '';
      document.getElementById('employee-select').disabled = true;
      document.getElementById('motorcycle-select').disabled = true;
      document.getElementById('employee-select').classList.add('opacity-50');
      document.getElementById('motorcycle-select').classList.add('opacity-50');
      
      // Close all dropdowns
      document.getElementById('department-dropdown').classList.add('hidden');
      document.getElementById('employee-dropdown').classList.add('hidden');
      document.getElementById('motorcycle-dropdown').classList.add('hidden');
    }

    async function submitNewMotorcycle(event) {
      event.preventDefault();
      
      if (currentRecordCount >= 999) {
        showToast('حداکثر تعداد رکوردها (۹۹۹) به پایان رسیده است', '⚠️');
        return;
      }

      const form = event.target;
      form.classList.add('loading');

      const motorcycleData = {
        type: 'motorcycle',
        motorcycleName: document.getElementById('motorcycle-name').value,
        motorcycleColor: document.getElementById('motorcycle-color').value,
        motorcyclePlate: document.getElementById('motorcycle-plate').value,
        motorcycleDepartment: document.getElementById('motorcycle-department').value
      };

      const result = await window.dataSdk.create(motorcycleData);
      form.classList.remove('loading');

      if (result.isOk) {
        showToast('موتورسیکل با موفقیت اضافه شد', '✅');
        closeModal('new-motorcycle-modal');
        form.reset();
      } else {
        showToast('خطا در افزودن موتورسیکل', '❌');
      }
    }

    async function submitNewEmployee(event) {
      event.preventDefault();
      
      if (currentRecordCount >= 999) {
        showToast('حداکثر تعداد رکوردها (۹۹۹) به پایان رسیده است', '⚠️');
        return;
      }

      const form = event.target;
      form.classList.add('loading');

      const employeeData = {
        type: 'employee',
        employeeName: document.getElementById('employee-name').value,
        employeeId: document.getElementById('employee-id').value,
        department: document.getElementById('employee-department').value,
        fingerprintId: document.getElementById('employee-fingerprint').value
      };

      const result = await window.dataSdk.create(employeeData);
      form.classList.remove('loading');

      if (result.isOk) {
        showToast('کارمند با موفقیت اضافه شد', '✅');
        closeModal('new-employee-modal');
        form.reset();
      } else {
        showToast('خطا در افزودن کارمند', '❌');
      }
    }

    async function markAsExit(requestId) {
      const request = allData.find(d => d.__backendId === requestId);
      if (!request) return;

      const now = new Date();
      const exitTime = now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

      const updatedRequest = {
        ...request,
        exitTime: exitTime,
        status: 'active'
      };

      const result = await window.dataSdk.update(updatedRequest);
      if (result.isOk) {
        showToast('خروج با موفقیت ثبت شد', '✅');
        updateDashboard(); // Refresh the view
      } else {
        showToast('خطا در ثبت خروج', '❌');
      }
    }

    async function markAsEntry(requestId) {
      const request = allData.find(d => d.__backendId === requestId);
      if (!request) return;

      const now = new Date();
      const entryTime = now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

      const updatedRequest = {
        ...request,
        entryTime: entryTime,
        status: 'completed'
      };

      const result = await window.dataSdk.update(updatedRequest);
      if (result.isOk) {
        showToast('ورود با موفقیت ثبت شد', '✅');
        updateDashboard(); // Refresh the view
      } else {
        showToast('خطا در ثبت ورود', '❌');
      }
    }

    async function deleteMotorcycle(motorcycleId) {
      const motorcycle = allData.find(d => d.__backendId === motorcycleId);
      if (!motorcycle) return;
      
      // Check if motorcycle is in use
      const inUse = allData.some(d => d.type === 'request' && d.motorcycleId === motorcycleId && (d.status === 'pending' || d.status === 'active'));
      if (inUse) {
        showToast('این موتورسیکل در حال استفاده است و قابل حذف نیست', '⚠️');
        return;
      }
      
      const result = await window.dataSdk.delete(motorcycle);
      if (result.isOk) {
        showToast('موتورسیکل با موفقیت حذف شد', '✅');
        updateDashboard(); // Refresh the view
      } else {
        showToast('خطا در حذف موتورسیکل', '❌');
      }
    }

    async function deleteEmployee(employeeId) {
      const employee = allData.find(d => d.__backendId === employeeId);
      if (!employee) return;
      
      // Check if employee has active requests
      const hasActiveRequests = allData.some(d => d.type === 'request' && d.employeeId === employee.employeeId && (d.status === 'pending' || d.status === 'active'));
      if (hasActiveRequests) {
        showToast('این کارمند درخواست فعال دارد و قابل حذف نیست', '⚠️');
        return;
      }
      
      const result = await window.dataSdk.delete(employee);
      if (result.isOk) {
        showToast('کارمند با موفقیت حذف شد', '✅');
        updateDashboard(); // Refresh the view
      } else {
        showToast('خطا در حذف کارمند', '❌');
      }
    }

    function showToast(message, icon = '✅') {
      const toast = document.getElementById('toast');
      document.getElementById('toast-message').textContent = message;
      document.getElementById('toast-icon').textContent = icon;
      toast.classList.add('active');
      setTimeout(() => {
        toast.classList.remove('active');
      }, 3000);
    }

    function filterMotorcycleStatus(filter) {
      currentStatusFilter = filter;
      
      // Update button states
      document.querySelectorAll('[id^="filter-"]').forEach(btn => btn.classList.remove('active-filter'));
      document.getElementById(`filter-${filter}`).classList.add('active-filter');
      
      // Re-render with filter
      const motorcycles = allData.filter(d => d.type === 'motorcycle');
      const requests = allData.filter(d => d.type === 'request');
      renderMotorcycleStatus(motorcycles, requests);
    }
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(event) {
      const departmentDropdown = document.getElementById('department-dropdown');
      const employeeDropdown = document.getElementById('employee-dropdown');
      const motorcycleDropdown = document.getElementById('motorcycle-dropdown');
      
      const departmentSelect = document.getElementById('department-select');
      const employeeSelect = document.getElementById('employee-select');
      const motorcycleSelect = document.getElementById('motorcycle-select');
      
      if (!departmentSelect.contains(event.target) && !departmentDropdown.contains(event.target)) {
        departmentDropdown.classList.add('hidden');
      }
      
      if (!employeeSelect.contains(event.target) && !employeeDropdown.contains(event.target)) {
        employeeDropdown.classList.add('hidden');
      }
      
      if (!motorcycleSelect.contains(event.target) && !motorcycleDropdown.contains(event.target)) {
        motorcycleDropdown.classList.add('hidden');
      }
    });

    document.addEventListener('DOMContentLoaded', initApp);

    (function(){function c(){var b=a.contentDocument||a.contentWindow.document;if(b){var d=b.createElement('script');d.innerHTML="window.__CF$cv$params={r:'99bbf8eb8072d381',t:'MTc2MjY3NzI4MC4wMDAwMDA='};var a=document.createElement('script');a.nonce='';a.src='/cdn-cgi/challenge-platform/scripts/jsd/main.js';document.getElementsByTagName('head')[0].appendChild(a);";b.getElementsByTagName('head')[0].appendChild(d)}}if(document.body){var a=document.createElement('iframe');a.height=1;a.width=1;a.style.position='absolute';a.style.top=0;a.style.left=0;a.style.border='none';a.style.visibility='hidden';document.body.appendChild(a);if('loading'!==document.readyState)c();else if(window.addEventListener)document.addEventListener('DOMContentLoaded',c);else{var e=document.onreadystatechange||function(){};document.onreadystatechange=function(b){e(b);'loading'!==document.readyState&&(document.onreadystatechange=e,c())}}}})();
