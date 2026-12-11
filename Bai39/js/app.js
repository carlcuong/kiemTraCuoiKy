
// ======================================
// CLINICCARE - JAVASCRIPT
// ======================================

const STORAGE_KEY = "cliniccare_appointments";

// Lấy dữ liệu từ LocalStorage
function getAppointments() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (error) {
        return [];
    }
}

// Lưu dữ liệu vào LocalStorage
function saveAppointments(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Chống chèn HTML khi hiển thị dữ liệu
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Lấy ngày hiện tại theo định dạng YYYY-MM-DD
function getToday() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Chuyển ngày YYYY-MM-DD thành DDMMYYYY
function formatBookingDate(date) {
    const [year, month, day] = date.split("-");
    return `${day}${month}${year}`;
}

// Tạo mã lịch hẹn duy nhất
function generateBookingCode(date) {
    const appointments = getAppointments();

    let code;

    do {
        const randomNumber = Math.floor(1000 + Math.random() * 9000);
        code = `CC-${randomNumber}-${formatBookingDate(date)}`;
    } while (appointments.some(item => item.id === code));

    return code;
}

// ======================================
// T4 - TẠO MODAL VÀ CÁC TIỆN ÍCH
// ======================================

// ======================================
// GIAO DIỆN ĐẶT LỊCH
// ======================================

const bookingForm = document.getElementById("bookingForm");

if (bookingForm) {
    const dateInput = document.getElementById("date");

    // Không cho chọn ngày quá khứ
    dateInput.min = getToday();

    bookingForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const fullname = document.getElementById("fullname").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const email = document.getElementById("email").value.trim();
        const department = document.getElementById("department").value;
        const date = dateInput.value;
        const time = document.getElementById("time").value;
        const symptoms = document.getElementById("symptoms").value.trim();

        // Kiểm tra thông tin bắt buộc
        if (!fullname || !phone || !email ||
            !department || !date || !time) {
            showError("Vui lòng nhập đầy đủ thông tin!");
            return;
        }

        // Kiểm tra số điện thoại Việt Nam
        const phoneRegex = /^0[0-9]{9}$/;

        if (!phoneRegex.test(phone)) {
            showError("Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0!");
            return;
        }

        // Kiểm tra email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            showError("Email không đúng định dạng!");
            return;
        }

        // Kiểm tra ngày khám
        if (date < getToday()) {
            showError("Không được chọn ngày khám trong quá khứ!");
            return;
        }

        // Kiểm tra giờ khám
        const morning = time >= "08:00" && time <= "11:30";
        const afternoon = time >= "13:30" && time <= "17:00";

        if (!morning && !afternoon) {
            showError("Khung giờ khám không hợp lệ!");
            return;
        }

        // Tạo lịch hẹn
        const appointment = {
            id: generateBookingCode(date),
            fullname: fullname,
            phone: phone,
            email: email,
            department: department,
            date: date,
            time: time,
            symptoms: symptoms,
            status: "Chờ xác nhận",
            createdAt: new Date().toISOString()
        };

        // Lưu LocalStorage
        const appointments = getAppointments();
        appointments.push(appointment);
        saveAppointments(appointments);

        // Hiện modal
        document.getElementById("bookingCode").textContent =
            appointment.id;

        document.getElementById("successModal").classList.add("show");

        bookingForm.reset();
        dateInput.min = getToday();
    });
}

// Đóng modal
const closeModal = document.getElementById("closeModal");

if (closeModal) {
    closeModal.addEventListener("click", function() {
        document.getElementById("successModal").classList.remove("show");
    });
}

// Đóng modal khi bấm ra ngoài
const successModal = document.getElementById("successModal");

if (successModal) {
    successModal.addEventListener("click", function(event) {
        if (event.target === successModal) {
            successModal.classList.remove("show");
        }
    });
}

// Thông báo lỗi bằng hộp thoại tùy chỉnh
function showError(message) {
    let modal = document.getElementById("errorModal");

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "errorModal";
        modal.className = "modal";

        modal.innerHTML = `
            <div class="modal-content">
                <div class="success-icon"
                    style="background:#fee2e2;color:#dc2626">!</div>
                <h2>Thông tin chưa hợp lệ</h2>
                <p id="errorMessage"></p>
                <button class="btn" id="errorClose">Đóng</button>
            </div>
        `;

        document.body.appendChild(modal);

        document.getElementById("errorClose").addEventListener("click", () => {
            modal.classList.remove("show");
        });
    }

    document.getElementById("errorMessage").textContent = message;
    modal.classList.add("show");
}

// ======================================
// GIAO DIỆN QUẢN LÝ LỊCH HẸN
// ======================================

const appointmentList = document.getElementById("appointmentList");

if (appointmentList) {

    const searchInput = document.getElementById("searchInput");
    const sortSelect = document.getElementById("sortSelect");

    // Hiển thị danh sách
    function renderAppointments() {
        let appointments = getAppointments();

        const keyword = searchInput.value.trim().toLowerCase();
        const sort = sortSelect.value;

        // Tìm theo mã lịch hoặc số điện thoại
        appointments = appointments.filter(item => {
            return item.id.toLowerCase().includes(keyword) ||
                   item.phone.includes(keyword);
        });

        // Sắp xếp ngày và giờ khám
        appointments.sort((a, b) => {
            const dateA = `${a.date}T${a.time}`;
            const dateB = `${b.date}T${b.time}`;

            return sort === "asc"
                ? dateA.localeCompare(dateB)
                : dateB.localeCompare(dateA);
        });

        // Cập nhật bảng
        if (appointments.length === 0) {
            appointmentList.innerHTML = "";
            document.getElementById("emptyMessage").style.display = "block";
        } else {
            document.getElementById("emptyMessage").style.display = "none";

            appointmentList.innerHTML = appointments.map(item => `
                <tr>
                    <td><strong>${escapeHTML(item.id)}</strong></td>
                    <td>${escapeHTML(item.fullname)}</td>
                    <td>${escapeHTML(item.phone)}</td>
                    <td>${escapeHTML(item.department)}</td>
                    <td>${escapeHTML(item.date)}</td>
                    <td>${escapeHTML(item.time)}</td>
                    <td>
                        <select class="status-select"
                            data-id="${escapeHTML(item.id)}">
                            <option value="Chờ xác nhận"
                                ${item.status === "Chờ xác nhận" ? "selected" : ""}>
                                Chờ xác nhận
                            </option>

                            <option value="Đã xác nhận"
                                ${item.status === "Đã xác nhận" ? "selected" : ""}>
                                Đã xác nhận
                            </option>

                            <option value="Đã hủy"
                                ${item.status === "Đã hủy" ? "selected" : ""}>
                                Đã hủy
                            </option>
                        </select>
                    </td>
                </tr>
            `).join("");
        }

        updateStatistics();
    }

    // Thống kê số lượng
    function updateStatistics() {
        const appointments = getAppointments();

        document.getElementById("totalCount").textContent =
            appointments.length;

        document.getElementById("pendingCount").textContent =
            appointments.filter(item => item.status === "Chờ xác nhận").length;

        document.getElementById("confirmedCount").textContent =
            appointments.filter(item => item.status === "Đã xác nhận").length;

        document.getElementById("cancelledCount").textContent =
            appointments.filter(item => item.status === "Đã hủy").length;
    }

    // Tìm kiếm
    searchInput.addEventListener("input", renderAppointments);

    // Sắp xếp
    sortSelect.addEventListener("change", renderAppointments);

    // Cập nhật trạng thái lịch hẹn
    appointmentList.addEventListener("change", function(event) {
        if (!event.target.classList.contains("status-select")) return;

        const id = event.target.dataset.id;
        const newStatus = event.target.value;

        const appointments = getAppointments();

        const index = appointments.findIndex(item => item.id === id);

        if (index !== -1) {
            appointments[index].status = newStatus;

            saveAppointments(appointments);
            renderAppointments();
        }
    });

    // Khởi chạy
    renderAppointments();
}
