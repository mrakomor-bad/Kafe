let coffees = JSON.parse(localStorage.getItem('coffees')) || [];
let currentRating = 5;
let coffeeChart = null;

let activeFilters = { rating: 'all', roastery: 'all', process: 'all', variety: 'all' };

const modal = document.getElementById('coffeeModal');
const openModalBtn = document.getElementById('openModalBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importInput = document.getElementById('importInput');
const coffeeForm = document.getElementById('coffeeForm');
const coffeeList = document.getElementById('coffeeList');
const emptyState = document.getElementById('emptyState');
const emptyStateText = document.getElementById('emptyStateText');
const starRatingInput = document.getElementById('starRatingInput');

const modalTitle = document.getElementById('modalTitle');
const submitBtn = document.getElementById('submitBtn');
const editIndexInput = document.getElementById('editIndex');

const filterRating = document.getElementById('filterRating');
const filterRoastery = document.getElementById('filterRoastery');
const filterProcess = document.getElementById('filterProcess');
const filterVariety = document.getElementById('filterVariety');

const suggestRoasteries = document.getElementById('suggestRoasteries');
const suggestVarieties = document.getElementById('suggestVarieties');
const suggestProcesses = document.getElementById('suggestProcesses');
const suggestMethods = document.getElementById('suggestMethods');

filterRating.addEventListener('change', (e) => { activeFilters.rating = e.target.value; renderCoffees(); });
filterRoastery.addEventListener('change', (e) => { activeFilters.roastery = e.target.value; renderCoffees(); });
filterProcess.addEventListener('change', (e) => { activeFilters.process = e.target.value; renderCoffees(); });
filterVariety.addEventListener('change', (e) => { activeFilters.variety = e.target.value; renderCoffees(); });

openModalBtn.addEventListener('click', () => {
    resetForm();
    modalTitle.innerText = "Nová káva";
    submitBtn.innerText = "Uložit kávu";
    editIndexInput.value = "-1";
    document.getElementById('coffeeDate').value = new Date().toISOString().split('T')[0];
    modal.classList.add('open');
});

closeModalBtn.addEventListener('click', () => modal.classList.remove('open'));

// EXPORT
exportBtn.addEventListener('click', () => {
    if (coffees.length === 0) {
        alert('Nemáš uložené žádné kávy k exportu.');
        return;
    }
    const headers = ['Nazev', 'Prazirna', 'Datum', 'Odruda', 'Zpracovani', 'Metoda', 'Cena', 'Hodnoceni', 'Poznamky'];
    const rows = coffees.map(c => [
        c.name || '', c.roastery || '', c.date || '', c.variety || '', c.process || '', c.method || '', c.price || '', c.rating || '', (c.notes || '').replace(/\r?\n|\r/g, " ")
    ]);
    let csvContent = headers.join(';') + '\n';
    rows.forEach(rowArray => {
        const row = rowArray.map(val => {
            let stringVal = String(val);
            if (stringVal.includes(';') || stringVal.includes('"')) {
                stringVal = stringVal.replace(/"/g, '""');
                return `"${stringVal}"`;
            }
            return stringVal;
        });
        csvContent += row.join(';') + '\n';
    });
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", `Kavovy_Denik_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

// IMPORT
importBtn.addEventListener('click', () => importInput.click());
importInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => processCsvData(event.target.result);
    reader.readAsText(file, 'UTF-8');
    importInput.value = '';
});

function processCsvData(text) {
    try {
        const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
        if (lines.length <= 1) { alert('Soubor neobsahuje data.'); return; }
        if (lines[0].startsWith('\uFEFF')) lines[0] = lines[0].substring(1);
        let importedCount = 0;

        for (let i = 1; i < lines.length; i++) {
            let values = []; let insideQuote = false; let currentVal = '';
            for (let char of lines[i]) {
                if (char === '"') insideQuote = !insideQuote;
                else if (char === ';' && !insideQuote) { values.push(currentVal.trim()); currentVal = ''; }
                else currentVal += char;
            }
            values.push(currentVal.trim());
            if (values.length < 2 || values[0] === '') continue;
            const clean = (val) => val.replace(/^"|"$/g, '').replace(/""/g, '"');

            coffees.unshift({
                name: clean(values[0]), roastery: clean(values[1]), date: clean(values[2] || new Date().toISOString().split('T')[0]),
                variety: clean(values[3]), process: clean(values[4]), method: clean(values[5]), price: clean(values[6]),
                rating: parseInt(values[7]) || 5, notes: clean(values[8])
            });
            importedCount++;
        }
        if (importedCount > 0) {
            localStorage.setItem('coffees', JSON.stringify(coffees));
            renderCoffees();
            alert(`Úspěšně naimportováno ${importedCount} káv!`);
        }
    } catch (e) { alert('Chyba při parsování CSV.'); }
}

starRatingInput.addEventListener('click', (e) => {
    if (e.target.matches('span')) {
        currentRating = parseInt(e.target.getAttribute('data-value'));
        updateFormStars(currentRating);
    }
});

function updateFormStars(rating) {
    const stars = starRatingInput.querySelectorAll('span');
    stars.forEach(star => {
        star.classList.toggle('active', parseInt(star.getAttribute('data-value')) <= rating);
    });
}

function resetForm() {
    coffeeForm.reset();
    currentRating = 5;
    updateFormStars(5);
}

function rebuildUiOptions() {
    const uniqueRoasteries = new Set(); const uniqueProcesses = new Set(); const uniqueVarieties = new Set(); const uniqueMethods = new Set();
    coffees.forEach(c => {
        if (c.roastery?.trim()) uniqueRoasteries.add(c.roastery.trim());
        if (c.process?.trim()) uniqueProcesses.add(c.process.trim());
        if (c.variety?.trim()) uniqueVarieties.add(c.variety.trim());
        if (c.method?.trim()) uniqueMethods.add(c.method.trim());
    });

    suggestRoasteries.innerHTML = ''; Array.from(uniqueRoasteries).sort().forEach(v => suggestRoasteries.innerHTML += `<option value="${escapeHtml(v)}">`);
    suggestVarieties.innerHTML = ''; Array.from(uniqueVarieties).sort().forEach(v => suggestVarieties.innerHTML += `<option value="${escapeHtml(v)}">`);
    suggestProcesses.innerHTML = ''; Array.from(uniqueProcesses).sort().forEach(v => suggestProcesses.innerHTML += `<option value="${escapeHtml(v)}">`);
    suggestMethods.innerHTML = ''; Array.from(uniqueMethods).sort().forEach(v => suggestMethods.innerHTML += `<option value="${escapeHtml(v)}">`);

    filterRoastery.innerHTML = '<option value="all">Všechny pražírny</option>';
    Array.from(uniqueRoasteries).sort((a,b)=>a.localeCompare(b)).forEach(r => {
        filterRoastery.innerHTML += `<option value="${escapeHtml(r)}" ${activeFilters.roastery===r?'selected':''}>${escapeHtml(r)}</option>`;
    });
    filterProcess.innerHTML = '<option value="all">Všechna zpracování</option>';
    Array.from(uniqueProcesses).sort((a,b)=>a.localeCompare(b)).forEach(p => {
        filterProcess.innerHTML += `<option value="${escapeHtml(p)}" ${activeFilters.process===p?'selected':''}>${escapeHtml(p)}</option>`;
    });
    filterVariety.innerHTML = '<option value="all">Všechny odrůdy</option>';
    Array.from(uniqueVarieties).sort((a,b)=>a.localeCompare(b)).forEach(v => {
        filterVariety.innerHTML += `<option value="${escapeHtml(v)}" ${activeFilters.variety===v?'selected':''}>${escapeHtml(v)}</option>`;
    });
}

function updateStatsAndCharts(filteredCoffees) {
    document.getElementById('statCount').innerText = filteredCoffees.length;
    
    if (filteredCoffees.length === 0) {
        document.getElementById('statRating').innerText = "0.0";
        document.getElementById('statMethod').innerText = "-";
        document.getElementById('processPills').innerText = "-";
        initChart([], []);
        return;
    }

    const totalRating = filteredCoffees.reduce((sum, c) => sum + c.rating, 0);
    document.getElementById('statRating').innerText = (totalRating / filteredCoffees.length).toFixed(1);

    const methods = {}; const processes = {};
    filteredCoffees.forEach(c => {
        if (c.method) { const m = c.method.trim(); methods[m] = (methods[m] || 0) + 1; }
        if (c.process) { const p = c.process.trim(); processes[p] = (processes[p] || 0) + 1; }
    });
    
    let topMethod = "-"; let maxM = 0;
    for (let m in methods) { if (methods[m] > maxM) { maxM = methods[m]; topMethod = m; } }
    document.getElementById('statMethod').innerText = topMethod;

    const pillsBox = document.getElementById('processPills');
    pillsBox.innerHTML = '';
    const sortedProc = Object.entries(processes).sort((a,b) => b[1] - a[1]).slice(0, 3);
    if (sortedProc.length === 0) pillsBox.innerText = "-";
    sortedProc.forEach(([name, count]) => {
        pillsBox.innerHTML += `<span class="process-pill">${escapeHtml(name)} (${count}x)</span>`;
    });

    const chartData = [...filteredCoffees]
        .filter(c => c.date)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(-7);

    const labels = chartData.map(c => c.name.substring(0, 10) + (c.name.length > 10 ? '..' : ''));
    const ratings = chartData.map(c => c.rating);
    initChart(labels, ratings);
}

function initChart(labels, data) {
    const ctx = document.getElementById('coffeeChart').getContext('2d');
    if (coffeeChart) coffeeChart.destroy();
    if(labels.length === 0) Chart.defaults.set('plugins.legend', { display: false });

    coffeeChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Hodnocení', data: data, borderColor: '#ddb892', backgroundColor: 'rgba(221, 184, 146, 0.15)', borderWidth: 3, tension: 0.3, fill: true, pointBackgroundColor: '#fff', pointRadius: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { min: 1, max: 5, ticks: { stepSize: 1, color: '#b5a499', font: { size: 10 } }, grid: { color: 'rgba(230, 204, 178, 0.1)' } },
                x: { ticks: { color: '#b5a499', font: { size: 9 } }, grid: { display: false } }
            }
        }
    });
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('cs-CZ');
}

function renderCoffees() {
    rebuildUiOptions();
    const filteredCoffees = coffees.filter(coffee => {
        return (activeFilters.rating === 'all' || coffee.rating === parseInt(activeFilters.rating)) &&
               (activeFilters.roastery === 'all' || coffee.roastery?.trim() === activeFilters.roastery) &&
               (activeFilters.process === 'all' || coffee.process?.trim() === activeFilters.process) &&
               (activeFilters.variety === 'all' || coffee.variety?.trim() === activeFilters.variety);
    });

    updateStatsAndCharts(filteredCoffees);
    coffeeList.innerHTML = '';
    
    if (coffees.length === 0) {
        emptyState.style.display = 'block';
        emptyStateText.innerHTML = "Zatím tu není žádná káva.<br>Klepni na + a začni svou kávovou cestu!";
        return;
    } else if (filteredCoffees.length === 0) {
        emptyState.style.display = 'block';
        emptyStateText.innerHTML = "Žádný drahokam neodpovídá filtru. ☕";
        return;
    } else { emptyState.style.display = 'none'; }

    filteredCoffees.forEach((coffee) => {
        const originalIndex = coffees.indexOf(coffee);
        const card = document.createElement('div');
        card.className = 'coffee-card';
        let starsHtml = '';
        for (let i = 1; i <= 5; i++) {
            starsHtml += `<span class="material-symbols-rounded" style="font-size:16px; ${i <= coffee.rating ? 'color:#ddb892;' : 'color:rgba(230, 204, 178, 0.15);'}">star</span>`;
        }
        card.innerHTML = `
            <div class="card-header">
                <div>
                    <div class="card-title">${escapeHtml(coffee.name)}</div>
                    ${coffee.roastery ? `<div class="card-roastery">${escapeHtml(coffee.roastery)}</div>` : ''}
                    <div class="card-stars">${starsHtml}</div>
                </div>
            </div>
            <div class="card-details">
                ${coffee.date ? `<div class="badge"><span class="material-symbols-rounded" style="font-size:13px">calendar_today</span>${formatDate(coffee.date)}</div>` : ''}
                ${coffee.method ? `<div class="badge"><span class="material-symbols-rounded" style="font-size:13px">coffee_maker</span>${escapeHtml(coffee.method)}</div>` : ''}
                ${coffee.process ? `<div class="badge"><span class="material-symbols-rounded" style="font-size:13px">hourglass_empty</span>${escapeHtml(coffee.process)}</div>` : ''}
                ${coffee.variety ? `<div class="badge"><span class="material-symbols-rounded" style="font-size:13px">grain</span>${escapeHtml(coffee.variety)}</div>` : ''}
                ${coffee.price ? `<div class="badge"><span class="material-symbols-rounded" style="font-size:13px">payments</span>${escapeHtml(coffee.price)}</div>` : ''}
            </div>
            ${coffee.notes ? `<div class="card-notes">${escapeHtml(coffee.notes).replace(/\n/g, '<br>')}</div>` : ''}
            <div class="actions">
                <button class="action-btn edit-btn" onclick="openEditModal(${originalIndex})"><span class="material-symbols-rounded" style="font-size: 20px">edit_note</span></button>
                <button class="action-btn delete-btn" onclick="deleteCoffee(${originalIndex})"><span class="material-symbols-rounded" style="font-size: 20px">delete_forever</span></button>
            </div>
        `;
        coffeeList.appendChild(card);
    });
}

coffeeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const coffeeData = {
        name: document.getElementById('coffeeName').value.trim(),
        roastery: document.getElementById('coffeeRoastery').value.trim(),
        date: document.getElementById('coffeeDate').value,
        variety: document.getElementById('coffeeVariety').value.trim(),
        process: document.getElementById('coffeeProcess').value.trim(),
        method: document.getElementById('coffeeMethod').value.trim(),
        price: document.getElementById('coffeePrice').value.trim(),
        rating: currentRating,
        notes: document.getElementById('coffeeNotes').value.trim()
    };

    const editIndex = parseInt(editIndexInput.value);
    if (editIndex === -1) coffees.unshift(coffeeData);
    else coffees[editIndex] = coffeeData;

    localStorage.setItem('coffees', JSON.stringify(coffees));
    renderCoffees();
    modal.classList.remove('open');
});

window.openEditModal = function(index) {
    const coffee = coffees[index];
    modalTitle.innerText = "Upravit kávu";
    submitBtn.innerText = "Uložit změny";
    editIndexInput.value = index;

    document.getElementById('coffeeName').value = coffee.name;
    document.getElementById('coffeeRoastery').value = coffee.roastery || '';
    document.getElementById('coffeeDate').value = coffee.date || '';
    document.getElementById('coffeeVariety').value = coffee.variety || '';
    document.getElementById('coffeeProcess').value = coffee.process || '';
    document.getElementById('coffeeMethod').value = coffee.method || '';
    document.getElementById('coffeePrice').value = coffee.price || '';
    
    currentRating = coffee.rating;
    updateFormStars(currentRating);
    document.getElementById('coffeeNotes').value = coffee.notes || '';
    modal.classList.add('open');
};

window.deleteCoffee = function(index) {
    if (confirm('Opravdu chcete smazat toto hodnocení?')) {
        coffees.splice(index, 1);
        localStorage.setItem('coffees', JSON.stringify(coffees));
        renderCoffees();
    }
};

function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

renderCoffees();