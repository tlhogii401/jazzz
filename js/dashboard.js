
// JAZZ IN THE GARDEN - ADMIN DASHBOARD

const eventsList = document.getElementById("events-list");
const eventForm = document.getElementById("event-form");
const eventMessage = document.getElementById("event-message");
const saveButton = document.getElementById("save-event-button");
const logoutButton = document.getElementById("logout-button");
const cancelEditButton = document.getElementById("cancel-edit-button");

let currentUser = null;


// CHECK ADMIN ACCESS

async function checkAdminAccess() {
    try {
        const { data: sessionData, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError || !sessionData.session) {
            window.location.href = "login.html";
            return false;
        }

        currentUser = sessionData.session.user;

        const { data: isAdmin, error } =
            await supabaseClient.rpc("is_admin");

        if (error || isAdmin !== true) {
            await supabaseClient.auth.signOut();
            window.location.href = "login.html";
            return false;
        }

        return true;

    } catch (error) {
        console.error("Admin access error:", error);
        window.location.href = "login.html";
        return false;
    }
}


// LOAD EVENTS

async function loadEvents() {
    eventsList.textContent = "Loading events...";

    try {
        const { data, error } = await supabaseClient
            .from("events")
            .select("*")
            .order("event_date", { ascending: true });

        if (error) {
            throw error;
        }

        eventsList.replaceChildren();

        if (!data || data.length === 0) {
            eventsList.textContent = "No events have been added yet.";
            return;
        }

        data.forEach(event => {
            const card = document.createElement("div");
            card.className = "admin-event-card";

            const title = document.createElement("h3");
            title.textContent = event.title;

            const date = document.createElement("p");
            date.textContent = "Date: " + event.event_date;

            const status = document.createElement("p");
            status.textContent = "Status: " + event.status;

            const price = document.createElement("p");
            price.textContent = event.ticket_price !== null
                ? "Ticket price: R" + event.ticket_price
                : "Ticket price: Not set";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.addEventListener("click", () => editEvent(event));

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", () => deleteEvent(event));

            card.append(
                title,
                date,
                status,
                price,
                editButton,
                deleteButton
            );

            eventsList.appendChild(card);
        });

    } catch (error) {
        console.error("Event loading error:", error);
        eventsList.textContent =
            "Could not load events: " + error.message;
    }
}


// RESET EVENT FORM

function resetEventForm() {
    eventForm.reset();

    document.getElementById("event-id").value = "";

    document.getElementById("event-form-title").textContent =
        "Add New Event";

    saveButton.textContent = "Save Event";
    cancelEditButton.hidden = true;
    eventMessage.textContent = "";
}


// EDIT EVENT

function editEvent(event) {
    document.getElementById("event-id").value = event.id;
    document.getElementById("event-title").value = event.title || "";
    document.getElementById("event-slug").value = event.slug || "";

    document.getElementById("event-description").value =
        event.description || "";

    document.getElementById("event-date").value = event.event_date || "";
    document.getElementById("start-time").value = event.start_time || "";
    document.getElementById("end-time").value = event.end_time || "";
    document.getElementById("event-venue").value = event.venue || "";
    document.getElementById("event-address").value = event.address || "";

    document.getElementById("ticket-price").value =
        event.ticket_price ?? "";

    document.getElementById("ticket-url").value = event.ticket_url || "";

    document.getElementById("event-status").value =
        event.status || "draft";

    document.getElementById("event-featured").checked =
        event.featured === true;

    document.getElementById("event-form-title").textContent =
        "Edit Event";

    saveButton.textContent = "Update Event";
    cancelEditButton.hidden = false;

    eventMessage.textContent = "";

    eventForm.scrollIntoView({ behavior: "smooth" });
}


// UPLOAD EVENT POSTER

async function uploadPoster(file) {
    const extension = file.name.split(".").pop().toLowerCase();

    const allowedExtensions = ["jpg", "jpeg", "png", "webp"];

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedExtensions.includes(extension) ||
        !allowedTypes.includes(file.type)) {
        throw new Error("Please upload a JPG, PNG or WEBP image.");
    }

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("The poster must be smaller than 5 MB.");
    }

    const fileName =
        currentUser.id + "/" + crypto.randomUUID() + "." + extension;

    const { error } = await supabaseClient.storage
        .from("event-posters")
        .upload(fileName, file, {
            cacheControl: "3600",
            upsert: false
        });

    if (error) {
        throw error;
    }

    const { data } = supabaseClient.storage
        .from("event-posters")
        .getPublicUrl(fileName);

    return data.publicUrl;
}


// SAVE EVENT

eventForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    saveButton.disabled = true;
    eventMessage.textContent = "Saving event...";

    try {
        const eventId = document.getElementById("event-id").value;

        let existingEvent = null;

        if (eventId) {
            const { data, error } = await supabaseClient
                .from("events")
                .select("poster_url")
                .eq("id", eventId)
                .single();

            if (error) {
                throw error;
            }

            existingEvent = data;
        }

        let posterUrl = existingEvent?.poster_url || null;

        const posterFile =
            document.getElementById("event-poster").files[0];

        if (posterFile) {
            posterUrl = await uploadPoster(posterFile);
        }

        const priceValue =
            document.getElementById("ticket-price").value;

        const eventData = {
            title: document.getElementById("event-title").value.trim(),

            slug: document.getElementById("event-slug").value.trim(),

            description:
                document.getElementById("event-description").value.trim(),

            event_date:
                document.getElementById("event-date").value,

            start_time:
                document.getElementById("start-time").value || null,

            end_time:
                document.getElementById("end-time").value || null,

            venue:
                document.getElementById("event-venue").value.trim(),

            address:
                document.getElementById("event-address").value.trim(),

            ticket_price:
                priceValue === "" ? null : Number(priceValue),

            ticket_url:
                document.getElementById("ticket-url").value.trim() || null,

            poster_url: posterUrl,

            status:
                document.getElementById("event-status").value,

            featured:
                document.getElementById("event-featured").checked,

            updated_at: new Date().toISOString()
        };

        let result;

        if (eventId) {
            result = await supabaseClient
                .from("events")
                .update(eventData)
                .eq("id", eventId);
        } else {
            result = await supabaseClient
                .from("events")
                .insert(eventData);
        }

        if (result.error) {
            throw result.error;
        }

        eventMessage.textContent = eventId
            ? "Event updated successfully."
            : "Event added successfully.";

        resetEventForm();

        await loadEvents();

    } catch (error) {
        console.error("Event save error:", error);
        eventMessage.textContent =
            "Could not save event: " + error.message;

    } finally {
        saveButton.disabled = false;
    }
});


// DELETE EVENT

async function deleteEvent(event) {
    const confirmed = window.confirm(
        "Are you sure you want to delete " + event.title + "?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const { error } = await supabaseClient
            .from("events")
            .delete()
            .eq("id", event.id);

        if (error) {
            throw error;
        }

        await loadEvents();

    } catch (error) {
        console.error("Event deletion error:", error);

        window.alert(
            "Could not delete event: " + error.message
        );
    }
}


// CANCEL EDITING

cancelEditButton.addEventListener("click", resetEventForm);


// LOG OUT

logoutButton.addEventListener("click", async function () {
    logoutButton.disabled = true;

    try {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            throw error;
        }

        window.location.href = "login.html";

    } catch (error) {
        console.error("Logout error:", error);

        window.alert("Logout failed: " + error.message);

        logoutButton.disabled = false;
    }
});


// START DASHBOARD

async function startDashboard() {
    const authorized = await checkAdminAccess();

    if (authorized) {
        await loadEvents();
    }
}

startDashboard();
