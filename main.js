document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("menuToggle");
  const dropdown = document.getElementById("dropdownMenu");

  // Home Button → Close UI and go home (or scroll to top if already on home)
  document.getElementById("homeBtn").onclick = (e) => {
    e && e.preventDefault();
    // close dropdown
    if (dropdown) {
      dropdown.style.display = "none";
      menuBtn.setAttribute("aria-expanded", "false");
      dropdown.setAttribute("aria-hidden", "true");
    }

    // close any open modals
    document.querySelectorAll('.modal[aria-hidden="false"]').forEach(m => closeModal(m));

    // hide members section if visible
    // hide members section if visible
    if (membersSection) membersSection.classList.add('hidden');

    // if not on home page, navigate to index.html
    const p = window.location.pathname || '';
    if (!p.endsWith('/') && !p.endsWith('/index.html') && !p.endsWith('index.html')) {
      window.location.href = 'index.html';
      return;
    }

    // already on the homepage — scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  };


  menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = dropdown.style.display === "block";
    dropdown.style.display = open ? "none" : "block";
    menuBtn.setAttribute("aria-expanded", String(!open));
    dropdown.setAttribute("aria-hidden", String(open));
  });

  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target) && e.target !== menuBtn) {
      dropdown.style.display = "none";
      menuBtn.setAttribute("aria-expanded", "false");
      dropdown.setAttribute("aria-hidden", "true");
    }
  });

  const joinModal = document.getElementById("joinModal");
  const donateModal = document.getElementById("donateModal");
  const contactModal = document.getElementById("contactModal");
  const photoModal = document.getElementById("photoModal");
  const membersSection = document.getElementById("membersSection");

  document.getElementById("openJoin").addEventListener("click", openJoin);
  document.getElementById("openJoinHero")?.addEventListener("click", openJoin);
  function openJoin(e) { e && e.preventDefault(); openModal(joinModal); }

  document.getElementById("openDonate").addEventListener("click", (e) => { e.preventDefault(); openModal(donateModal); });
  document.getElementById("openContact").addEventListener("click", (e) => { e.preventDefault(); openModal(contactModal); });

  document.getElementById("openPhotos").addEventListener("click", (e) => {
    if (e.shiftKey) { e.preventDefault(); openModal(photoModal); }
  });

  document.getElementById("openMembers")?.addEventListener("click", async (e) => {
    if (e) e.preventDefault();
    membersSection.classList.remove("hidden");
    await loadMembers();
    window.scrollTo({ top: membersSection.offsetTop - 20, behavior: 'smooth' });
  });

  // 'About' moved to page footer; no menu handler needed.

  document.querySelectorAll(".close").forEach(btn => btn.addEventListener("click", () => {
    const modal = btn.closest(".modal");
    if (modal) closeModal(modal);
  }));

  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-close");
      const modal = document.getElementById(id);
      if (modal) closeModal(modal);
    });
  });

  document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  const joinForm = document.getElementById("joinForm");
  joinForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(joinForm).entries());
    try {
      const res = await fetch("/api/join", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.success) { alert("Thanks — your request was submitted and awaits admin approval."); closeModal(joinModal); joinForm.reset(); }
      else alert("Error: " + (json.error || "unknown"));
    } catch (err) { console.error(err); alert("Network error, try again later."); }
  });

  const donateForm = document.getElementById("donateForm");
  donateForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(donateForm).entries());
    try {
      const res = await fetch("/api/donate", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.success) { alert("Thank you for your donation!"); closeModal(donateModal); donateForm.reset(); }
      else alert("Error: " + (json.error || "unknown"));
    } catch (err) { console.error(err); alert("Network error, try again later."); }
  });

  const photoForm = document.getElementById("photoForm");
  photoForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const formData = new FormData(photoForm);
    try {
      const res = await fetch("/api/upload-photo", { method: "POST", body: formData });
      const json = await res.json();
      const msg = document.getElementById("photoUploadMessage");
      if (json.success) { msg.textContent = "Uploaded — " + json.file; setTimeout(()=>{ closeModal(photoModal); msg.textContent=''; }, 1400); }
      else msg.textContent = "Upload failed: " + (json.error || "unknown");
    } catch (err) { console.error(err); document.getElementById("photoUploadMessage").textContent = "Network error."; }
  });

  async function loadMembers() {
    const listEl = document.getElementById("membersList");
    listEl.innerHTML = "<em>Loading...</em>";
    try {
      const res = await fetch("/api/members");
      const data = await res.json();
      if (!Array.isArray(data)) { listEl.innerHTML = "<div>Error loading members.</div>"; return; }
      if (data.length === 0) { listEl.innerHTML = "<div>No approved members yet.</div>"; return; }
      listEl.innerHTML = "";
      data.forEach(m => {
        const el = document.createElement("div");
        el.className = "member-card";
        el.innerHTML = `<div><strong>${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</strong><div>${escapeHtml(m.phone || '')}</div></div><div>${escapeHtml(m.plan)}</div>`;
        listEl.appendChild(el);
      });
    } catch (err) { console.error(err); listEl.innerHTML = "<div>Error fetching members.</div>"; }
  }

  function openModal(modal) { modal.setAttribute("aria-hidden","false"); modal.style.display = "flex"; }
  function closeModal(modal) { modal.setAttribute("aria-hidden","true"); modal.style.display = "none"; }
  function escapeHtml(s='') { return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'); }
});
