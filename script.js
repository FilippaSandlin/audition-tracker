const app = document.getElementById('app');
const nav = document.querySelector('nav');
const upFields = [
    { key: 'show', label: 'Show / Production', type: 'text' },
    { key: 'company', label: 'Theatre / Production Company', type: 'text' },
    { key: 'format', label: 'Audition Type', type: 'select', 
        options: ['In-person', 'Self tape', 'Virtual Audition', 'Other'] },
    { key: 'due', label: 'Date / Deadline', type: 'date' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'reqs', label: 'Audition Requirements', type: 'textarea' },
    { key: 'roles', label: 'Character Breakdown', type: 'textarea' },
    { key: 'want', label: 'How important is this audition?', type: 'select', 
        options: ['1', '2', '3', '4', '5']},
    { key: 'effort', label: 'How much preparation/effort is needed?', type: 'select', 
        options: ['1', '2', '3', '4', '5']},
    { key: 'contact', label: 'Contact Information', type: 'textarea' },
    { key: 'url', label: 'URL link', type: 'url' },
];
const logFields = [
    { key: 'show', label: 'Show / Role', type: 'text' },
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'room', label: 'Who was in the room', type: 'textarea' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'material', label: 'Material Performed', type: 'textarea' },
    { key: 'type', label: 'Type of Audition', type: 'select',
        options: ['In-person', 'Self tape', 'Virtual Audition', 'Open Call', 'ECC', 'EPA', 'Callback', 'Other']},
    { key: 'appearance', label: 'What I wore', type: 'textarea' },
    { key: 'feedback', label: 'Thoughts / Feedback', type: 'textarea' },]

let auditions = JSON.parse(localStorage.getItem('auditions')) || []
let editingId = null; 
let auditionLog = JSON.parse(localStorage.getItem('auditionLog')) || [];
let submittingId = null;

function save() {
    localStorage.setItem('auditions', JSON.stringify(auditions));
    localStorage.setItem('auditionLog', JSON.stringify(auditionLog));
}

function esc(text) {
    return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"','&quot;');
}

function buildField(field, value = '') {
    if (field.type === 'textarea') {
        return `<label>${field.label}<textarea name="${field.key}">${esc(value)}</textarea></label>`;
    }
    if (field.type === 'select') {
        const choices = field.options
        .map(o => `<option ${o === value ? 'selected' : ''}>${o}</option>`)
        .join('');
        return `<label>${field.label}<select name="${field.key}">${choices}</select></label>`;
    }
    return `<label>${field.label}<input name="${field.key}" type="${field.type}" value="${esc(value)}"></label>`;
}

function buildForm(fields, values = {}, kind = 'up') {
    const inputs = fields.map(f => buildField(f, values[f.key])).join('');
    return `<form data-kind="${kind}">${inputs}<button>Save audition</button></form>`;
}

function daysLeft(date) {
    if (!date) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0,);
    const due = new Date(date + 'T00:00');
    return Math.round((due - today) / 86400000);
}

function score(a) {
    const left = daysLeft(a.due);
    if (left !== null && left < 0) return -1; // date has passed

    const spare = left === null ? 99 : left - Number(a.effort);

    let urgency = 1;
    if (spare <= 1) urgency = 5;
    else if (spare <= 4) urgency = 4;
    else if (spare <= 10) urgency = 3;
    else if (spare <= 21) urgency = 2;
    
    return Number(a.want) * 2 + urgency * 2;
}

function buildDetails(entry, fields) {
    return fields
    .filter(f => entry[f.key]) // skip blank answers
    .map(f => `<p><strong>${f.label}:</strong> ${entry[f.key]}</p>`)
    .join('');
}

function buildList() {
    if (auditions.length === 0) {
        return '<p>No auditions yet.</p>';
    }
    
    const ranked = [...auditions].sort((a, b) => score(b) - score(a));

    return ranked.map(a => {
        const left = daysLeft(a.due);
        const when = left === null ? 'No deadline given' : left < 0 ? 'Date passed' : `${left} days left`;
        return `<article data-id="${a.id}">
        <div>
            <h3>${a.show}</h3>
            <p>${a.company}</p><
        </div>
        <div class="side">
            <p>${when}</p>
            <button data-action="submit">I submitted!</button>
        </div>
        <details>
            <summary>More info</summary>
            ${buildDetails(a, upFields)}
            <button data-action="delete">Delete</button>
            <button data-action="edit">Edit</button>
        </details>
        </article>`;
    }
    ).join('');
}

function buildLog() {
    if (auditionLog.length === 0) {
        return '<p>Nothing logged yet.</p>';
    }
    
    return auditionLog.map(entry => {
        return `<article data-id="${entry.id}">
        <div>
            <h3>${entry.show}</h3>
        </div>
        <div class="side">
            <p>${entry.date}</p>
            <p>${entry.type}</p>
        </div>
        <details>
            <summary>More info</summary>
            ${buildDetails(entry, logFields)}
            <button data-action="deleteLog">Delete</button>
            <button data-action="editLog">Edit</button>
        </details>
        </article>`;
    }
    ).join('');
}

function show(view) {
    if (view === 'up') {
        app.innerHTML = '<h2>Upcoming</h2>' + buildList();
    } else if ( view === 'log') {
        app.innerHTML = '<h2>Audition log</h2><button data-action="newLog">Log another audition</button>' + buildLog();
    } else if ( view === 'add') {
        app.innerHTML = '<h2>Add audition</h2>' + buildForm(upFields);
    }

    nav.querySelectorAll('button').forEach(function (button) {
        button.setAttribute('aria-pressed', button.dataset.view === view);
    });
}

nav.addEventListener('click', function (event) {
    const view = event.target.dataset.view;
    if (view) {
        editingId = null;
        submittingId = null;
        show(view);
    }  
});

app.addEventListener('submit', function (event) {
    event.preventDefault(); // stop the page reloading
    const entry = Object.fromEntries(new FormData(event.target));
    if (event.target.dataset.kind === 'log') {
        if (editingId) {
            Object.assign(auditionLog.find(e => e.id === editingId), entry);
        } else {
            entry.id = Date.now();
            auditionLog.push(entry);
            auditions = auditions.filter(a => a.id !== submittingId);
        }
        editingId = null;
        submittingId = null;
        save ();
        show('log');
        return;
    }
    if (editingId) {
        const original = auditions.find(a => a.id === editingId);
        Object.assign(original, entry);
    } else {
        entry.id = Date.now();
        auditions.push(entry);
    }
    editingId = null;
    save();
    show('up');
})

function confirmed(button, warning = 'Click again to delete') {
    if (button.dataset.sure) return true;

    const original = button.textContent;
    button.dataset.sure = 'yes';
    button.textContent = warning;

    setTimeout(function () {
        delete button.dataset.sure;
        button.textContent = original;
    }, 4000);

    return false;
}

app.addEventListener('click', function (event) {
    const action = event.target.dataset.action;
    if (!action) return; 

    if (action === 'newLog') {
        editingId = null;
        submittingId = null;
        app.innerHTML = '<h2>Log an audition</h2>' + buildForm(logFields, {}, 'log');
        return;
    }

    const card = event.target.closest('article');
    const id = Number(card.dataset.id);

    if (action === 'editLog') {
        const entry = auditionLog.find(e => e.id === id);
        editingId = id;
        submittingId = null;
        app.innerHTML = '<h2>Edit log entry</h2>' + buildForm(logFields, entry, 'log');
    }

    if (action === 'deleteLog') {
        if (!confirmed(event.target)) return;
        auditionLog = auditionLog.filter(e => e.id !== id);
        save();
        show('log');
    }

    if (action === 'edit') {
        const audition = auditions.find(a => a.id === id);
        editingId = audition.id;
        app.innerHTML = '<h2>Edit audition</h2>' + buildForm(upFields, audition);
    }

    if (action === 'delete') {
        if (!confirmed(event.target)) return;
        auditions = auditions.filter(a => a.id !== id);
        save();
        show('up');
    }

    if (action === 'submit') {
        const a = auditions.find(a => a.id === id);
        submittingId = id;
        editingId = null;
        show('log');
        app.innerHTML = '<h2>Log this audition</h2>' + buildForm(logFields, {
            show: a.show,
            date: new Date().toLocaleDateString('en-CA'),
            location: a.location,
            type: a.format,
        }, 'log');
    }
});

show('up');

const fileInput = document.getElementById('file');

document.getElementById('export').addEventListener('click', function (){
    const text = JSON.stringify({ auditions, auditionLog });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    link.download = 'audition-backup.json';
    link.click();
});

document.getElementById('import').addEventListener('click', function (event) {
    if (!confirmed(event.target, 'Click again to replace your data')) return;
    fileInput.click();
});

fileInput.addEventListener('change', async function () {
    const backup = JSON.parse(await fileInput.files[0].text());
    fileInput.value = '';

    if (!Array.isArray(backup.auditions) || !Array.isArray(backup.auditionLog)) return;
    auditions = backup.auditions;
    auditionLog = backup.auditionLog;
    save();
    show('up');
});

document.getElementById('pdf').addEventListener('click', function () {
    const pdf = new window.jspdf.jsPDF({ unit: 'pt'});
    let y = 50;

    function write(text) {
        pdf.splitTextToSize(String(text), 500).forEach(line => {
            if (y > 780) { pdf.addPage(); y = 50; }
            pdf.text(line, 50, y);
            y += 20;
        });
    }

    function writeSection (title, entries, fields) {
        write(title);
        entries.forEach(entry => {
            y += 15;
            fields.filter(f => entry[f.key])
            .forEach(f => write(`${f.label}: ${entry[f.key]}`));
        });
        y += 30;
    }
    writeSection('UPCOMING AUDITIONS', auditions, upFields);
    writeSection('AUDITION LOG', auditionLog, logFields);
    pdf.save('auditions.pdf');
});