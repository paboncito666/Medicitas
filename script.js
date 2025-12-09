/* MediCitas — UI mejorada + persistencia localStorage */

/* ---------- Storage keys & init ---------- */
const STORAGE_USERS = 'medicitas_users_v1';
const STORAGE_APPTS = 'medicitas_appts_v1';
const STORAGE_OFFICES = 'medicitas_offices_v1';

let usuarios = JSON.parse(localStorage.getItem(STORAGE_USERS) || '[]');
let citas = JSON.parse(localStorage.getItem(STORAGE_APPTS) || '[]');
let offices = JSON.parse(localStorage.getItem(STORAGE_OFFICES) || '[]');

function saveAll(){
  localStorage.setItem(STORAGE_USERS, JSON.stringify(usuarios));
  localStorage.setItem(STORAGE_APPTS, JSON.stringify(citas));
  localStorage.setItem(STORAGE_OFFICES, JSON.stringify(offices));
}

/* ---------- Simple router (show/hide sections) ---------- */
function goTo(id){
  document.querySelectorAll('main > section').forEach(s => s.classList.add('hidden'));
  const el = document.getElementById(id);
  if(el) el.classList.remove('hidden');
  // scroll top for UX
  window.scrollTo({ top: 0, behavior: 'smooth' });
  // render dynamic bits for each view
  if(id === 'pacientePanel') renderAppointments();
  if(id === 'adminPanel') {
    renderOffices();
    renderStats();
  }
}

/* ---------- Toast ---------- */
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg = 'Hecho', timeout = 2600){
  if(toastTimer) clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  toastTimer = setTimeout(()=> toastEl.classList.add('hidden'), timeout);
}

/* ---------- Registration & Login ---------- */
const formRegister = document.getElementById('formRegister');
const formLogin = document.getElementById('formLogin');

formRegister.addEventListener('submit', (e) => {
  e.preventDefault();
  const type = document.getElementById('regType').value;
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const pass = document.getElementById('regPass').value;

  if(!email || pass.length < 6){ alert('Completa campos válidos (contraseña >= 6)'); return; }

  if(usuarios.some(u => u.email === email)){
    alert('Ya existe una cuenta con ese correo');
    return;
  }

  usuarios.push({ id: Date.now(), type, email, pass });
  saveAll();
  showToast('Cuenta creada ✅');
  formRegister.reset();
  goTo('login');
});

formLogin.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('logEmail').value.trim().toLowerCase();
  const pass = document.getElementById('logPass').value;
  const user = usuarios.find(u => u.email === email && u.pass === pass);
  if(!user){ alert('Credenciales incorrectas'); return; }

  // Save user session in memory (simplified)
  window._medicitas_current = user;
  showToast(`Bienvenido ${user.type === 'admin' ? 'Administrador' : 'Paciente'}`);
  formLogin.reset();
  if(user.type === 'paciente'){
    goTo('pacientePanel');
  } else {
    goTo('adminPanel');
  }
});

/* ---------- Appointments (patient) ---------- */
const formBook = document.getElementById('formBook');
formBook.addEventListener('submit', (e) => {
  e.preventDefault();
  const especialidad = document.getElementById('especialidad').value;
  const fecha = document.getElementById('fecha').value;
  const hora = document.getElementById('hora').value;

  if(!fecha || !hora){ alert('Selecciona fecha y hora'); return; }

  // Optional: check collision (same date+time)
  const collision = citas.some(c => c.fecha === fecha && c.hora === hora && c.especialidad === especialidad);
  if(collision){
    if(!confirm('Ya existe una cita en ese horario para la misma especialidad. ¿Deseas igualmente reservar?')) return;
  }

  const user = window._medicitas_current || { email: 'anon' };
  const newApt = { id: Date.now(), especialidad, fecha, hora, paciente: user.email };
  citas.unshift(newApt);
  saveAll();
  formBook.reset();
  renderAppointments();
  renderStats();
  showToast('Cita reservada ✅');
});

/* render appointments for current patient (or all if admin) */
function renderAppointments(){
  const list = document.getElementById('appointmentsList');
  list.innerHTML = '';
  const current = (window._medicitas_current && window._medicitas_current.email) ? window._medicitas_current.email : null;
  const filtered = current ? citas.filter(c => c.paciente === current) : citas;
  if(filtered.length === 0){
    list.innerHTML = `<p class="muted">No hay citas programadas.</p>`;
    return;
  }
  filtered.forEach(a => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `<div>
        <strong>${a.especialidad}</strong>
        <div class="meta">${a.fecha} • ${a.hora}</div>
      </div>
      <div>
        <button class="btn btn-ghost" onclick="cancelAppointment(${a.id})">Cancelar</button>
      </div>`;
    list.appendChild(div);
  });
}

/* cancel appointment */
function cancelAppointment(id){
  if(!confirm('¿Confirmas cancelar la cita?')) return;
  citas = citas.filter(c => c.id !== id);
  saveAll();
  renderAppointments();
  renderStats();
  showToast('Cita cancelada');
}

/* ---------- Offices (admin) ---------- */
function addOffice(){
  const name = document.getElementById('newOfficeName').value.trim();
  const spec = document.getElementById('newOfficeSpec').value.trim();
  if(!name || !spec){ alert('Completa nombre y especialidad'); return; }
  offices.push({ id: Date.now(), name, spec, active: true });
  saveAll();
  document.getElementById('newOfficeName').value = '';
  document.getElementById('newOfficeSpec').value = '';
  renderOffices();
  showToast('Consultorio agregado');
}

function renderOffices(){
  const out = document.getElementById('officeList');
  out.innerHTML = '';
  if(offices.length === 0) { out.innerHTML = '<p class="muted">No hay consultorios registrados.</p>'; return; }
  offices.forEach(o => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `<div>
        <strong>${o.name}</strong>
        <div class="meta">${o.spec}</div>
      </div>
      <div>
        <button class="btn" onclick="toggleOffice(${o.id})">${o.active ? 'Desactivar' : 'Activar'}</button>
        <button class="btn btn-ghost" onclick="removeOffice(${o.id})">Eliminar</button>
      </div>`;
    out.appendChild(div);
  });
}

function toggleOffice(id){
  offices = offices.map(o => o.id === id ? {...o, active: !o.active} : o);
  saveAll(); renderOffices(); showToast('Estado actualizado');
}
function removeOffice(id){
  if(!confirm('Eliminar consultorio?')) return;
  offices = offices.filter(o => o.id !== id);
  saveAll(); renderOffices(); showToast('Consultorio eliminado');
}

/* ---------- Stats ---------- */
function renderStats(){
  document.getElementById('totalCitas').textContent = citas.length;
  const stats = document.getElementById('stats');
  // simple group by especialidad
  const bySpec = citas.reduce((acc, c) => { acc[c.especialidad] = (acc[c.especialidad]||0)+1; return acc; }, {});
  stats.innerHTML = Object.keys(bySpec).length === 0 ? '<p class="muted">Sin datos</p>' : Object.entries(bySpec).map(([k,v]) => `<div class="meta">${k}: <strong>${v}</strong></div>`).join('');
}

/* ---------- Session / Logout ---------- */
function logout(){
  delete window._medicitas_current;
  showToast('Sesión cerrada');
  goTo('home');
}

/* ---------- Initial render ---------- */
(function init(){
  // Example seed (only if empty) — optional
  if(usuarios.length === 0){
    usuarios.push({ id: 1, type: 'admin', email: 'admin@demo.com', pass: 'admin123' });
    usuarios.push({ id: 2, type: 'paciente', email: 'user@demo.com', pass: 'user123' });
    saveAll();
  }
  // initial view
  goTo('home');
})();
