const STORAGE_KEY = "gieKhadimouRassoulData";

const today = () => {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const initialData = {
  clients: [
    { id: 1, nom: "Aminata Fall", telephone: "77 123 45 67", email: "aminata@email.com", date: "2026-12-02" },
    { id: 2, nom: "Mamadou Diop", telephone: "76 234 56 78", email: "mamadou@email.com", date: "2026-12-08" },
    { id: 3, nom: "Fatou Ndiaye", telephone: "78 345 67 89", email: "fatou@email.com", date: "2026-12-15" }
  ],
  commandes: [
    { id: 1, client: "Aminata Fall", produit: "Fournitures de bureau", montant: 25000, etat: "Terminée", date: "2026-12-12" },
    { id: 2, client: "Mamadou Diop", produit: "Prestation de service", montant: 35000, etat: "En cours", date: "2026-12-18" },
    { id: 3, client: "Fatou Ndiaye", produit: "Matériel divers", montant: 20000, etat: "En attente", date: "2026-12-21" }
  ],
  depenses: [
    { id: 1, libelle: "Achat de fournitures", montant: 12000, categorie: "Fournitures", date: "2026-12-14" },
    { id: 2, libelle: "Transport", montant: 5000, categorie: "Transport", date: "2026-12-19" }
  ]
};

let data = loadData();
const pageInfo = {
  dashboard: ["Tableau de bord", "Bienvenue chez GIE KHADIMOU RASSOUL."],
  clients: ["Gestion des clients", "Consultez et gérez les informations de vos clients."],
  commandes: ["Gestion des commandes", "Suivez les commandes et leur état d'avancement."],
  factures: ["Devis et factures", "Vue récapitulative des commandes pouvant faire l'objet d'une facture."],
  paiements: ["Paiements", "Suivez les montants des commandes terminées."],
  depenses: ["Gestion des dépenses", "Enregistrez et suivez les sorties d'argent du GIE."],
  statistiques: ["Statistiques", "Consultez les principaux indicateurs de votre activité."],
  parametres: ["Paramètres", "Informations générales et options de l'application."]
};

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(initialData);
    const parsed = JSON.parse(saved);
    return { clients: parsed.clients || [], commandes: parsed.commandes || [], depenses: parsed.depenses || [] };
  } catch (error) {
    return JSON.parse(JSON.stringify(initialData));
  }
}
function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function money(value) { return new Intl.NumberFormat("fr-FR").format(Number(value) || 0) + " FCFA"; }
function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value + "T00:00:00");
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
}
function nextId(items) { return items.length ? Math.max(...items.map(item => Number(item.id) || 0)) + 1 : 1; }
function notify(message) {
  document.getElementById("toastMessage").textContent = message;
  bootstrap.Toast.getOrCreateInstance(document.getElementById("appToast")).show();
}
function statusBadge(state) {
  const cls = state === "Terminée" ? "done" : state === "En cours" ? "progress" : "wait";
  return `<span class="status ${cls}">${escapeHTML(state)}</span>`;
}
function emptyRow(cols, message = "Aucune donnée enregistrée pour le moment.") {
  return `<tr><td colspan="${cols}" class="empty-state">${message}</td></tr>`;
}

function updateClock() {
  const now = new Date();
  document.getElementById("currentDate").textContent = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  document.getElementById("currentTime").textContent = now.toLocaleTimeString("fr-FR");
}
function updateDashboard() {
  const completed = data.commandes.filter(c => c.etat === "Terminée");
  const revenue = completed.reduce((sum, c) => sum + Number(c.montant), 0);
  const expenses = data.depenses.reduce((sum, d) => sum + Number(d.montant), 0);
  document.getElementById("totalClients").textContent = data.clients.length;
  document.getElementById("totalCommandes").textContent = data.commandes.length;
  document.getElementById("commandesAttente").textContent = data.commandes.filter(c => c.etat === "En attente").length;
  document.getElementById("chiffreAffaires").textContent = new Intl.NumberFormat("fr-FR").format(revenue);
  document.getElementById("totalRevenus").textContent = money(revenue);
  document.getElementById("totalDepenses").textContent = money(expenses);
  document.getElementById("solde").textContent = money(revenue - expenses);

  const recent = [...data.commandes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  document.getElementById("dashboardOrders").innerHTML = recent.length ? recent.map(c => `
    <tr><td class="fw-semibold">${escapeHTML(c.client)}</td><td>${escapeHTML(c.produit)}</td><td>${formatDate(c.date)}</td><td class="fw-semibold">${money(c.montant)}</td><td>${statusBadge(c.etat)}</td><td><button class="action-btn" onclick="editCommande(${c.id})">Modifier</button></td></tr>
  `).join("") : emptyRow(6);
}
function refresh() { saveData(); updateDashboard(); renderCurrentPage(); updateClientSuggestions(); }

function showPage(page) {
  if (!pageInfo[page]) page = "dashboard";
  document.querySelectorAll(".menu").forEach(link => link.classList.toggle("active", link.dataset.page === page));
  document.getElementById("dashboardPage").classList.toggle("d-none", page !== "dashboard");
  document.getElementById("genericPage").classList.toggle("d-none", page === "dashboard");
  document.getElementById("pageTitle").textContent = pageInfo[page][0];
  document.getElementById("pageDescription").textContent = pageInfo[page][1];
  window.currentPage = page;
  if (page !== "dashboard") renderCurrentPage();
}
function renderCurrentPage() {
  const page = window.currentPage || "dashboard";
  const title = document.getElementById("genericTitle");
  const actions = document.getElementById("genericActions");
  const content = document.getElementById("genericContent");
  if (!title || page === "dashboard") return;
  title.textContent = pageInfo[page][0];
  actions.innerHTML = "";
  if (page === "clients") {
    actions.innerHTML = `<button class="btn btn-primary btn-sm" onclick="prepareClient()" data-bs-toggle="modal" data-bs-target="#clientModal">＋ Ajouter un client</button>`;
    content.innerHTML = `<div class="summary-strip">Les dates d'inscription sont enregistrées pour chaque client afin de suivre votre portefeuille client.</div>
      <div class="table-responsive"><table class="table align-middle"><thead><tr><th>Client</th><th>Téléphone</th><th>Email</th><th>Date d'inscription</th><th>Actions</th></tr></thead><tbody>
      ${data.clients.length ? data.clients.map(c => `<tr><td class="fw-semibold">${escapeHTML(c.nom)}</td><td>${escapeHTML(c.telephone || "—")}</td><td>${escapeHTML(c.email || "—")}</td><td>${formatDate(c.date)}</td><td><button class="action-btn" onclick="editClient(${c.id})">Modifier</button><button class="action-btn delete" onclick="deleteClient(${c.id})">Supprimer</button></td></tr>`).join("") : emptyRow(5)}</tbody></table></div>`;
  } else if (page === "commandes") {
    actions.innerHTML = `<button class="btn btn-primary btn-sm" onclick="prepareCommande()" data-bs-toggle="modal" data-bs-target="#commandeModal">＋ Ajouter une commande</button>`;
    content.innerHTML = `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>Client</th><th>Produit / prestation</th><th>Date</th><th>Montant</th><th>État</th><th>Actions</th></tr></thead><tbody>
      ${data.commandes.length ? [...data.commandes].sort((a,b)=>b.date.localeCompare(a.date)).map(c => `<tr><td class="fw-semibold">${escapeHTML(c.client)}</td><td>${escapeHTML(c.produit)}</td><td>${formatDate(c.date)}</td><td class="fw-semibold">${money(c.montant)}</td><td>${statusBadge(c.etat)}</td><td><button class="action-btn" onclick="editCommande(${c.id})">Modifier</button><button class="action-btn delete" onclick="deleteCommande(${c.id})">Supprimer</button></td></tr>`).join("") : emptyRow(6)}</tbody></table></div>`;
  } else if (page === "depenses") {
    const total = data.depenses.reduce((s,d)=>s+Number(d.montant),0);
    actions.innerHTML = `<button class="btn btn-primary btn-sm" data-bs-toggle="modal" data-bs-target="#depenseModal" onclick="prepareDepense()">＋ Ajouter une dépense</button>`;
    content.innerHTML = `<div class="summary-strip"><strong>Total des dépenses : ${money(total)}</strong> · ${data.depenses.length} dépense(s) enregistrée(s).</div>
      <div class="table-responsive"><table class="table align-middle"><thead><tr><th>Libellé</th><th>Catégorie</th><th>Date</th><th>Montant</th><th>Actions</th></tr></thead><tbody>
      ${data.depenses.length ? [...data.depenses].sort((a,b)=>b.date.localeCompare(a.date)).map(d=>`<tr><td class="fw-semibold">${escapeHTML(d.libelle)}</td><td>${escapeHTML(d.categorie)}</td><td>${formatDate(d.date)}</td><td class="fw-semibold text-danger">${money(d.montant)}</td><td><button class="action-btn delete" onclick="deleteDepense(${d.id})">Supprimer</button></td></tr>`).join("") : emptyRow(5)}</tbody></table></div>`;
  } else if (page === "factures") {
    content.innerHTML = `<div class="summary-strip">Cette liste récapitule les commandes. Vous pouvez utiliser l'impression du navigateur pour conserver une copie.</div><div class="table-responsive"><table class="table"><thead><tr><th>Référence</th><th>Client</th><th>Date</th><th>Montant</th><th>État</th><th>Document</th></tr></thead><tbody>${data.commandes.length ? data.commandes.map(c=>`<tr><td>FAC-${String(c.id).padStart(4,"0")}</td><td>${escapeHTML(c.client)}</td><td>${formatDate(c.date)}</td><td>${money(c.montant)}</td><td>${statusBadge(c.etat)}</td><td><button class="action-btn" onclick="printInvoice(${c.id})">Imprimer</button></td></tr>`).join("") : emptyRow(6)}</tbody></table></div>`;
  } else if (page === "paiements") {
    const paid = data.commandes.filter(c=>c.etat==="Terminée").reduce((s,c)=>s+Number(c.montant),0);
    content.innerHTML = `<div class="row g-3 mb-3"><div class="col-md-6"><div class="finance-card income"><div>Total des commandes terminées</div><h3>${money(paid)}</h3></div></div><div class="col-md-6"><div class="finance-card expense"><div>Commandes non terminées</div><h3>${data.commandes.filter(c=>c.etat!=="Terminée").length}</h3><small>En attente ou en cours</small></div></div></div><div class="table-responsive"><table class="table"><thead><tr><th>Client</th><th>Date</th><th>Montant</th><th>Statut</th></tr></thead><tbody>${data.commandes.length ? data.commandes.map(c=>`<tr><td>${escapeHTML(c.client)}</td><td>${formatDate(c.date)}</td><td>${money(c.montant)}</td><td>${c.etat==="Terminée" ? '<span class="status done">Payé / terminé</span>' : '<span class="status wait">À suivre</span>'}</td></tr>`).join("") : emptyRow(4)}</tbody></table></div>`;
  } else if (page === "statistiques") {
    const completed = data.commandes.filter(c=>c.etat==="Terminée").reduce((s,c)=>s+Number(c.montant),0);
    const expenses = data.depenses.reduce((s,d)=>s+Number(d.montant),0);
    content.innerHTML = `<div class="row g-3"><div class="col-md-4"><div class="stat-card"><div class="stat-top">Clients</div><h2>${data.clients.length}</h2><small>Enregistrés</small></div></div><div class="col-md-4"><div class="stat-card"><div class="stat-top">Commandes</div><h2>${data.commandes.length}</h2><small>Toutes les commandes</small></div></div><div class="col-md-4"><div class="stat-card"><div class="stat-top">Commandes terminées</div><h2>${data.commandes.filter(c=>c.etat==="Terminée").length}</h2><small>Finalisées</small></div></div><div class="col-md-6"><div class="finance-card income"><div>Revenus des commandes terminées</div><h3>${money(completed)}</h3></div></div><div class="col-md-6"><div class="finance-card expense"><div>Dépenses totales</div><h3>${money(expenses)}</h3></div></div></div>`;
  } else if (page === "parametres") {
    content.innerHTML = `<h3 class="section-title">GIE KHADIMOU RASSOUL</h3><p class="text-muted">Application locale de gestion des clients, commandes et dépenses.</p><div class="summary-strip">Les données sont enregistrées dans le stockage local (localStorage) de ce navigateur. Elles restent disponibles sur cet appareil et dans ce navigateur.</div><button class="btn btn-outline-danger btn-sm" onclick="resetData()">Réinitialiser les données de démonstration</button>`;
  }
}

function prepareCommande() {
  document.getElementById("commandeForm").reset();
  document.getElementById("commandeId").value = "";
  document.getElementById("commandeModalTitle").textContent = "Ajouter une commande";
  document.getElementById("commandeDate").value = today();
  updateClientSuggestions();
}
function updateClientSuggestions() {
  const list = document.getElementById("clientSuggestions");
  if (list) list.innerHTML = data.clients.map(c=>`<option value="${escapeHTML(c.nom)}">`).join("");
}
function editCommande(id) {
  const c = data.commandes.find(x=>x.id===id); if (!c) return;
  document.getElementById("commandeId").value = c.id;
  document.getElementById("commandeClient").value = c.client;
  document.getElementById("produit").value = c.produit;
  document.getElementById("montant").value = c.montant;
  document.getElementById("etat").value = c.etat;
  document.getElementById("commandeDate").value = c.date;
  document.getElementById("commandeModalTitle").textContent = "Modifier la commande";
  bootstrap.Modal.getOrCreateInstance(document.getElementById("commandeModal")).show();
}
function deleteCommande(id) {
  if (!confirm("Voulez-vous vraiment supprimer cette commande ?")) return;
  data.commandes = data.commandes.filter(c=>c.id!==id); refresh(); notify("Commande supprimée.");
}
function prepareClient() {
  document.getElementById("clientForm").reset();
  document.getElementById("clientId").value = "";
  document.getElementById("clientModalTitle").textContent = "Ajouter un client";
  document.getElementById("clientDate").value = today();
}
function editClient(id) {
  const c = data.clients.find(x=>x.id===id); if (!c) return;
  document.getElementById("clientId").value = c.id;
  document.getElementById("clientNom").value = c.nom;
  document.getElementById("clientTelephone").value = c.telephone || "";
  document.getElementById("clientEmail").value = c.email || "";
  document.getElementById("clientDate").value = c.date;
  document.getElementById("clientModalTitle").textContent = "Modifier le client";
  bootstrap.Modal.getOrCreateInstance(document.getElementById("clientModal")).show();
}
function deleteClient(id) {
  if (!confirm("Supprimer ce client ? Les commandes associées seront conservées.")) return;
  data.clients = data.clients.filter(c=>c.id!==id); refresh(); notify("Client supprimé.");
}
function prepareDepense() {
  document.getElementById("depenseForm").reset();
  document.getElementById("depenseDate").value = today();
}
function deleteDepense(id) {
  if (!confirm("Voulez-vous supprimer cette dépense ?")) return;
  data.depenses = data.depenses.filter(d=>d.id!==id); refresh(); notify("Dépense supprimée.");
}
function printInvoice(id) {
  const c = data.commandes.find(x=>x.id===id); if (!c) return;
  const win = window.open("", "_blank");
  win.document.write(`<html lang="fr"><head><title>Facture FAC-${c.id}</title><style>body{font-family:Arial;padding:40px;color:#1e293b}h1{color:#173c5c}hr{margin:25px 0}.total{font-size:22px;font-weight:bold;margin-top:30px}</style></head><body><h1>GIE KHADIMOU RASSOUL</h1><p>Devis / Facture FAC-${String(c.id).padStart(4,"0")}</p><hr><p><b>Client :</b> ${escapeHTML(c.client)}</p><p><b>Date :</b> ${formatDate(c.date)}</p><p><b>Prestation :</b> ${escapeHTML(c.produit)}</p><p class="total">Montant : ${money(c.montant)}</p><p>État : ${escapeHTML(c.etat)}</p><script>window.onload=()=>window.print()<\/script></body></html>`);
  win.document.close();
}
function resetData() {
  if (!confirm("Cette action remplacera vos données actuelles par les données de démonstration. Continuer ?")) return;
  data = JSON.parse(JSON.stringify(initialData)); refresh(); notify("Données de démonstration restaurées.");
}

document.getElementById("commandeForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = Number(document.getElementById("commandeId").value);
  const item = {
    id: id || nextId(data.commandes),
    client: document.getElementById("commandeClient").value.trim(),
    produit: document.getElementById("produit").value.trim(),
    montant: Number(document.getElementById("montant").value),
    etat: document.getElementById("etat").value,
    date: document.getElementById("commandeDate").value
  };
  if (!item.client || !item.produit || item.montant <= 0 || !item.date) return;
  if (id) data.commandes = data.commandes.map(c=>c.id===id ? item : c); else data.commandes.push(item);
  bootstrap.Modal.getOrCreateInstance(document.getElementById("commandeModal")).hide();
  refresh(); notify(id ? "Commande modifiée." : "Commande ajoutée.");
});
document.getElementById("clientForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = Number(document.getElementById("clientId").value);
  const item = { id: id || nextId(data.clients), nom: document.getElementById("clientNom").value.trim(), telephone: document.getElementById("clientTelephone").value.trim(), email: document.getElementById("clientEmail").value.trim(), date: document.getElementById("clientDate").value };
  if (!item.nom || !item.date) return;
  if (id) data.clients = data.clients.map(c=>c.id===id ? item : c); else data.clients.push(item);
  bootstrap.Modal.getOrCreateInstance(document.getElementById("clientModal")).hide();
  refresh(); notify(id ? "Client modifié." : "Client ajouté.");
});
document.getElementById("depenseForm").addEventListener("submit", event => {
  event.preventDefault();
  const item = { id: nextId(data.depenses), libelle: document.getElementById("depenseLibelle").value.trim(), montant: Number(document.getElementById("depenseMontant").value), date: document.getElementById("depenseDate").value, categorie: document.getElementById("depenseCategorie").value };
  if (!item.libelle || item.montant <= 0 || !item.date) return;
  data.depenses.push(item);
  bootstrap.Modal.getOrCreateInstance(document.getElementById("depenseModal")).hide();
  refresh(); notify("Dépense enregistrée.");
});

document.querySelectorAll(".menu").forEach(link => link.addEventListener("click", event => { event.preventDefault(); showPage(link.dataset.page); }));
document.querySelectorAll("[data-page-link]").forEach(link => link.addEventListener("click", () => showPage(link.dataset.pageLink)));
document.getElementById("brandLink").addEventListener("click", event => { event.preventDefault(); showPage("dashboard"); });

updateClock();
setInterval(updateClock, 1000);
updateDashboard();
updateClientSuggestions();
showPage("dashboard");
