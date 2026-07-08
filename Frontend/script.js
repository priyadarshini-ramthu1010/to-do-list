// Base API Configuration
const API_BASE_URL = 'http://127.0.0.1:8000/tasks/';

// Global Application State
let tasks = [];
let activeFilter = 'all';
let activeSort = 'default';

// DOM Element Selectors
const addTaskForm = document.getElementById('add-task-form');
const editTaskForm = document.getElementById('edit-task-form');
const tasksContainer = document.getElementById('tasks-container');
const pendingCountEl = document.getElementById('pending-count');
const completedCountEl = document.getElementById('completed-count');
const btnSeed = document.getElementById('btn-seed');
const filterBtns = document.querySelectorAll('.filter-btn');
const sortSelector = document.getElementById('sort-tasks');

// Modal Elements
const editModal = document.getElementById('edit-modal');
const modalCloseBtn = document.getElementById('modal-close');
const editCancelBtn = document.getElementById('edit-cancel');

// Priority weight dictionary for sorting
const priorityWeights = {
    'High': 3,
    'Medium': 2,
    'Low': 1
};

// Initial setup on load
document.addEventListener('DOMContentLoaded', () => {
    fetchTasks();
    setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
    // Add Task Submit
    addTaskForm.addEventListener('submit', handleAddTaskSubmit);

    // Edit Task Submit
    editTaskForm.addEventListener('submit', handleEditTaskSubmit);

    // Modal Close
    modalCloseBtn.addEventListener('click', closeEditModal);
    editCancelBtn.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeEditModal();
    });

    // Seed Data
    btnSeed.addEventListener('click', seedDemoData);

    // Filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            activeFilter = e.target.getAttribute('data-filter');
            renderTasks();
        });
    });

    // Sorting
    sortSelector.addEventListener('change', (e) => {
        activeSort = e.target.value;
        renderTasks();
    });
}

// Fetch Tasks from API
async function fetchTasks() {
    try {
        const response = await fetch(API_BASE_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        tasks = await response.json();
        renderTasks();
    } catch (error) {
        console.error('Error fetching tasks:', error);
        showToast('Failed to fetch tasks from server.', 'error');
    }
}

// Create a New Task
async function handleAddTaskSubmit(e) {
    e.preventDefault();

    const titleInput = document.getElementById('task-title');
    const descTextarea = document.getElementById('task-desc');
    const prioritySelect = document.getElementById('task-priority');
    const statusSelect = document.getElementById('task-status');

    const taskData = {
        title: titleInput.value,
        description: descTextarea.value,
        priority: prioritySelect.value,
        status: statusSelect.value
    };

    try {
        const response = await fetch(`${API_BASE_URL}add/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Failed to add task');
        }

        const newTask = await response.json();
        tasks.unshift(newTask); // Add to local state list beginning
        
        // Reset form
        titleInput.value = '';
        descTextarea.value = '';
        prioritySelect.value = 'Medium';
        statusSelect.value = 'Pending';

        renderTasks();
        showToast('Task added successfully!', 'success');
    } catch (error) {
        console.error('Error adding task:', error);
        showToast(error.message || 'Failed to add task.', 'error');
    }
}

// Toggle status directly from card checkbox
async function toggleTaskStatus(id, currentStatus) {
    const newStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
    try {
        const response = await fetch(`${API_BASE_URL}update/${id}/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (!response.ok) {
            throw new Error('Failed to update task status');
        }

        const updatedTask = await response.json();
        
        // Update local state
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks[index] = updatedTask;
        }

        renderTasks();
        showToast(`Task marked as ${newStatus}!`, 'success');
    } catch (error) {
        console.error('Error updating status:', error);
        showToast('Failed to update task status.', 'error');
    }
}

// Open Edit Modal
function openEditModal(task) {
    document.getElementById('edit-task-id').value = task.id;
    document.getElementById('edit-task-title').value = task.title;
    document.getElementById('edit-task-desc').value = task.description || '';
    document.getElementById('edit-task-priority').value = task.priority;
    document.getElementById('edit-task-status').value = task.status;

    editModal.classList.add('open');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
}

// Close Edit Modal
function closeEditModal() {
    editModal.classList.remove('open');
    document.body.style.overflow = '';
}

// Save Edited Task
async function handleEditTaskSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('edit-task-id').value;
    const taskData = {
        title: document.getElementById('edit-task-title').value,
        description: document.getElementById('edit-task-desc').value,
        priority: document.getElementById('edit-task-priority').value,
        status: document.getElementById('edit-task-status').value
    };

    try {
        const response = await fetch(`${API_BASE_URL}update/${id}/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Failed to save changes');
        }

        const updatedTask = await response.json();

        // Update local state
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks[index] = updatedTask;
        }

        closeEditModal();
        renderTasks();
        showToast('Task updated successfully!', 'success');
    } catch (error) {
        console.error('Error updating task:', error);
        showToast(error.message || 'Failed to update task.', 'error');
    }
}

// Delete Task
async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
        const response = await fetch(`${API_BASE_URL}delete/${id}/`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Failed to delete task');
        }

        // Remove from local state
        tasks = tasks.filter(t => t.id !== id);

        renderTasks();
        showToast('Task deleted successfully!', 'success');
    } catch (error) {
        console.error('Error deleting task:', error);
        showToast('Failed to delete task.', 'error');
    }
}

// Seed Database with standard test data
async function seedDemoData() {
    try {
        const response = await fetch(`${API_BASE_URL}seed/`, {
            method: 'POST'
        });
        if (!response.ok) {
            throw new Error('Seeding failed');
        }
        const data = await response.json();
        showToast(data.message, 'success');
        fetchTasks(); // Reload tasks
    } catch (error) {
        console.error('Error seeding data:', error);
        showToast('Failed to seed testing data.', 'error');
    }
}

// Render Tasks to UI
function renderTasks() {
    // 1. Calculate counters
    let pendingCount = 0;
    let completedCount = 0;

    tasks.forEach(t => {
        if (t.status === 'Completed') completedCount++;
        else pendingCount++;
    });

    pendingCountEl.textContent = pendingCount;
    completedCountEl.textContent = completedCount;

    // 2. Filter tasks
    let filteredTasks = [...tasks];
    if (activeFilter !== 'all') {
        filteredTasks = filteredTasks.filter(t => t.status === activeFilter);
    }

    // 3. Sort tasks
    if (activeSort === 'priority-desc') {
        filteredTasks.sort((a, b) => priorityWeights[b.priority] - priorityWeights[a.priority]);
    } else if (activeSort === 'priority-asc') {
        filteredTasks.sort((a, b) => priorityWeights[a.priority] - priorityWeights[b.priority]);
    } else if (activeSort === 'title') {
        filteredTasks.sort((a, b) => a.title.localeCompare(b.title));
    }

    // 4. Render HTML
    if (filteredTasks.length === 0) {
        tasksContainer.innerHTML = `
            <div class="empty-state">
                <i data-lucide="inbox" class="empty-icon"></i>
                <h3>No Tasks Found</h3>
                <p>There are no tasks matching the current selection.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }

    tasksContainer.innerHTML = filteredTasks.map(task => {
        const isChecked = task.status === 'Completed' ? 'checked' : '';
        return `
            <div class="task-card glass-card priority-${task.priority} status-${task.status}">
                <div class="task-left-content">
                    <label class="checkbox-container">
                        <input type="checkbox" ${isChecked} onchange="toggleTaskStatus('${task.id}', '${task.status}')">
                        <span class="checkmark"></span>
                    </label>
                    <div class="task-text-block">
                        <div class="task-title-row">
                            <h3>${escapeHTML(task.title)}</h3>
                            <span class="badge badge-${task.priority}">${task.priority}</span>
                            <span class="badge ${task.status === 'Completed' ? 'badge-completed' : 'badge-pending'}">${task.status}</span>
                        </div>
                        <p class="task-desc">${escapeHTML(task.description || 'No description provided.')}</p>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-action btn-action-edit" onclick="handleEditClick('${task.id}')" title="Edit Task">
                        <i data-lucide="edit-2"></i>
                    </button>
                    <button class="btn-action btn-action-delete" onclick="deleteTask('${task.id}')" title="Delete Task">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    // Re-initialize Lucide icons in dynamically inserted html
    lucide.createIcons();
}

// Global click handler helper for Edit button (since onclick needs global functions)
window.handleEditClick = function(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        openEditModal(task);
    }
};

window.toggleTaskStatus = toggleTaskStatus;
window.deleteTask = deleteTask;

// Helper to escape HTML tags
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Toast Notifications Helper
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    
    // Create element
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const iconName = type === 'success' ? 'check-circle' : 'alert-circle';
    
    toast.innerHTML = `
        <i data-lucide="${iconName}"></i>
        <div class="toast-message">${message}</div>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();

    // Trigger sliding animation
    setTimeout(() => {
        toast.classList.add('show');
    }, 50);

    // Fade out and remove
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}
