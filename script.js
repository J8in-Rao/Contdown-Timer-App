document.addEventListener('DOMContentLoaded', () => {
    const timerNameInput = document.getElementById('timerName');
    const addTimerButton = document.getElementById('addTimerButton');
    const timersContainer = document.getElementById('timersContainer');
    const alarmSound = document.getElementById('alarmSound');
    const tabLinks = document.querySelectorAll('.tab-link');
    const tabContents = document.querySelectorAll('.tab-content');
    const toggleFormBtn = document.getElementById('toggle-form-btn');
    const addTimerWrapper = document.getElementById('add-timer-wrapper');

    let timers = [];
    let timerIdCounter = 0;
    let activeTab = 'by-duration';

    function updateToggleButtonText() {
        const isCollapsed = addTimerWrapper.classList.contains('collapsed');
        if (isCollapsed) {
            toggleFormBtn.textContent = timers.length === 0 ? 'Add First Countdown' : 'Add New Countdown';
        } else {
            toggleFormBtn.textContent = 'Cancel';
        }
    }

    // --- Event Delegation for Timer Controls ---
    timersContainer.addEventListener('click', (e) => {
        const target = e.target;
        const timerElement = target.closest('.timer-container');
        if (!timerElement) return;
        const timerId = parseInt(timerElement.dataset.timerId);

        if (target.classList.contains('delete-btn')) {
            handleDelete(timerId, timerElement);
        } else if (target.classList.contains('edit-btn')) {
            handleEdit(timerId, timerElement);
        } else if (target.classList.contains('save-edit-btn')) {
            handleSave(timerId, timerElement);
        } else if (target.classList.contains('cancel-edit-btn')) {
            cancelEdit(timerElement);
        }
    });

    function handleDelete(timerId, timerElement) {
        if (confirm('Are you sure you want to delete this countdown?')) {
            timers = timers.filter(timer => timer.id !== timerId);
            saveTimers();
            timerElement.remove();
            updateToggleButtonText();
        }
    }

    function handleEdit(timerId, timerElement) {
        const timer = timers.find(t => t.id === timerId);
        if (!timer) return;

        timerElement.classList.add('editing');
        const editForm = timerElement.querySelector('.edit-form');
        const localDateTime = new Date(timer.targetDate.getTime() - (timer.targetDate.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);

        editForm.innerHTML = `
            <input type="text" class="edit-name" value="${timer.name}">
            <input type="datetime-local" class="edit-date" value="${localDateTime}">
            <button class="save-edit-btn">Save</button>
            <button class="cancel-edit-btn">Cancel</button>
        `;
    }

    function handleSave(timerId, timerElement) {
        const newName = timerElement.querySelector('.edit-name').value.trim();
        const newDateValue = timerElement.querySelector('.edit-date').value;

        if (!newName) { alert('Please enter a name.'); return; }
        if (!newDateValue) { alert('Please select a date and time.'); return; }

        const newTargetDate = new Date(newDateValue);
        if (isNaN(newTargetDate) || newTargetDate < new Date()) {
            alert('Please select a valid future date and time.');
            return;
        }

        const timer = timers.find(t => t.id === timerId);
        if (timer) {
            timer.name = newName;
            timer.targetDate = newTargetDate;
            saveTimers();
            timerElement.querySelector('.timer-header h2').textContent = newName;
        }
        
        cancelEdit(timerElement);
    }

    function cancelEdit(timerElement) {
        timerElement.classList.remove('editing');
        timerElement.querySelector('.edit-form').innerHTML = '';
    }

    // --- Core Application Logic ---

    toggleFormBtn.addEventListener('click', () => {
        addTimerWrapper.classList.toggle('collapsed');
        updateToggleButtonText();
    });

    tabLinks.forEach(tab => {
        tab.addEventListener('click', () => {
            activeTab = tab.dataset.tab;
            tabLinks.forEach(link => link.classList.remove('active'));
            tab.classList.add('active');
            tabContents.forEach(content => content.classList.remove('active'));
            document.getElementById(activeTab).classList.add('active');
        });
    });

    function saveTimers() {
        localStorage.setItem('countdownTimers', JSON.stringify(timers));
    }

    function loadTimers() {
        const storedTimers = localStorage.getItem('countdownTimers');
        if (storedTimers) {
            timers = JSON.parse(storedTimers);
            timers.forEach(timer => {
                timer.targetDate = new Date(timer.targetDate);
                if (timer.id >= timerIdCounter) timerIdCounter = timer.id + 1;
                addTimerToDOM(timer);
            });
        }
    }

    addTimerButton.addEventListener('click', () => {
        const name = timerNameInput.value.trim();
        if (name === "") { alert("Please enter a name for the countdown."); return; }

        let targetDate;
        if (activeTab === 'by-date') {
            const targetDateInput = document.getElementById('targetDate');
            if (!targetDateInput.value) { alert("Please select a valid date and time."); return; }
            targetDate = new Date(targetDateInput.value);
        } else {
            const days = parseInt(document.getElementById('days-input').value) || 0;
            const hours = parseInt(document.getElementById('hours-input').value) || 0;
            const minutes = parseInt(document.getElementById('minutes-input').value) || 0;
            const seconds = parseInt(document.getElementById('seconds-input').value) || 0;
            const totalMilliseconds = (days * 86400000) + (hours * 3600000) + (minutes * 60000) + (seconds * 1000);
            if (totalMilliseconds <= 0) { alert("Please enter a valid duration."); return; }
            targetDate = new Date(new Date().getTime() + totalMilliseconds);
        }

        if (isNaN(targetDate) || targetDate < new Date()) {
            alert("Please select a future date and time or a valid duration.");
            return;
        }

        const timer = { id: timerIdCounter++, name: name, targetDate: targetDate };
        timers.push(timer);
        addTimerToDOM(timer);
        saveTimers();
        updateToggleButtonText();
        timerNameInput.value = '';
    });

    function addTimerToDOM(timer) {
        const timerElement = document.createElement('div');
        timerElement.classList.add('timer-container', 'new');
        timerElement.setAttribute('data-timer-id', timer.id);
        timerElement.innerHTML = `
            <div class="timer-header">
                <h2>${timer.name}</h2>
                <div class="timer-controls">
                    <button class="edit-btn">Edit</button>
                    <button class="delete-btn">Delete</button>
                </div>
            </div>
            <div class="countdown-display">
                <div><span id="days-${timer.id}">00</span><p>Days</p></div>
                <div><span id="hours-${timer.id}">00</span><p>Hours</p></div>
                <div><span id="minutes-${timer.id}">00</span><p>Minutes</p></div>
                <div><span id="seconds-${timer.id}">00</span><p>Seconds</p></div>
            </div>
            <div id="message-${timer.id}" class="message"></div>
            <div class="edit-form"></div>`;
        timersContainer.appendChild(timerElement);
        setTimeout(() => timerElement.classList.remove('new'), 500);
    }

    function updateTimers() {
        const isEditing = document.querySelector('.timer-container.editing');
        if (!isEditing) {
            timers.sort((a, b) => a.targetDate - b.targetDate);
            timers.forEach(timer => {
                const timerElement = document.querySelector(`[data-timer-id='${timer.id}']`);
                if (timerElement) timersContainer.appendChild(timerElement);
            });
        }

        timers.forEach(timer => {
            const now = new Date();
            const timeDifference = timer.targetDate - now;
            const timerElement = document.querySelector(`[data-timer-id='${timer.id}']`);
            if (!timerElement) return;

            const secondsSpan = document.getElementById(`seconds-${timer.id}`);
            if (secondsSpan) secondsSpan.style.animationPlayState = 'running';

            if (timeDifference <= 0) {
                if (!timerElement.classList.contains('finished')) {
                    timerElement.classList.add('finished');
                    alarmSound.play();
                    if (secondsSpan) secondsSpan.style.animationPlayState = 'paused';
                }
                document.getElementById(`days-${timer.id}`).textContent = '00';
                document.getElementById(`hours-${timer.id}`).textContent = '00';
                document.getElementById(`minutes-${timer.id}`).textContent = '00';
                document.getElementById(`seconds-${timer.id}`).textContent = '00';
                document.getElementById(`message-${timer.id}`).textContent = "Time's up!";
                return;
            }

            const days = Math.floor(timeDifference / 86400000);
            const hours = Math.floor((timeDifference % 86400000) / 3600000);
            const minutes = Math.floor((timeDifference % 3600000) / 60000);
            const seconds = Math.floor((timeDifference % 60000) / 1000);

            document.getElementById(`days-${timer.id}`).textContent = String(days).padStart(2, '0');
            document.getElementById(`hours-${timer.id}`).textContent = String(hours).padStart(2, '0');
            document.getElementById(`minutes-${timer.id}`).textContent = String(minutes).padStart(2, '0');
            document.getElementById(`seconds-${timer.id}`).textContent = String(seconds).padStart(2, '0');
        });
    }

    loadTimers();
    updateToggleButtonText();
    setInterval(updateTimers, 1000);
});