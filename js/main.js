/* Carte numérique Watt’s Up · comportements */

const CARTE_URL = "https://alexandrajardin.fr";
/* Colle ici l’adresse du profil LinkedIn */
const LINKEDIN_URL = "https://www.linkedin.com/in/alexandra-jardin-b7533722";
if (LINKEDIN_URL) document.getElementById("linkedin").href = LINKEDIN_URL;
const urlCarte = () => CARTE_URL || location.href.split("#")[0];

/* Mesure d’audience GoatCounter, sans cookie. Le code du site est dans index.html */
/* Notifications ntfy sur le téléphone. S’abonner au sujet NTFY_SUJET dans l’appli ntfy */
const NTFY_SUJET = "wattsup-card-9288aac32411";
const enLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
function notifier(txt){
  if (enLocal || !NTFY_SUJET) return;
  try { fetch("https://ntfy.sh/" + NTFY_SUJET, {method:"POST", body:txt, keepalive:true}).catch(() => {}); } catch(e){}
}
const provenance = new URLSearchParams(location.search).get("ref") === "qr" ? " (QR code)" : "";
notifier("Visite de la carte" + provenance);

/* Les essais de situations du diagnostic sont comptés, mais sans notification sur le téléphone */
const sansNotification = nom => nom.startsWith("diagnostic-");
function compter(nom){
  try { if (window.goatcounter && goatcounter.count) goatcounter.count({path:"clic-" + nom, title:nom, event:true}); } catch(e){}
  if (!sansNotification(nom)) notifier("Clic : " + nom);
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-compter]");
  if (el) compter(el.dataset.compter);
}, true);

const root = document.documentElement;
const inter = document.getElementById("inter");

const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ledInter = inter.querySelector(".led-inter");
const etincelleHaut = document.getElementById("etincelleHaut");
function appliquer(theme){
  root.dataset.theme = theme;
  inter.setAttribute("aria-checked", String(theme !== "dark"));
}
/* Rejouer une animation CSS : retirer la classe, forcer le calcul, la remettre */
function rejouer(el, classe){
  el.classList.remove(classe);
  el.getBoundingClientRect();
  el.classList.add(classe);
}
let finFondu;
let themeInitial = "light";
try { if (matchMedia("(prefers-color-scheme: dark)").matches) themeInitial = "dark"; } catch(e){}
try { themeInitial = localStorage.getItem("wu-theme") || themeInitial; } catch(e){}
appliquer(themeInitial);
inter.addEventListener("click", () => {
  const suivant = root.dataset.theme === "dark" ? "light" : "dark";
  if (!calme) {
    /* Fondu des couleurs, étincelle sur le bord haut, amorce de la LED à l’allumage */
    root.classList.add("fondu-theme");
    clearTimeout(finFondu); finFondu = setTimeout(() => root.classList.remove("fondu-theme"), 700);
    const r = inter.getBoundingClientRect();
    etincelleHaut.style.setProperty("--depart", Math.round(r.left + r.width / 2 - 90) + "px");
    etincelleHaut.classList.remove("allume", "eteint");
    rejouer(etincelleHaut, suivant === "light" ? "allume" : "eteint");
    ledInter.classList.remove("amorce");
    if (suivant === "light") rejouer(ledInter, "amorce");
  }
  appliquer(suivant);
  try { localStorage.setItem("wu-theme", suivant); } catch(e){}
});

const toast = document.getElementById("toast");
let minuteur;
function annoncer(txt){
  toast.textContent = txt; toast.classList.add("vu");
  clearTimeout(minuteur); minuteur = setTimeout(() => toast.classList.remove("vu"), 2200);
}

/* Heure de Paris dans l’en-tête, mise à jour chaque minute */
const heure = document.getElementById("heure");
const formatHeure = new Intl.DateTimeFormat("fr-FR", {hour:"2-digit", minute:"2-digit", timeZone:"Europe/Paris"});
function majHeure(){
  const d = new Date();
  heure.textContent = formatHeure.format(d);
  heure.dateTime = d.toISOString();
  setTimeout(majHeure, 60000 - (Date.now() % 60000) + 50);
}
majHeure();

/* Courant au toucher */
function decouper(el, mode){
  [...el.childNodes].forEach(n => {
    if (n.nodeType === 1) { if (n.getAttribute("aria-hidden") !== "true") decouper(n, mode); return; }
    if (n.nodeType !== 3 || !n.textContent.trim()) return;
    const frag = document.createDocumentFragment();
    const morceaux = mode === "l" ? [...n.textContent] : n.textContent.split(/(\s+)/);
    morceaux.forEach(m => {
      if (!m) return;
      if (/^\s+$/.test(m)) { frag.appendChild(document.createTextNode(m)); return; }
      const s = document.createElement("span"); s.className = mode; s.textContent = m; frag.appendChild(s);
    });
    n.replaceWith(frag);
  });
}
document.querySelectorAll(".qui strong, .qui > span, .action, .module-txt, .repere, .partager, .pied p, .infos h2, .infos h3, .prestations strong").forEach(el => decouper(el, "w"));
const grandNum = document.querySelector(".tel"); if (grandNum) decouper(grandNum, "l");

const cibles = ".l, .w, .logo .lettre, .logo .mot-svg";
function zap(el, delai = 0){
  if (calme || !el) return;
  el.classList.remove("flux");
  el.getBoundingClientRect();
  el.style.animationDelay = delai ? delai + "ms" : "";
  el.classList.add("flux");
}
document.addEventListener("animationend", e => {
  if (e.target.classList && e.target.classList.contains("flux") && !e.target.getAnimations().length) {
    e.target.classList.remove("flux"); e.target.style.animationDelay = "";
  }
});
document.addEventListener("pointerover", e => {
  if (e.pointerType !== "mouse") return;
  const c = e.target.closest(cibles); if (c && !c.classList.contains("flux")) zap(c);
});
document.addEventListener("pointerdown", e => {
  const a = e.target.closest(".action, .module, .partager, .tel");
  if (a) { a.querySelectorAll(".w").forEach((x, i) => zap(x, i * 60)); a.classList.add("actif"); setTimeout(() => a.classList.remove("actif"), 700); }
  const li = e.target.closest(".bus li");
  if (li) { li.classList.add("actif"); setTimeout(() => li.classList.remove("actif"), 700); }
  if (a) return;
  zap(e.target.closest(cibles));
});
let dernier = null;
document.addEventListener("touchmove", e => {
  const t = e.touches[0]; const el = document.elementFromPoint(t.clientX, t.clientY);
  const c = el && el.closest(cibles);
  if (c && c !== dernier) { zap(c); dernier = c; }
}, {passive:true});
document.addEventListener("touchend", () => { dernier = null; });

/* Sur bureau (souris, 1024 px et plus), un lien tel: copie le numéro au lieu d’ouvrir une appli d’appel.
   Ailleurs, laisser le courant passer avant d'appeler ou d'écrire */
const bureau = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");
const NUMERO = "06 82 81 90 41";
document.querySelectorAll('a[href^="tel:"], a[href^="sms:"]').forEach(a => {
  a.addEventListener("click", async e => {
    if (bureau.matches && a.getAttribute("href").startsWith("tel:")) {
      e.preventDefault();
      try { await navigator.clipboard.writeText(NUMERO); annoncer("Numéro copié : " + NUMERO); }
      catch(err){ annoncer("Appelez le " + NUMERO); }
      return;
    }
    if (calme) return;
    e.preventDefault();
    setTimeout(() => { location.href = a.getAttribute("href"); }, 420);
  });
});

/* Les composants réagissent aux actions */
document.querySelectorAll(".action[data-sym]").forEach(a => {
  const sym = document.getElementById(a.dataset.sym);
  let t;
  a.addEventListener("pointerdown", () => {
    sym.classList.add("actif"); clearTimeout(t);
    t = setTimeout(() => sym.classList.remove("actif"), 750);
  });
  a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sym.classList.add("survol"); });
  a.addEventListener("pointerleave", () => sym.classList.remove("survol"));
  a.addEventListener("focus", () => sym.classList.add("survol"));
  a.addEventListener("blur", () => sym.classList.remove("survol"));
});

/* Fiche contact */
document.getElementById("vcard").addEventListener("click", () => {
  const m = document.getElementById("vcard"); m.classList.add("on"); setTimeout(() => m.classList.remove("on"), 1400);
  const v = [
    "BEGIN:VCARD","VERSION:3.0",
    "N:Jardin;Alexandra;;;","FN:Alexandra Jardin",
    "ORG:Watt’s Up Électricité",
    "TEL;TYPE=CELL,VOICE:+33682819041",
    ...(LINKEDIN_URL ? ["X-SOCIALPROFILE;TYPE=linkedin:" + LINKEDIN_URL] : []),
    "URL:" + urlCarte(),
    "NOTE:Même énergie. Nouveau circuit.",
    "END:VCARD"
  ].join("\r\n");
  const blob = new Blob([v], {type:"text/vcard;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Watts-Up-Alexandra-Jardin.vcf";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  annoncer("Fiche contact prête");
});

/* QR code : <dialog> natif. showModal() gère le focus, Échap et l’inertie du reste de la page */
const voile = document.getElementById("voile");
const boutonQr = document.getElementById("montrerQr");
let qrFait = false, fermeture;
function dessinerQr(cible){
  new QRCode(cible, {text:new URL("?ref=qr", urlCarte()).href, width:420, height:420, colorDark:"#000000", colorLight:"#ffffff", correctLevel:QRCode.CorrectLevel.M});
}
function ouvrirQr(){
  if(!qrFait && window.QRCode){
    dessinerQr(document.getElementById("qr"));
    qrFait = true;
  }
  clearTimeout(fermeture);
  if (!voile.open) voile.showModal();
  voile.getBoundingClientRect(); /* calcule l’état fermé pour que la transition parte de lui */
  voile.classList.add("ouvert");
}
function fermerQr(){
  if (!voile.open) return;
  voile.classList.remove("ouvert");
  /* Laisser la feuille redescendre avant de fermer, sauf si les animations sont réduites */
  fermeture = setTimeout(() => { voile.close(); boutonQr.focus(); }, calme ? 0 : 350);
}
boutonQr.addEventListener("click", ouvrirQr);
document.getElementById("fermerQr").addEventListener("click", fermerQr);
voile.addEventListener("click", e => { if(e.target === voile) fermerQr(); });
voile.addEventListener("cancel", e => { e.preventDefault(); fermerQr(); });

/* Diagnostic. Bureau et tablette : groupe de boutons radio (une situation toujours choisie, flèches pour
   changer, séquence de courant rejouée). Téléphone : accordéon, chaque bouton déplie ses conseils. */
const diag = document.getElementById("diagnostic");
const groupe = diag.querySelector(".situations");
const choix = [...diag.querySelectorAll(".choix")];
const conseils = choix.map(b => document.getElementById(b.getAttribute("aria-controls")));
const sousDiag = document.querySelector(".sous-diag");
const tablette = matchMedia("(min-width: 768px)");
let choisi = 0;      /* situation affichée sur bureau et tablette */
let ouvert = -1;     /* situation dépliée sur téléphone, aucune au départ */

function lancerCourant(){
  if (calme || !tablette.matches) return;
  rejouer(diag, "joue");
  rejouer(sousDiag, "joue");
}
function afficher(){
  const radio = tablette.matches;
  if (radio) { groupe.setAttribute("role", "radiogroup"); groupe.setAttribute("aria-label", "Votre situation"); }
  else { groupe.removeAttribute("role"); groupe.removeAttribute("aria-label"); }
  choix.forEach((b, i) => {
    const actif = radio ? i === choisi : i === ouvert;
    b.classList.toggle("on", actif);
    conseils[i].hidden = !actif;
    if (radio) {
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(actif));
      b.removeAttribute("aria-expanded");
      b.tabIndex = actif ? 0 : -1;
    } else {
      b.removeAttribute("role");
      b.removeAttribute("aria-checked");
      b.setAttribute("aria-expanded", String(actif));
      b.tabIndex = 0;
    }
  });
}
function choisir(i, focus){
  if (tablette.matches) {
    if (i === choisi) return;
    choisi = i;
    afficher();
    if (focus) choix[i].focus();
    lancerCourant();
  } else {
    ouvert = ouvert === i ? -1 : i;
    afficher();
  }
}
choix.forEach((b, i) => b.addEventListener("click", () => choisir(i)));
groupe.addEventListener("keydown", e => {
  if (!tablette.matches) return;
  const pas = {ArrowDown:1, ArrowRight:1, ArrowUp:-1, ArrowLeft:-1}[e.key];
  let cible = pas ? (choisi + pas + choix.length) % choix.length : e.key === "Home" ? 0 : e.key === "End" ? choix.length - 1 : -1;
  if (cible < 0) return;
  e.preventDefault();
  choisir(cible, true);
});
tablette.addEventListener("change", afficher);
afficher();
lancerCourant();

/* Lignes de circuit : le repère du SVG suit sa largeur réelle, pour garder des nœuds ronds
   (tracé M6 18 H milieu V6 H fin) */
function ajusterLigne(svg){
  const w = Math.round(svg.getBoundingClientRect().width);
  if (!w) return;
  const d = `M6 18H${Math.round(w / 2)}V6H${w - 6}`;
  svg.setAttribute("viewBox", `0 0 ${w} 24`);
  svg.querySelectorAll("path").forEach(c => c.setAttribute("d", d));
  const [n1, n2] = svg.querySelectorAll("circle");
  n2.setAttribute("cx", w - 6);
}
const lignes = [...document.querySelectorAll(".ligne")];
if (window.ResizeObserver) { const ro = new ResizeObserver(() => lignes.forEach(ajusterLigne)); lignes.forEach(l => ro.observe(l)); }
else lignes.forEach(ajusterLigne);

/* Prestations : les départs s’allument en cascade quand la liste arrive à l’écran, puis le courant
   repasse toutes les 8 s tant qu’elle est visible. Au survol, le courant traverse le titre. */
const listePrest = document.querySelector(".prestations");
const departs = [...listePrest.children];
departs.forEach((li, i) => li.style.setProperty("--i", i));
if (!calme && "IntersectionObserver" in window) {
  let prestVisible = false;
  listePrest.classList.add("attente");
  new IntersectionObserver(([e]) => {
    prestVisible = e.isIntersecting;
    if (prestVisible && listePrest.classList.contains("attente")) listePrest.classList.replace("attente", "allume");
  }, {threshold:.25}).observe(listePrest);
  setInterval(() => {
    if (!prestVisible || document.hidden || !listePrest.classList.contains("allume")) return;
    departs.forEach((li, i) => setTimeout(() => {
      li.classList.add("courant");
      setTimeout(() => li.classList.remove("courant"), 700);
    }, i * 110));
  }, 8000);
}
departs.forEach(li => li.addEventListener("pointerenter", e => {
  if (e.pointerType === "mouse") li.querySelectorAll("strong .w").forEach((w, i) => zap(w, i * 60));
}));

/* Partage */
document.getElementById("partager").addEventListener("click", async () => {
  const donnees = {title:"Watt’s Up Électricité", text:"Alexandra Jardin, Watt’s Up Électricité", url:urlCarte()};
  if(navigator.share){ try { await navigator.share(donnees); } catch(e){} return; }
  try { await navigator.clipboard.writeText(donnees.url); annoncer("Lien copié"); }
  catch(e){ annoncer(donnees.url); }
});
