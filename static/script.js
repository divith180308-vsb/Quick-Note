
document.addEventListener("DOMContentLoaded", () => {
    const input = document.getElementById("noteInput");
    const saveButton = document.getElementById("saveButton");
    const notesList = document.getElementById("notesList");
    const notesCount = document.getElementById("notesCount");
    const charCount = document.getElementById("charCount");
    const message = document.getElementById("message");
    const searchInput = document.getElementById("searchInput");
    const themeToggle = document.getElementById("themeToggle");

    let allNotes = [];

    // Load saved theme preference for this browser.
    try {
        if (localStorage.getItem("notesTheme") === "dark") {
            document.body.classList.add("dark");
        }
    } catch (_) {
        // The app still works if browser storage is unavailable.
    }

    updateThemeButton();

    themeToggle.addEventListener("click", () => {
        document.body.classList.toggle("dark");

        try {
            localStorage.setItem(
                "notesTheme",
                document.body.classList.contains("dark") ? "dark" : "light"
            );
        } catch (_) {
            // Theme switching still works for this page.
        }

        updateThemeButton();
    });

    function updateThemeButton() {
        const dark = document.body.classList.contains("dark");
        themeToggle.textContent = dark ? "☀️" : "🌙";
        themeToggle.setAttribute(
            "aria-label",
            dark ? "Switch to light mode" : "Switch to dark mode"
        );
    }

    function showMessage(text, type = "") {
        message.textContent = text;
        message.className = "message";
        if (type) message.classList.add(type);
    }

    function getNoteText(note) {
        if (typeof note === "string") return note;
        return String(note.content ?? note.note ?? "");
    }

    function getNoteDate(note) {
        if (typeof note === "string" || !note.created_at) {
            return "";
        }

        const date = new Date(note.created_at);

        if (Number.isNaN(date.getTime())) {
            return String(note.created_at);
        }

        return date.toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    function renderNotes() {
        const query = searchInput.value.trim().toLowerCase();

        const filteredNotes = allNotes.filter(note =>
            getNoteText(note).toLowerCase().includes(query)
        );

        notesCount.textContent =
            `${allNotes.length} ${allNotes.length === 1 ? "note" : "notes"}`;

        notesList.replaceChildren();

        if (filteredNotes.length === 0) {
            const empty = document.createElement("div");
            empty.className = "empty-state";

            const icon = document.createElement("span");
            icon.textContent = query ? "🔎" : "📝";

            const text = document.createElement("p");
            text.textContent = query
                ? "No notes match your search. Try another word."
                : "Your space is waiting! Create your first note.";

            empty.append(icon, text);
            notesList.appendChild(empty);
            return;
        }

        filteredNotes.forEach((note, index) => {
            const card = document.createElement("article");
            card.className = "note-card";
            card.style.animationDelay = `${Math.min(index * 45, 250)}ms`;

            const symbol = document.createElement("div");
            symbol.className = "note-symbol";
            symbol.textContent = ["✎", "✦", "♡"][index % 3];
            symbol.setAttribute("aria-hidden", "true");

            const content = document.createElement("div");
            content.className = "note-content";

            const noteText = document.createElement("p");
            noteText.textContent = getNoteText(note);

            content.appendChild(noteText);

            const dateText = getNoteDate(note);
            if (dateText) {
                const date = document.createElement("time");
                date.textContent = dateText;
                content.appendChild(date);
            }

            card.append(symbol, content);
            notesList.appendChild(card);
        });
    }

    async function loadNotes() {
        notesList.innerHTML =
            '<div class="loading-state">Getting your notes ready...</div>';

        try {
            const response = await fetch("/api/notes");

            if (!response.ok) {
                throw new Error("Could not load your notes.");
            }

            const notes = await response.json();

            if (!Array.isArray(notes)) {
                throw new Error("Unexpected response from the server.");
            }

            allNotes = notes;
            renderNotes();
        } catch (error) {
            notesCount.textContent = "Unavailable";
            notesList.replaceChildren();

            const errorBox = document.createElement("div");
            errorBox.className = "empty-state";
            errorBox.textContent =
                "Unable to load notes. Check that your Flask server is running, then refresh.";

            notesList.appendChild(errorBox);
            console.error("Load notes error:", error);
        }
    }

    saveButton.addEventListener("click", async () => {
        const content = input.value.trim();

        if (!content) {
            showMessage("Please write something before saving.", "error");
            input.focus();
            return;
        }

        saveButton.disabled = true;
        showMessage("Saving your note...");

        try {
            const response = await fetch("/api/notes", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ content })
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(result.error || "Could not save the note.");
            }

            input.value = "";
            charCount.textContent = "0 / 5000";

            await loadNotes();
            showMessage("✓ Your note was saved successfully!", "success");
        } catch (error) {
            showMessage(`Save failed: ${error.message}`, "error");
            console.error("Save note error:", error);
        } finally {
            saveButton.disabled = false;
        }
    });

    input.addEventListener("input", () => {
        charCount.textContent = `${input.value.length} / 5000`;
    });

    searchInput.addEventListener("input", renderNotes);

    loadNotes();
});