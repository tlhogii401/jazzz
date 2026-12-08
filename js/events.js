
// JAZZ IN THE GARDEN - PUBLIC EVENTS

const eventContainer = document.querySelector(".event-grid");

const WEBTICKETS_URL =
    "https://www.webtickets.co.za/v2/event.aspx?itemid=1602333288";

async function loadPublicEvents() {
    if (!eventContainer) return;

    eventContainer.textContent = "Loading events...";

    try {
        const { data: events, error } = await supabaseClient
            .from("events")
            .select("*")
            .eq("status", "published")
            .order("event_date", { ascending: true });

        if (error) throw error;

        eventContainer.replaceChildren();

        if (!events || events.length === 0) {
            eventContainer.textContent =
                "There are currently no upcoming events. Please check back soon.";
            return;
        }

        events.forEach(event => {
            const card = document.createElement("article");
            card.className = "event-card";

            if (event.poster_url) {
                const imageWrapper = document.createElement("div");
                imageWrapper.className = "event-image";

                const image = document.createElement("img");
                image.src = event.poster_url;
                image.alt = event.title + " poster";
                image.loading = "lazy";

                imageWrapper.appendChild(image);
                card.appendChild(imageWrapper);
            }

            const details = document.createElement("div");
            details.className = "event-details";

            const title = document.createElement("h3");
            title.textContent = event.title;

            const date = document.createElement("p");
            date.textContent = "Date: " + event.event_date;

            const time = document.createElement("p");
            time.textContent = "Time: " +
                [event.start_time, event.end_time]
                    .filter(Boolean)
                    .join(" - ");

            const venue = document.createElement("p");
            venue.textContent = "Venue: " +
                [event.venue, event.address]
                    .filter(Boolean)
                    .join(", ");

            const price = document.createElement("p");
            price.textContent = event.ticket_price !== null
                ? "Tickets: R" + event.ticket_price
                : "Ticket price to be announced";

            details.append(title, date, time, venue, price);

            if (event.description) {
                const description = document.createElement("p");
                description.textContent = event.description;
                details.appendChild(description);
            }

            const ticketLink = document.createElement("a");
            ticketLink.href = WEBTICKETS_URL;
            ticketLink.textContent = "Get Tickets";
            ticketLink.className = "btn btn-primary";
            ticketLink.target = "_blank";
            ticketLink.rel = "noopener noreferrer";

            details.appendChild(ticketLink);

            card.appendChild(details);
            eventContainer.appendChild(card);
        });

    } catch (error) {
        console.error("Event loading error:", error);
        eventContainer.textContent =
            "Events could not be loaded. Please try again later.";
    }
}

loadPublicEvents();
